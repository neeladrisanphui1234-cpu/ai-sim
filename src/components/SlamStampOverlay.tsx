import { SlamStampSpec } from '../types/episode';
import { clamp01, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface SlamStampOverlayProps {
  stamp: SlamStampSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
}

const PRESET_COLORS: Record<string, string> = {
  DEFAULT: '#ef4444',
  BACKFIRE: '#ef4444',
  FIRED: '#ef4444',
  REJECTED: '#ef4444',
  CRISIS: '#ef4444',
  KEPT: '#10b981',
  PASSED: '#10b981',
  APPROVED: '#10b981',
  'ON SCHEDULE': '#10b981',
  DELAYED: '#f59e0b',
  WARNING: '#f59e0b',
};

/**
 * Punchy angled rubber-stamp slam animation mapped directly to shotElapsedSec:
 * 0.00s..0.18s impact slam -> 0.18s..0.34s rebound settle -> hold.
 */
export function SlamStampOverlay({ stamp, shotElapsedSec }: SlamStampOverlayProps) {
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 1.0);
  const text = stamp.text.trim().toUpperCase();
  const color = stamp.color || PRESET_COLORS[text] || '#ef4444';
  const isCenter = stamp.position !== 'top-right' && stamp.position !== 'bottom-right';
  const posClass =
    stamp.position === 'top-right'
      ? 'right-[20px] top-[20px]'
      : stamp.position === 'bottom-right'
        ? 'right-[20px] bottom-[96px]'
        : 'left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2';

  const slamT = clamp01(t / 0.18);
  const settleT = easeOutCubic(remap(t, 0.18, 0.34));
  const opacity = t < 0.18 ? remap(t, 0.0, 0.06) : 1;
  const scale =
    t < 0.18
      ? lerp(2.4, 0.92, slamT)
      : t < 0.34
        ? settleT < 0.5
          ? lerp(0.92, 1.05, settleT * 2)
          : lerp(1.05, 1.0, (settleT - 0.5) * 2)
        : 1;
  const rotateDeg =
    t < 0.18
      ? lerp(-16, -7, slamT)
      : t < 0.34
        ? lerp(-7, -8, settleT)
        : -8;

  return (
    <div
      role="status"
      aria-label={`Stamp: ${text}`}
      className={`pointer-events-none absolute ${posClass} z-[35] box-border max-w-[calc(100%-40px)]`}
      style={isCenter ? undefined : undefined}
    >
      <div
        className="rounded-lg border-[4px] px-6 py-2.5 bg-[#0f172a]/72 shadow-[0_18px_46px_rgba(0,0,0,0.55)]"
        style={{
          borderColor: color,
          boxShadow: `inset 0 0 0 2px ${color}66, 0 18px 46px rgba(0,0,0,0.55)`,
          opacity,
          transform: `scale(${scale.toFixed(4)}) rotate(${rotateDeg.toFixed(2)}deg)`,
        }}
      >
        <div
          className="font-[var(--font-display)] text-3xl md:text-5xl font-black uppercase tracking-[0.14em] leading-none whitespace-nowrap"
          style={{ color }}
        >
          {text}
        </div>
        {stamp.subtext && (
          <div
            className="mt-1 text-center font-mono text-[10px] font-bold uppercase tracking-[0.18em] whitespace-nowrap"
            style={{ color }}
          >
            {stamp.subtext}
          </div>
        )}
      </div>
    </div>
  );
}
