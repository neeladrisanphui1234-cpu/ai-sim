import { FlipCalendarSpec } from '../types/episode';
import { easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface FlipCalendarBadgeProps {
  calendar: FlipCalendarSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
}

/**
 * Compact top-corner split-flap date card whose flip phase maps directly
 * to shotElapsedSec (0.0s .. 0.48s perspective drop & settle).
 */
export function FlipCalendarBadge({ calendar, shotElapsedSec }: FlipCalendarBadgeProps) {
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 1.0);
  const isRight = calendar.position === 'top-right';
  const accent = calendar.accentColor || '#dc2626';

  const flipT = remap(t, 0.0, 0.48);
  const angleDeg =
    flipT < 0.62
      ? lerp(-80, 10, easeOutCubic(flipT / 0.62))
      : lerp(10, 0, easeOutCubic((flipT - 0.62) / 0.38));
  const opacity = lerp(0.25, 1, easeOutCubic(remap(t, 0.0, 0.22)));

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 box-border p-[24px]"
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', padding: 24, boxSizing: 'border-box' }}
    >
      <aside
        role="status"
        aria-label={`${calendar.month} ${calendar.day ?? ''} ${calendar.year}`}
        className="pointer-events-none absolute z-30 box-border w-[112px] max-w-[calc(100vw-48px)] rounded-xl overflow-hidden border border-[#d6ccb8] bg-[#f3ede0] text-[#1c1917] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_24px_64px_rgba(0,0,0,0.72)]"
        style={{
          top: 24,
          ...(isRight ? { right: 24 } : { left: 24 }),
          transformOrigin: '50% 0%',
          transform: `perspective(460px) rotateX(${angleDeg.toFixed(2)}deg)`,
          opacity,
        }}
      >
        {/* Top binding bar + rings */}
        <div
          className="px-2 py-1 flex items-center justify-center relative"
          style={{ backgroundColor: accent }}
        >
          <span className="absolute left-2.5 top-1 h-1.5 w-1.5 rounded-full bg-white/75" />
          <span className="absolute right-2.5 top-1 h-1.5 w-1.5 rounded-full bg-white/75" />
          <span className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-white">
            {calendar.month}
          </span>
        </div>

        {/* Main date face */}
        <div className="px-2.5 py-2 text-center bg-[#f3ede0]">
          {calendar.day !== undefined && (
            <div className="font-[var(--font-display)] text-3xl font-black leading-none text-[#1c1917] tabular-nums">
              {calendar.day}
            </div>
          )}
          <div
            className={`font-mono font-extrabold text-[#44403c] tabular-nums ${
              calendar.day !== undefined ? 'text-xs mt-0.5' : 'text-2xl py-1'
            }`}
          >
            {calendar.year}
          </div>
          {calendar.eventLabel && (
            <div className="mt-1 pt-1 border-t border-dashed border-[#d6cbb3] font-mono text-[8.5px] font-bold uppercase tracking-wider text-[#57534e] leading-tight">
              {calendar.eventLabel}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
