import { ArcGaugeSpec } from '../types/episode';
import { clamp01, easeOutBack, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface ArcGaugeOverlayProps {
  gauge: ArcGaugeSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
}

/**
 * Semi-circle SVG approval / unrest gauge with deterministic needle sweep,
 * red danger threshold notch, and delta pop badge (-16 / +16) tied to shotProgress.
 */
export function ArcGaugeOverlay({ gauge, shotProgress }: ArcGaugeOverlayProps) {
  const p = clamp01(shotProgress ?? 1);
  const min = gauge.min ?? 0;
  const max = gauge.max ?? 100;
  const span = Math.max(1, max - min);
  const clampVal = (v: number) => Math.max(min, Math.min(max, v));
  const valueToAngle = (v: number) => -90 + ((clampVal(v) - min) / span) * 180;

  const startVal = gauge.fromValue !== undefined ? gauge.fromValue : gauge.value;

  // Card entrance (0..0.12), needle sweep (0.08..0.72), delta badge pop (0.48..0.72)
  const cardT = easeOutCubic(remap(p, 0.0, 0.12));
  const sweepT = easeOutCubic(remap(p, 0.08, 0.72));
  const currentVal = lerp(startVal, gauge.value, sweepT);
  const needleAngle = valueToAngle(currentVal);
  const displayVal =
    Number.isInteger(gauge.value) && Number.isInteger(startVal)
      ? Math.round(currentVal)
      : Number(currentVal.toFixed(1));

  const badgePopT = easeOutBack(remap(p, 0.48, 0.72));
  const badgeAlpha = clamp01(remap(p, 0.48, 0.6));

  const dangerAngle =
    gauge.dangerThreshold !== undefined ? valueToAngle(gauge.dangerThreshold) : null;
  const deltaNum =
    gauge.delta !== undefined
      ? gauge.delta
      : gauge.fromValue !== undefined
        ? Math.round(gauge.value - gauge.fromValue)
        : undefined;
  const deltaText =
    deltaNum !== undefined ? `${deltaNum > 0 ? '+' : ''}${deltaNum}` : null;
  const isDanger =
    gauge.dangerThreshold !== undefined &&
    (gauge.invertDanger
      ? currentVal >= gauge.dangerThreshold
      : currentVal <= gauge.dangerThreshold);
  const accent = gauge.color || (isDanger ? '#ef4444' : '#38bdf8');

  const cx = 110;
  const cy = 108;
  const r = 78;

  const polar = (deg: number, radius: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const arcPath = (startDeg: number, endDeg: number, radius: number) => {
    const s = polar(startDeg, radius);
    const e = polar(endDeg, radius);
    const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
    return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
  };

  const dangerPtOuter = dangerAngle !== null ? polar(dangerAngle, r + 10) : null;
  const dangerPtInner = dangerAngle !== null ? polar(dangerAngle, r - 11) : null;
  const isCenter = gauge.position === 'center';
  const posClass = isCenter
    ? 'left-1/2 top-1/2'
    : gauge.position === 'top-left'
      ? 'left-[24px] top-[24px]'
      : 'right-[24px] top-[24px]';

  return (
    <aside
      role="region"
      aria-label={`${gauge.label}: ${gauge.value}`}
      className={`pointer-events-none absolute ${posClass} z-30 box-border w-[min(248px,calc(100vw-48px))] rounded-2xl border border-white/14 bg-[#090e18]/92 backdrop-blur-[12px] px-4 pt-3 pb-3.5`}
      style={{
        opacity: cardT,
        boxShadow: `inset 0 1px 0 ${accent}77, 0 24px 64px rgba(0, 0, 0, 0.72)`,
        transform: isCenter
          ? `translate3d(-50%, calc(-50% + ${lerp(8, 0, cardT).toFixed(2)}px), 0) scale(${lerp(0.94, 1, cardT).toFixed(4)})`
          : `translate3d(0, ${lerp(8, 0, cardT).toFixed(2)}px, 0) scale(${lerp(0.94, 1, cardT).toFixed(4)})`,
      }}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-300 whitespace-nowrap">
          {gauge.label}
        </span>
        {deltaText && (
          <span
            className={`rounded-[4px] border px-2 py-0.5 font-mono text-[10.5px] font-extrabold tabular-nums ${
              (deltaNum ?? 0) >= 0
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                : 'border-rose-400/60 bg-rose-500/20 text-rose-200'
            }`}
            style={{
              opacity: badgeAlpha,
              transform: `translateY(${lerp(8, 0, badgePopT).toFixed(2)}px) scale(${lerp(0.75, 1, badgePopT).toFixed(4)})`,
            }}
          >
            {deltaText}
          </span>
        )}
      </div>

      <svg viewBox="0 0 220 122" className="w-full h-auto overflow-visible">
        {/* Track */}
        <path
          d={arcPath(-90, 90, r)}
          fill="none"
          stroke="#1e293b"
          strokeWidth={14}
          strokeLinecap="round"
        />
        {/* Active arc */}
        <path
          d={arcPath(-90, Math.max(-88, needleAngle), r)}
          fill="none"
          stroke={accent}
          strokeWidth={14}
          strokeLinecap="round"
        />

        {/* Red danger notch */}
        {dangerPtOuter && dangerPtInner && (
          <line
            x1={dangerPtInner.x}
            y1={dangerPtInner.y}
            x2={dangerPtOuter.x}
            y2={dangerPtOuter.y}
            stroke="#ef4444"
            strokeWidth={3.5}
            strokeLinecap="round"
          />
        )}

        {/* Clock-locked Needle */}
        <g
          style={{
            transform: `rotate(${needleAngle.toFixed(2)}deg)`,
            transformOrigin: `${cx}px ${cy}px`,
          }}
        >
          <polygon
            points={`${cx - 3.5},${cy} ${cx + 3.5},${cy} ${cx},${cy - r + 14}`}
            fill="#f8fafc"
          />
        </g>
        <circle cx={cx} cy={cy} r={8} fill="#0f172a" stroke="#f8fafc" strokeWidth={2.5} />

        {/* Numeric readout */}
        <text
          x={cx}
          y={cy - 18}
          textAnchor="middle"
          fill="#f8fafc"
          fontSize="24"
          fontFamily="monospace"
          fontWeight="800"
        >
          {displayVal}
          {gauge.unit ?? ''}
        </text>
      </svg>

      {gauge.dangerLabel && (
        <div className="text-center font-mono text-[9.5px] uppercase tracking-wider text-rose-300/90 mt-0.5">
          {gauge.dangerLabel}
        </div>
      )}
    </aside>
  );
}
