import { FloatingCalloutSpec } from '../types/episode';

interface FloatingCalloutCardProps {
  callout: FloatingCalloutSpec;
}

/**
 * Compact dark-slate floating tooltip card anchored mid-right above captions.
 * Title + Era badge + max 2 key-value rows.
 */
export function FloatingCalloutCard({ callout }: FloatingCalloutCardProps) {
  const rows = callout.stats.slice(0, 2);

  return (
    <aside
      className="cutscene-crossfade pointer-events-none fixed right-5 top-[42%] -translate-y-1/2 z-30 w-[236px] max-w-[240px] rounded-xl border border-slate-600/80 bg-[#0f172a]/92 backdrop-blur-[2px] px-3.5 py-3 shadow-[0_14px_38px_rgba(0,0,0,0.55)]"
      role="note"
      aria-label={callout.title}
    >
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-700/70">
        <h4 className="font-[var(--font-display)] text-sm font-bold text-white leading-snug">
          {callout.title}
        </h4>
        {callout.badge && (
          <span className="shrink-0 rounded-full border border-amber-400/50 bg-amber-400/15 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider text-amber-200 whitespace-nowrap">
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
