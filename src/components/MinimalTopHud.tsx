import { ModelLane, computeFinalAverage } from '../types/episode';

interface MinimalTopHudProps {
  models: ModelLane[];
  eraIndex: number;
  isTurnZero?: boolean;
  onSelectFocus?: (modelId: string) => void;
}

/**
 * Ultra-clean single translucent top pill row showing ONLY:
 * 1) Faction name
 * 2) Primary numeric metric (AVG)
 * 3) One thin animated progress bar
 */
export function MinimalTopHud({
  models,
  eraIndex,
  isTurnZero = false,
  onSelectFocus,
}: MinimalTopHudProps) {
  return (
    <div
      className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 max-w-[96vw]"
      role="region"
      aria-label="Faction Summary Strip"
    >
      {models.map((m) => {
        const era = isTurnZero ? m.eras[0] : (m.eras[eraIndex] ?? m.eras[0]);
        const avg = era ? computeFinalAverage(era) : 0;
        const pct = Math.max(4, Math.min(100, avg));
        const isReal = m.id === 'real';

        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onSelectFocus?.(m.id)}
            className={`pointer-events-auto flex flex-col gap-1 rounded-full border px-3.5 py-1.5 backdrop-blur-[2px] shadow-lg transition-colors min-w-[138px] cursor-pointer ${
              isReal
                ? 'bg-[#1a1714]/88 border-stone-500/75 border-dashed hover:border-stone-300'
                : 'bg-[#0b1222]/85 border-slate-700/80 hover:border-slate-500'
            }`}
          >
            <div className="flex items-center justify-between gap-2.5">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="w-2 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: m.color }}
                />
                <span className="font-[var(--font-display)] text-[11px] font-bold text-white whitespace-nowrap">
                  {isReal ? 'REAL HISTORY' : m.name}
                </span>
              </span>
              <span className="font-mono text-[11px] font-extrabold text-slate-100 tabular-nums whitespace-nowrap">
                {avg.toFixed(1)}
              </span>
            </div>
            <div className="h-1 w-full rounded-full bg-slate-800/90 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${pct}%`,
                  backgroundColor: m.color,
                }}
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}
