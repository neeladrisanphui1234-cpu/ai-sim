import { MapEventArrowArc, MapEventSpec } from '../types/episode';
import { clamp01, easeOutBack, easeOutCubic, lerp, remap } from '../utils/clockEasing';

export interface MapEventOverlayProps {
  mapEvent: MapEventSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
  projectPoint?: ((px: number, py: number) => { x: number; y: number; visible: boolean }) | null;
}

// 16:9 internal SVG canvas mapped from normalized 0..100 coordinates or 3D camera projection.
const VB_W = 160;
const VB_H = 90;
const clampLabelX = (x: number, halfW: number) =>
  Math.max(halfW + 3, Math.min(VB_W - halfW - 3, x));
const clampLabelY = (y: number) => Math.max(4.5, Math.min(VB_H - 4.5, y));

type PtMapper = (x: number, y: number) => number;

function buildQuadArc(ev: MapEventArrowArc, mapX: PtMapper, mapY: PtMapper) {
  const x1 = mapX(ev.x1, ev.y1);
  const y1 = mapY(ev.x1, ev.y1);
  const x2 = mapX(ev.x2, ev.y2);
  const y2 = mapY(ev.x2, ev.y2);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.max(0.01, Math.hypot(dx, dy));
  // Perpendicular normal for smooth natural arc bend
  const nx = -dy / dist;
  const ny = dx / dist;
  const curveUnits = ev.curve !== undefined ? ev.curve * 0.9 : Math.min(18, dist * 0.22);
  const cx = (x1 + x2) / 2 + nx * curveUnits;
  const cy = (y1 + y2) / 2 + ny * curveUnits;

  const evalPt = (t: number) => {
    const mt = 1 - t;
    return {
      x: mt * mt * x1 + 2 * mt * t * cx + t * t * x2,
      y: mt * mt * y1 + 2 * mt * t * cy + t * t * y2,
    };
  };

  // Approximate exact arc length via 24 chord samples for seek-accurate strokeDashoffset
  let totalLen = 0;
  let prev = evalPt(0);
  const steps = 24;
  for (let i = 1; i <= steps; i++) {
    const cur = evalPt(i / steps);
    totalLen += Math.hypot(cur.x - prev.x, cur.y - prev.y);
    prev = cur;
  }

  const evalAngleDeg = (t: number) => {
    const c = Math.max(0.001, Math.min(0.999, t));
    const tx = 2 * (1 - c) * (cx - x1) + 2 * c * (x2 - cx);
    const ty = 2 * (1 - c) * (cy - y1) + 2 * c * (y2 - cy);
    return (Math.atan2(ty, tx) * 180) / Math.PI;
  };

  return {
    d: `M ${x1.toFixed(2)} ${y1.toFixed(2)} Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    totalLen: Math.max(1, totalLen),
    evalPt,
    evalAngleDeg,
  };
}

const PLACEMENT_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0, -7.2],
  [0, 7.2],
  [-12, -5.8],
  [12, -5.8],
  [-12, 5.8],
  [12, 5.8],
  [0, -13.2],
  [0, 13.2],
  [-18, 0],
  [18, 0],
  [-16, -11],
  [16, -11],
  [-16, 11],
  [16, 11],
  [0, -19],
  [0, 19],
];

interface PlacedBox {
  x: number;
  y: number;
  halfW: number;
  halfH: number;
}

function overlapArea(a: PlacedBox, b: PlacedBox, padX: number, padY: number): number {
  const ox = a.halfW + b.halfW + padX - Math.abs(a.x - b.x);
  if (ox <= 0) return 0;
  const oy = a.halfH + b.halfH + padY - Math.abs(a.y - b.y);
  if (oy <= 0) return 0;
  return ox * oy;
}

/**
 * Lightweight, seek-synced 2D SVG Map-Event Overlay driven strictly by shotProgress (0..1).
 * Supports pulse_ring, arrow_arc, region_highlight, and pin_pop in normalized 0..100 coordinates.
 * Zero setTimeout/setInterval timers and zero heavy 3D assets.
 */
export function MapEventOverlay({ mapEvent, shotProgress, projectPoint = null }: MapEventOverlayProps) {
  const p = clamp01(shotProgress ?? 1);
  const dimBg = Math.max(0, Math.min(0.55, mapEvent.dimBackground ?? 0));
  const masterIn = easeOutCubic(remap(p, 0.0, 0.08));
  const masterOut = 1 - easeOutCubic(remap(p, 0.94, 1.0));
  const layerOpacity = masterIn * (p > 0.94 ? masterOut : 1);

  const mapX: PtMapper = (x, y) => {
    if (projectPoint) {
      return (projectPoint(x, y).x / 100) * VB_W;
    }
    return (Math.max(0, Math.min(100, x)) / 100) * VB_W;
  };
  const mapY: PtMapper = (x, y) => {
    if (projectPoint) {
      return (projectPoint(x, y).y / 100) * VB_H;
    }
    return (Math.max(0, Math.min(100, y)) / 100) * VB_H;
  };

  // Precompute arcs & de-crowded label coordinates deterministically (never alters arrow_arc curves)
  const precomputedArcs = new Map<number, ReturnType<typeof buildQuadArc>>();
  const resolvedLabels = new Map<number, { x: number; y: number }>();
  const placedBoxes: PlacedBox[] = [];
  const PAD_X = 2.4;
  const PAD_Y = 2.2;

  const placeLabel = (idx: number, idealX: number, idealY: number, halfW: number, halfH: number) => {
    let bestX = clampLabelX(idealX, halfW);
    let bestY = clampLabelY(idealY);
    let bestScore = Infinity;

    for (const [dx, dy] of PLACEMENT_OFFSETS) {
      const cx = clampLabelX(idealX + dx, halfW);
      const cy = clampLabelY(idealY + dy);
      const cand: PlacedBox = { x: cx, y: cy, halfW, halfH };
      let penalty = 0;
      for (const box of placedBoxes) {
        penalty += overlapArea(cand, box, PAD_X, PAD_Y);
      }
      if (penalty === 0) {
        bestX = cx;
        bestY = cy;
        bestScore = 0;
        break;
      }
      if (penalty < bestScore) {
        bestScore = penalty;
        bestX = cx;
        bestY = cy;
      }
    }

    placedBoxes.push({ x: bestX, y: bestY, halfW, halfH });
    resolvedLabels.set(idx, { x: bestX, y: bestY });
  };

  mapEvent.events.forEach((ev, idx) => {
    if (ev.kind === 'arrow_arc') {
      const arc = buildQuadArc(ev, mapX, mapY);
      precomputedArcs.set(idx, arc);
      if (ev.label) {
        const mid = arc.evalPt(0.5);
        placeLabel(idx, mid.x, mid.y - 3.6, Math.max(6.5, ev.label.length * 1.1), 2.25);
      }
    } else if (ev.kind === 'region_highlight' && ev.label) {
      let cx = mapX(ev.x ?? 50, ev.y ?? 50);
      let cy = mapY(ev.x ?? 50, ev.y ?? 50);
      if (ev.points && ev.points.length >= 3) {
        const scaled = ev.points.map(([px, py]) => [mapX(px, py), mapY(px, py)] as const);
        cx = scaled.reduce((acc, pt) => acc + pt[0], 0) / scaled.length;
        cy = scaled.reduce((acc, pt) => acc + pt[1], 0) / scaled.length;
      }
      placeLabel(idx, cx, cy, Math.max(7, ev.label.length * 1.15), 2.35);
    } else if (ev.kind === 'pulse_ring' && ev.label) {
      placeLabel(
        idx,
        mapX(ev.x, ev.y),
        mapY(ev.x, ev.y) - 4.4,
        Math.max(6.8, ev.label.length * 1.15),
        2.35,
      );
    } else if (ev.kind === 'pin_pop' && ev.label) {
      const cx = mapX(ev.x, ev.y);
      const cy = mapY(ev.x, ev.y);
      const idealY = cy - 10.4 < 4.5 ? cy + 5.2 : cy - 10.4;
      placeLabel(idx, cx, idealY, Math.max(6.2, ev.label.length * 1.15), 2.3);
    }
  });

  return (
    <div
      role="img"
      aria-label="Map event indicators"
      className="pointer-events-none absolute inset-0 z-[18] overflow-hidden"
      style={{ opacity: layerOpacity }}
    >
      {/* Optional subtle background dimmer for daylight readability */}
      {dimBg > 0.001 && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#050914]"
          style={{ opacity: dimBg }}
        />
      )}

      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio={projectPoint ? 'none' : 'xMidYMid meet'}
        className="w-full h-full block"
      >
        {/* 1. Render region_highlight zones first (underneath rings, arrows, and pins) */}
        {mapEvent.events.map((ev, idx) => {
          if (ev.kind !== 'region_highlight') return null;
          const color = ev.color || '#f59e0b';
          const zoneIn = easeOutCubic(remap(p, 0.04 + Math.min(0.2, idx * 0.04), 0.32 + Math.min(0.2, idx * 0.04)));
          const dashOffset = -p * 14;

          let cx = 0;
          let cy = 0;
          let ptsAttr = '';
          let useCircle = true;
          const rVal = ((ev.radius ?? 10) / 100) * VB_H;

          if (ev.points && ev.points.length >= 3) {
            useCircle = false;
            const scaled = ev.points.map(([px, py]) => [mapX(px, py), mapY(px, py)] as const);
            ptsAttr = scaled.map(([px, py]) => `${px.toFixed(2)},${py.toFixed(2)}`).join(' ');
            cx = scaled.reduce((acc, pt) => acc + pt[0], 0) / scaled.length;
            cy = scaled.reduce((acc, pt) => acc + pt[1], 0) / scaled.length;
          } else {
            cx = mapX(ev.x ?? 50, ev.y ?? 50);
            cy = mapY(ev.x ?? 50, ev.y ?? 50);
          }

          return (
            <g key={`region-${idx}`} opacity={zoneIn}>
              {useCircle ? (
                <circle
                  cx={cx}
                  cy={cy}
                  r={rVal * lerp(0.86, 1, zoneIn)}
                  fill={color}
                  fillOpacity={0.14}
                  stroke={color}
                  strokeWidth={0.45}
                  strokeDasharray="1.8 1.2"
                  strokeDashoffset={dashOffset}
                />
              ) : (
                <polygon
                  points={ptsAttr}
                  fill={color}
                  fillOpacity={0.14}
                  stroke={color}
                  strokeWidth={0.45}
                  strokeDasharray="1.8 1.2"
                  strokeDashoffset={dashOffset}
                />
              )}
              {ev.label && (() => {
                const halfW = Math.max(7, ev.label.length * 1.15);
                const resolved = resolvedLabels.get(idx);
                const lx = resolved ? resolved.x : clampLabelX(cx, halfW);
                const ly = resolved ? resolved.y : clampLabelY(cy);
                return (
                <g transform={`translate(${lx.toFixed(2)}, ${ly.toFixed(2)})`}>
                  <rect
                    x={-halfW}
                    y={-2.3}
                    width={halfW * 2}
                    height={4.6}
                    rx={1.1}
                    fill="#090f1d"
                    fillOpacity={0.86}
                    stroke={color}
                    strokeOpacity={0.75}
                    strokeWidth={0.28}
                  />
                  <text
                    textAnchor="middle"
                    y={0.85}
                    fill="#f8fafc"
                    fontSize="2.25"
                    fontFamily="monospace"
                    fontWeight="700"
                    letterSpacing="0.14"
                  >
                    {ev.label.toUpperCase()}
                  </text>
                </g>
                );
              })()}
            </g>
          );
        })}

        {/* 2. Render arrow_arc curved animated flows */}
        {mapEvent.events.map((ev, idx) => {
          if (ev.kind !== 'arrow_arc') return null;
          const color = ev.color || '#38bdf8';
          const arc = precomputedArcs.get(idx) ?? buildQuadArc(ev, mapX, mapY);
          const delay = Math.min(0.24, idx * 0.06);
          const drawT = easeOutCubic(remap(p, 0.06 + delay, 0.68 + delay));
          if (drawT <= 0.005) return null;

          const tip = arc.evalPt(drawT);
          const tipAngle = arc.evalAngleDeg(drawT);
          const mid = arc.evalPt(0.5);
          const labelAlpha = easeOutCubic(remap(drawT, 0.42, 0.78));
          const dashOff = arc.totalLen * (1 - drawT);

          return (
            <g key={`arrow-${idx}`}>
              {/* Subtle soft glow backing */}
              <path
                d={arc.d}
                fill="none"
                stroke={color}
                strokeOpacity={0.26}
                strokeWidth={1.65}
                strokeLinecap="round"
                strokeDasharray={arc.totalLen.toFixed(2)}
                strokeDashoffset={dashOff.toFixed(2)}
              />
              {/* Main crisp arc stroke */}
              <path
                d={arc.d}
                fill="none"
                stroke={color}
                strokeWidth={0.72}
                strokeLinecap="round"
                strokeDasharray={
                  ev.dashed
                    ? `2.2 1.4`
                    : arc.totalLen.toFixed(2)
                }
                strokeDashoffset={
                  ev.dashed
                    ? -p * 18
                    : dashOff.toFixed(2)
                }
                opacity={ev.dashed ? drawT : 1}
              />
              {/* Arrowhead traveling strictly along the curve tip */}
              <g
                transform={`translate(${tip.x.toFixed(2)}, ${tip.y.toFixed(2)}) rotate(${tipAngle.toFixed(2)})`}
              >
                <polygon
                  points="1.4,0 -1.5,-1.1 -0.9,0 -1.5,1.1"
                  fill={color}
                  stroke="#050914"
                  strokeWidth={0.22}
                />
              </g>
              {/* Start anchor dot */}
              <circle
                cx={mapX(ev.x1, ev.y1)}
                cy={mapY(ev.x1, ev.y1)}
                r={0.85}
                fill="#090f1d"
                stroke={color}
                strokeWidth={0.45}
              />
              {/* Optional midpoint label */}
              {ev.label && labelAlpha > 0.02 && (() => {
                const halfW = Math.max(6.5, ev.label.length * 1.1);
                const resolved = resolvedLabels.get(idx);
                const lx = resolved ? resolved.x : clampLabelX(mid.x, halfW);
                const ly = resolved ? resolved.y : clampLabelY(mid.y - 3.6);
                return (
                <g
                  transform={`translate(${lx.toFixed(2)}, ${ly.toFixed(2)})`}
                  opacity={labelAlpha}
                >
                  <rect
                    x={-halfW}
                    y={-2.2}
                    width={halfW * 2}
                    height={4.4}
                    rx={1.0}
                    fill="#090f1d"
                    fillOpacity={0.92}
                    stroke={color}
                    strokeOpacity={0.85}
                    strokeWidth={0.26}
                  />
                  <text
                    textAnchor="middle"
                    y={0.8}
                    fill="#f8fafc"
                    fontSize="2.15"
                    fontFamily="monospace"
                    fontWeight="700"
                    letterSpacing="0.1"
                  >
                    {ev.label.toUpperCase()}
                  </text>
                </g>
                );
              })()}
            </g>
          );
        })}

        {/* 3. Render pulse_ring expanding radar/crisis beacons */}
        {mapEvent.events.map((ev, idx) => {
          if (ev.kind !== 'pulse_ring') return null;
          const color = ev.color || '#ef4444';
          const cx = mapX(ev.x, ev.y);
          const cy = mapY(ev.x, ev.y);
          const maxR = ((ev.radius ?? 9) / 100) * VB_H;
          const popT = easeOutBack(remap(p, 0.02, 0.22));
          const labelAlpha = easeOutCubic(remap(p, 0.08, 0.28));

          return (
            <g key={`pulse-${idx}`}>
              {/* 3 deterministic phase-staggered concentric expanding rings across shotProgress */}
              {[0, 0.33, 0.66].map((phase) => {
                const cyc = (p * 2.2 + phase) % 1;
                const r = lerp(1.1, maxR, easeOutCubic(cyc));
                const alpha = (1 - cyc) * 0.85;
                return (
                  <circle
                    key={phase}
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill={phase === 0 ? color : 'none'}
                    fillOpacity={phase === 0 ? alpha * 0.16 : 0}
                    stroke={color}
                    strokeWidth={phase === 0 ? 0.55 : 0.35}
                    opacity={alpha}
                  />
                );
              })}

              {/* Center crisp beacon dot */}
              <circle
                cx={cx}
                cy={cy}
                r={Math.max(0, 1.35 * popT)}
                fill={color}
                stroke="#f8fafc"
                strokeWidth={0.42}
              />

              {ev.label && labelAlpha > 0.02 && (() => {
                const halfW = Math.max(6.8, ev.label.length * 1.15);
                const resolved = resolvedLabels.get(idx);
                const lx = resolved ? resolved.x : clampLabelX(cx, halfW);
                const ly = resolved ? resolved.y : clampLabelY(cy - 4.4);
                return (
                <g
                  transform={`translate(${lx.toFixed(2)}, ${ly.toFixed(2)})`}
                  opacity={labelAlpha}
                >
                  <rect
                    x={-halfW}
                    y={-2.3}
                    width={halfW * 2}
                    height={4.6}
                    rx={1.1}
                    fill="#090f1d"
                    fillOpacity={0.92}
                    stroke={color}
                    strokeWidth={0.3}
                  />
                  <text
                    textAnchor="middle"
                    y={0.82}
                    fill="#f8fafc"
                    fontSize="2.2"
                    fontFamily="monospace"
                    fontWeight="800"
                    letterSpacing="0.12"
                  >
                    {ev.label.toUpperCase()}
                  </text>
                </g>
                );
              })()}
            </g>
          );
        })}

        {/* 4. Render pin_pop crisp map pins with compact 1-3 word badges */}
        {mapEvent.events.map((ev, idx) => {
          if (ev.kind !== 'pin_pop') return null;
          const color = ev.color || '#f59e0b';
          const cx = mapX(ev.x, ev.y);
          const cy = mapY(ev.x, ev.y);
          const delay = Math.min(0.28, idx * 0.07);
          const pinT = easeOutBack(remap(p, 0.06 + delay, 0.3 + delay));
          const pinAlpha = clamp01(remap(p, 0.06 + delay, 0.16 + delay));
          if (pinAlpha <= 0.01) return null;

          const scale = Math.max(0.01, pinT);
          return (
            <g
              key={`pin-${idx}`}
              transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(${scale.toFixed(4)})`}
              opacity={pinAlpha}
            >
              {/* Soft ground shadow dot */}
              <ellipse cx={0} cy={0.3} rx={1.7} ry={0.55} fill="#000000" opacity={0.42} />
              {/* Teardrop pin silhouette */}
              <path
                d="M0,0 C-2.0,-2.1 -2.8,-3.5 -2.8,-5.0 A2.8,2.8 0 1,1 2.8,-5.0 C2.8,-3.5 2.0,-2.1 0,0 Z"
                fill={color}
                stroke="#090f1d"
                strokeWidth={0.45}
              />
              <circle cx={0} cy={-5.0} r={1.05} fill="#f8fafc" />

              {ev.label && (() => {
                const halfW = Math.max(6.2, ev.label.length * 1.15);
                const resolved = resolvedLabels.get(idx);
                const maxLocalX = VB_W - cx - halfW - 3;
                const minLocalX = 3 + halfW - cx;
                const lx = resolved
                  ? Math.max(minLocalX, Math.min(maxLocalX, resolved.x - cx))
                  : Math.max(minLocalX, Math.min(maxLocalX, 0));
                const ly = resolved
                  ? resolved.y - cy
                  : cy - 10.4 < 4.5
                    ? 5.2
                    : -10.4;
                return (
                <g transform={`translate(${lx.toFixed(2)}, ${ly.toFixed(2)})`}>
                  <rect
                    x={-halfW}
                    y={-2.25}
                    width={halfW * 2}
                    height={4.5}
                    rx={1.0}
                    fill="#090f1d"
                    fillOpacity={0.94}
                    stroke={color}
                    strokeWidth={0.3}
                  />
                  <text
                    textAnchor="middle"
                    y={0.8}
                    fill="#f8fafc"
                    fontSize="2.2"
                    fontFamily="monospace"
                    fontWeight="800"
                    letterSpacing="0.1"
                  >
                    {ev.label.toUpperCase()}
                  </text>
                </g>
                );
              })()}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
