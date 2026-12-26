import { ClashDomain, ClashSpec } from '../types/episode';
import { clamp01, easeOutCubic, lerp, remap } from '../utils/clockEasing';

export type UtilityIconKind = 'water' | 'food' | 'power' | 'heat';

export function detectUtilityIcons(text: string): UtilityIconKind[] {
  const hay = text.toLowerCase().replace(/[_-]+/g, ' ');
  const found: UtilityIconKind[] = [];
  if (/\b(water|well|wells|aquifer|monsoon|drought)\b/.test(hay)) found.push('water');
  if (/\b(food|farm|farms|grain|protein|crop|crops|harvest)\b/.test(hay)) found.push('food');
  if (/\b(power|grid|blackout|electricity|outage)\b/.test(hay)) found.push('power');
  if (/\b(heat|wet bulb|wetbulb|heatwave|thermal)\b/.test(hay)) found.push('heat');
  return found.slice(0, 3);
}

const UTILITY_META: Record<
  UtilityIconKind,
  { color: string; label: string }
> = {
  water: { color: '#22d3ee', label: 'WATER' },
  food: { color: '#4ade80', label: 'FOOD' },
  power: { color: '#fbbf24', label: 'GRID' },
  heat: { color: '#f87171', label: 'HEAT' },
};

function UtilityGlyph({ kind, color }: { kind: UtilityIconKind; color: string }) {
  if (kind === 'water') {
    return (
      <path
        d="M12 3.2C12 3.2 6.2 10 6.2 14.2a5.8 5.8 0 0 0 11.6 0C17.8 10 12 3.2 12 3.2Z"
        fill={`${color}28`}
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    );
  }
  if (kind === 'food') {
    return (
      <g stroke={color} strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20V5" />
        <path d="M12 10c-2.8-.2-4.2-1.8-4.4-4 2.5.1 4.1 1.6 4.4 4Z" fill={`${color}30`} />
        <path d="M12 10c2.8-.2 4.2-1.8 4.4-4-2.5.1-4.1 1.6-4.4 4Z" fill={`${color}30`} />
        <path d="M12 14.5c-2.8-.2-4.2-1.8-4.4-4 2.5.1 4.1 1.6 4.4 4Z" fill={`${color}26`} />
        <path d="M12 14.5c2.8-.2 4.2-1.8 4.4-4-2.5.1-4.1 1.6-4.4 4Z" fill={`${color}26`} />
      </g>
    );
  }
  if (kind === 'power') {
    return (
      <path
        d="M13.2 2.8 5.8 13h5.4l-1 8.2L18.2 11h-5.6l.6-8.2Z"
        fill={`${color}30`}
        stroke={color}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    );
  }
  // heat thermometer
  return (
    <g stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13.8V5.5a2 2 0 1 1 4 0v8.3a3.6 3.6 0 1 1-4 0Z" fill={`${color}28`} />
      <circle cx="12" cy="16.8" r="1.4" fill={color} />
      <line x1="12" y1="8.5" x2="12" y2="15.5" stroke={color} strokeWidth="1.6" />
    </g>
  );
}

/** Deterministic dying-neon flicker curve: bright pop -> pulse -> flicker -> dim 18% */
function neonShutoffOpacity(elapsedSec: number, idx: number): number {
  const t = Math.max(0, elapsedSec - idx * 0.22);
  if (t < 0.22) return easeOutCubic(t / 0.22);
  if (t < 1.05) return 0.88 + 0.12 * Math.sin(t * 9.0);
  if (t < 1.95) {
    // Dying neon sign flicker
    const f = Math.sin(t * 37.0) * Math.sin(t * 17.3 + idx);
    if (f > 0.25) return 0.92;
    if (f < -0.35) return 0.14;
    return 0.45;
  }
  // Settles dimmed at 18% opacity
  const settle = clamp01((t - 1.95) / 0.35);
  return lerp(0.55, 0.18, settle);
}

interface NeonMicroGraphicsProps {
  utilityKinds: UtilityIconKind[];
  showGimbalSplit: boolean;
  clash?: ClashSpec | null;
  clashDomain?: ClashDomain;
  shotProgress?: number;
  shotElapsedSec?: number;
}

/**
 * Lightweight 2D/SVG Neon Micro-Graphics anchored cleanly over the viewport (zero heavy 3D lag):
 *  - Utility/Resource Shut-Off Icons (bright neon -> pulse -> dying flicker -> 18% dim + spark ring)
 *  - Gimbal 1 -> 3 Focus Split (single targeting reticle splitting guide lines to 3 target nodes)
 *  - Domain-accurate Map Action Pins (naval / migration / land / orbital)
 */
export function NeonMicroGraphics({
  utilityKinds,
  showGimbalSplit,
  clash = null,
  clashDomain = 'land',
  shotProgress,
  shotElapsedSec,
}: NeonMicroGraphicsProps) {
  const p = clamp01(shotProgress ?? 0.5);
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 1.0);

  const hasContent = utilityKinds.length > 0 || showGimbalSplit || Boolean(clash);
  if (!hasContent) return null;

  // Gimbal 1 -> 3 split timing
  const splitT = easeOutCubic(remap(t, 0.06, 0.65));
  const gimbalFadeOut = 1 - easeOutCubic(remap(p, 0.88, 1.0));
  const gimbalNodes = [
    { x: 42, y: 58, color: '#3b82f6' }, // ChatGPT
    { x: 80, y: 63, color: '#f59e0b' }, // Claude
    { x: 118, y: 58, color: '#ef4444' }, // Grok
  ];

  // Action pin anchor
  const cx = clash ? (clash.x / 100) * 160 : 80;
  const cy = clash ? (clash.y / 100) * 90 : 45;
  const atkColor = clash?.attackerColor ?? '#ef4444';
  const defColor = clash?.defenderColor ?? '#3b82f6';
  const pinFade = easeOutCubic(remap(p, 0.0, 0.1)) * (p > 0.92 ? 1 - easeOutCubic(remap(p, 0.92, 1.0)) : 1);

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden select-none"
      style={{ zIndex: 29 }}
      aria-hidden="true"
    >
      {/* 1. Utility / Resource Shut-Off Neon Icons (corner stack, bottom-right safe zone) */}
      {utilityKinds.length > 0 && (
        <div
          style={{
            position: 'fixed',
            bottom: '34px',
            right: '28px',
            display: 'flex',
            gap: '10px',
            pointerEvents: 'none',
          }}
        >
          {utilityKinds.map((kind, idx) => {
            const meta = UTILITY_META[kind];
            const op = neonShutoffOpacity(t, idx);
            const popScale = easeOutCubic(clamp01((t - idx * 0.22) / 0.28));
            const isDimmed = t - idx * 0.22 > 1.8;
            const sparkRot = (t * 48 + idx * 90) % 360;
            return (
              <div
                key={kind}
                className="relative flex flex-col items-center justify-center w-12 h-12 rounded-xl bg-[#070b14]/75 border"
                style={{
                  borderColor: `${meta.color}${isDimmed ? '38' : '99'}`,
                  opacity: op,
                  transform: `scale(${lerp(0.75, 1.0, popScale).toFixed(3)})`,
                  boxShadow: isDimmed ? 'none' : `0 0 18px ${meta.color}55, inset 0 0 10px ${meta.color}22`,
                }}
              >
                {/* Spark / dashed shutoff ring */}
                <svg
                  viewBox="0 0 48 48"
                  className="absolute inset-0 w-full h-full"
                  style={{ transform: `rotate(${sparkRot.toFixed(1)}deg)` }}
                >
                  <circle
                    cx="24"
                    cy="24"
                    r="21"
                    fill="none"
                    stroke={meta.color}
                    strokeWidth="0.9"
                    strokeDasharray="4 6"
                    strokeOpacity={isDimmed ? 0.35 : 0.72}
                  />
                </svg>
                <svg viewBox="0 0 24 24" className="w-5 h-5">
                  <UtilityGlyph kind={kind} color={meta.color} />
                </svg>
                <span
                  className="font-mono text-[7px] font-bold tracking-[0.14em] leading-none mt-0.5"
                  style={{ color: meta.color }}
                >
                  {meta.label}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. Vector Overlay Stage (Gimbal 1->3 Split + Domain Map Action Pins) */}
      <svg
        viewBox="0 0 160 90"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          <radialGradient id="orbital-cool-wash" cx="50%" cy="35%" r="55%">
            <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.22" />
            <stop offset="65%" stopColor="#0284c7" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Gimbal 1 -> 3 Focus Split */}
        {showGimbalSplit && (
          <g opacity={(0.78 * gimbalFadeOut).toFixed(3)}>
            {/* Top-center primary reticle */}
            <g transform="translate(80, 26)">
              <circle r={lerp(6, 3.6, splitT)} fill="none" stroke="#e2e8f0" strokeWidth="0.24" strokeDasharray="1.4 1" />
              <circle r="0.7" fill="#facc15" />
            </g>
            {/* 3 splitting vector guide lines + locked nodes */}
            {gimbalNodes.map((node, idx) => {
              const nx = lerp(80, node.x, splitT);
              const ny = lerp(26, node.y, splitT);
              const lockT = easeOutCubic(remap(t, 0.45 + idx * 0.1, 0.8 + idx * 0.1));
              return (
                <g key={node.color}>
                  <line
                    x1="80"
                    y1="26"
                    x2={nx}
                    y2={ny}
                    stroke={node.color}
                    strokeWidth="0.26"
                    strokeDasharray="1.8 1.2"
                    strokeOpacity="0.75"
                  />
                  <g transform={`translate(${nx.toFixed(2)}, ${ny.toFixed(2)})`}>
                    <circle
                      r={lerp(3.2, 1.9, lockT)}
                      fill="none"
                      stroke={node.color}
                      strokeWidth="0.28"
                      strokeOpacity={0.35 + lockT * 0.6}
                    />
                    <circle r="0.65" fill={node.color} />
                    {/* Quick tick locks */}
                    <line x1="-2.8" y1="0" x2="-1.6" y2="0" stroke="#f8fafc" strokeWidth="0.2" opacity={lockT} />
                    <line x1="1.6" y1="0" x2="2.8" y2="0" stroke="#f8fafc" strokeWidth="0.2" opacity={lockT} />
                  </g>
                </g>
              );
            })}
          </g>
        )}

        {/* 3. Lightweight Domain-Specific Map Action Pins */}
        {clash && (
          <g opacity={pinFade.toFixed(3)}>
            {clashDomain === 'naval' && (
              <g transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)})`}>
                {/* Expanding sonar rings */}
                {[0, 0.33, 0.66].map((phase, idx) => {
                  const cyc = (t * 0.55 + phase) % 1;
                  return (
                    <circle
                      key={`sn-${idx}`}
                      cx="0"
                      cy="0"
                      r={1.5 + cyc * 14}
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth="0.24"
                      strokeOpacity={(1 - cyc) * 0.65}
                    />
                  );
                })}
                {/* Wavy cyan wake arcs */}
                <path
                  d="M -14 3 Q -8 0 -2 3 T 10 3"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="0.26"
                  strokeDasharray="1.8 1.5"
                  strokeDashoffset={(-t * 6).toFixed(2)}
                  opacity="0.72"
                />
                {/* Dotted ship / submarine vectors (ZERO tanks) */}
                {[-9, -3, 6].map((sx, idx) => {
                  const drift = sx + Math.sin(t * 0.8 + idx * 1.4) * 1.8;
                  const sy = (idx - 1) * 3.8;
                  const c = idx === 2 ? atkColor : '#38bdf8';
                  return (
                    <g key={`nv-${idx}`} transform={`translate(${drift.toFixed(2)}, ${sy.toFixed(2)})`}>
                      <polygon
                        points={idx === 2 ? '-1.6,0 1.4,-0.8 1.4,0.8' : '1.6,0 -1.4,-0.8 -1.4,0.8'}
                        fill={c}
                        opacity="0.9"
                      />
                      <circle cx={idx === 2 ? 2.6 : -2.6} cy="0" r="0.32" fill="#bae6fd" opacity="0.65" />
                      <circle cx={idx === 2 ? 3.8 : -3.8} cy="0" r="0.24" fill="#bae6fd" opacity="0.4" />
                    </g>
                  );
                })}
              </g>
            )}

            {clashDomain === 'migration' && (
              <g>
                {/* Curved dashed routes streaming north into glowing northern nodes */}
                {[
                  { x1: 68, y1: 58, x2: 74, y2: 26 },
                  { x1: 80, y1: 60, x2: 82, y2: 24 },
                  { x1: 92, y1: 58, x2: 96, y2: 28 },
                ].map((r, rIdx) => {
                  const qx = (r.x1 + r.x2) / 2 + (rIdx - 1) * 3;
                  const qy = (r.y1 + r.y2) / 2;
                  return (
                    <g key={`mg-${rIdx}`}>
                      <path
                        d={`M ${r.x1} ${r.y1} Q ${qx} ${qy} ${r.x2} ${r.y2}`}
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth="0.28"
                        strokeDasharray="1.8 1.5"
                        opacity="0.65"
                      />
                      {/* Animated convoy/people dots streaming north */}
                      {[0, 0.25, 0.5, 0.75].map((ph, dIdx) => {
                        const u = (p * 1.2 + ph + rIdx * 0.1) % 1;
                        const dx = (1 - u) * (1 - u) * r.x1 + 2 * (1 - u) * u * qx + u * u * r.x2;
                        const dy = (1 - u) * (1 - u) * r.y1 + 2 * (1 - u) * u * qy + u * u * r.y2;
                        return <circle key={dIdx} cx={dx} cy={dy} r="0.72" fill="#fde047" />;
                      })}
                      {/* Glowing northern shelter node */}
                      <circle cx={r.x2} cy={r.y2} r="1.4" fill="#34d399" opacity="0.9" />
                      <circle
                        cx={r.x2}
                        cy={r.y2}
                        r={1.6 + ((t * 0.9 + rIdx * 0.3) % 1) * 3.2}
                        fill="none"
                        stroke="#34d399"
                        strokeWidth="0.22"
                        opacity={1 - ((t * 0.9 + rIdx * 0.3) % 1)}
                      />
                    </g>
                  );
                })}
              </g>
            )}

            {(clashDomain === 'land' || clashDomain === 'mountain') && (
              <g transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)})`}>
                {/* Animated red FRONT LINE target */}
                <line x1="0" y1="-10" x2="0" y2="10" stroke={atkColor} strokeWidth="0.4" strokeDasharray="1.5 1.1" />
                <text
                  x="0"
                  y="-11.5"
                  textAnchor="middle"
                  fill={atkColor}
                  fontSize="2.2"
                  fontFamily="monospace"
                  fontWeight="700"
                  letterSpacing="0.35"
                >
                  FRONT LINE
                </text>
                {/* Glowing SUPPLY LINE arrow */}
                <line
                  x1="-14"
                  y1="0"
                  x2="-3.5"
                  y2="0"
                  stroke={atkColor}
                  strokeWidth="0.36"
                  strokeDasharray="2 1.2"
                  strokeDashoffset={(-t * 8).toFixed(2)}
                />
                <polygon points="-3.0,0 -5.2,-1.1 -5.2,1.1" fill={atkColor} />
                <text
                  x="-9.5"
                  y="3.6"
                  textAnchor="middle"
                  fill="#fca5a5"
                  fontSize="1.8"
                  fontFamily="monospace"
                  letterSpacing="0.28"
                >
                  SUPPLY LINE
                </text>
                {/* Small advancing wedge dots */}
                {[-3.2, 0, 3.2].map((wy, idx) => {
                  const wx = -11 + p * 7.5;
                  return (
                    <polygon
                      key={`wd-${idx}`}
                      points={`${(wx + 1.1).toFixed(2)},${wy} ${(wx - 0.8).toFixed(2)},${wy - 0.75} ${(wx - 0.8).toFixed(2)},${wy + 0.75}`}
                      fill={atkColor}
                      opacity="0.88"
                    />
                  );
                })}
                {/* Defender anchor dots */}
                {[-2.8, 2.8].map((dy, idx) => (
                  <circle key={`df-${idx}`} cx="4.8" cy={dy} r="0.8" fill={defColor} opacity="0.85" />
                ))}
              </g>
            )}

            {clashDomain === 'orbital' && (
              <g>
                {/* Soft dimmed cooling wash */}
                <ellipse cx="80" cy="48" rx="46" ry="26" fill="url(#orbital-cool-wash)" />
                {/* Curved orbital arc */}
                <path
                  d="M 28 38 Q 80 8 132 38"
                  fill="none"
                  stroke="#7dd3fc"
                  strokeWidth="0.3"
                  strokeDasharray="2.2 1.6"
                  opacity="0.72"
                />
                {/* Gliding satellite dot */}
                {(() => {
                  const u = (p * 0.85 + 0.08) % 1;
                  const sx = (1 - u) * (1 - u) * 28 + 2 * (1 - u) * u * 80 + u * u * 132;
                  const sy = (1 - u) * (1 - u) * 38 + 2 * (1 - u) * u * 8 + u * u * 38;
                  return (
                    <g transform={`translate(${sx.toFixed(2)}, ${sy.toFixed(2)})`}>
                      <line x1="-2.2" y1="0" x2="2.2" y2="0" stroke="#38bdf8" strokeWidth="0.5" />
                      <circle r="1.05" fill="#e0f2fe" />
                      <circle
                        r={1.4 + ((t * 0.8) % 1) * 3.4}
                        fill="none"
                        stroke="#7dd3fc"
                        strokeWidth="0.22"
                        opacity={1 - ((t * 0.8) % 1)}
                      />
                    </g>
                  );
                })()}
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
}
