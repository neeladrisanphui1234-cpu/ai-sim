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

  const posClass =
    odometer.position === 'top-right'
      ? 'right-[20px] top-[20px]'
      : odometer.position === 'bottom-left'
        ? 'left-[20px] bottom-[96px]'
        : 'left-[20px] top-[20px]';

  return (
    <aside
      role="status"
      aria-label={`${odometer.label}: ${prefix}${to}${suffix}`}
      className={`pointer-events-none absolute ${posClass} z-30 box-border max-w-[min(360px,calc(100%-40px))] rounded-xl border border-slate-700/85 bg-[#0f172a]/94 px-4 py-2.5 shadow-[0_16px_40px_rgba(0,0,0,0.6)]`}
      style={{
        opacity: cardT,
        transform: `translate3d(0, ${lerp(8, 0, cardT).toFixed(2)}px, 0) scale(${lerp(0.985, 1, cardT).toFixed(4)})`,
      }}
    >
      <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 whitespace-nowrap">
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
        <div className="mt-1 font-mono text-[10px] text-slate-300/85 whitespace-nowrap">
          {odometer.sublabel}
        </div>
      )}
    </aside>
  );
}
