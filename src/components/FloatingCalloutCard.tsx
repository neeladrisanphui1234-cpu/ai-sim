import { FloatingCalloutSpec } from '../types/episode';
import { easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface FloatingCalloutCardProps {
  callout: FloatingCalloutSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
}

/**
 * Compact dark-slate floating tooltip card anchored mid-right above captions.
 * Title + Era badge + max 2 key-value rows.
 * Driven strictly by shotElapsedSec with zero wall-clock CSS keyframes.
 */
export function FloatingCalloutCard({ callout, shotElapsedSec }: FloatingCalloutCardProps) {
  const rows = callout.stats.slice(0, 2);
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 10);
  const cardT = easeOutCubic(remap(t, 0.0, 0.28));

  return (
    <aside
      className="pointer-events-none absolute right-[24px] top-[42%] z-30 box-border w-[min(248px,calc(100vw-48px))] rounded-2xl border border-white/14 bg-[#090e18]/92 backdrop-blur-[12px] px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_24px_64px_rgba(0,0,0,0.72)]"
      style={{
        opacity: cardT,
        transform: `translate3d(0, calc(-50% + ${lerp(8, 0, cardT).toFixed(2)}px), 0) scale(${lerp(0.94, 1, cardT).toFixed(4)})`,
      }}
      role="note"
      aria-label={callout.title}
    >
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
        <h4 className="font-[var(--font-display)] text-sm font-bold text-white leading-snug">
          {callout.title}
        </h4>
        {callout.badge && (
          <span className="shrink-0 rounded-[4px] border border-[#facc15]/45 bg-[#facc15]/14 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#facc15] whitespace-nowrap">
            {callout.badge}
          </span>
        )}
      </div>

      {rows.length > 0 && (
        <dl className="pt-2 space-y-1.5">
          {rows.map((st, idx) => (
            <div key={`${st.label}-${idx}`} className="flex items-baseline justify-between gap-2">
              <dt className="text-[11px] font-mono text-slate-400 whitespace-nowrap">
                {st.label}
              </dt>
              <dd className="text-xs font-mono font-bold text-slate-100 tabular-nums whitespace-nowrap">
                {st.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </aside>
  );
}
