import { OdometerBadgeSpec } from '../types/episode';
import { clamp01, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface OdometerBadgeProps {
  odometer: OdometerBadgeSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
}

/**
 * Smooth rolling numeric counter badge for big documentary quantities
 * (population, crores, GDP, seats, casualties).
 * Interpolated purely from eased shotProgress (fromValue -> toValue).
 */
export function OdometerBadge({ odometer, shotProgress }: OdometerBadgeProps) {
  const p = clamp01(shotProgress ?? 1);
  const from = odometer.from ?? 0;
  const to = odometer.value;
  const decimals = odometer.decimals ?? 0;
  const prefix = odometer.prefix ?? '';
  const suffix = odometer.suffix ?? '';
  const accent = odometer.color || '#f59e0b';

  const cardT = easeOutCubic(remap(p, 0.0, 0.12));
  const rollT = easeOutCubic(remap(p, 0.06, 0.78));
  const currentVal = lerp(from, to, rollT);

  const formatted = `${prefix}${currentVal.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}${suffix}`;

  const posStyle =
    odometer.position === 'bottom-left'
      ? { left: 24, bottom: 96, transformOrigin: 'left bottom' }
      : odometer.position === 'top-left'
        ? { left: 24, top: 24, transformOrigin: 'left top' }
        : { right: 24, top: 24, transformOrigin: 'right top' };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 box-border p-[24px]"
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', padding: 24, boxSizing: 'border-box' }}
    >
      <aside
        role="status"
        aria-label={`${odometer.label}: ${prefix}${to}${suffix}`}
        className="pointer-events-none absolute z-30 box-border max-w-[min(360px,calc(100vw-48px))] rounded-2xl border border-white/14 bg-[#090e18]/92 backdrop-blur-[12px] px-4 py-2.5"
        style={{
          ...posStyle,
          opacity: cardT,
          boxShadow: `inset 0 1px 0 ${accent}77, 0 24px 64px rgba(0, 0, 0, 0.72)`,
          transform: `translate3d(0, ${lerp(8, 0, cardT).toFixed(2)}px, 0) scale(${lerp(0.94, 1, cardT).toFixed(4)})`,
        }}
      >
        <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-300 break-words">
          {odometer.label}
        </div>
        <div className="mt-0.5 flex items-baseline gap-2">
          <span
            className="font-mono text-2xl md:text-3xl font-black tabular-nums leading-none tracking-tight"
            style={{ color: accent }}
          >
            {formatted}
          </span>
        </div>
        {odometer.sublabel && (
          <div className="mt-1 font-mono text-[10px] text-slate-300/85 break-words leading-snug">
            {odometer.sublabel}
          </div>
        )}
      </aside>
    </div>
  );
}
