import { Dices, RefreshCw } from 'lucide-react';
import { EraFateVerdict } from '../types/episode';

interface JudgeVerdictBadgeProps {
  verdict: EraFateVerdict;
  cleanRecordMode: boolean;
  onOpenFate: () => void;
  onReroll: () => void;
}

export function JudgeVerdictBadge({
  verdict,
  cleanRecordMode,
  onOpenFate,
  onReroll,
}: JudgeVerdictBadgeProps) {
  const anyHit = verdict.results.some((r) => !r.survived);

  return (
    <div className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-3 rounded-lg border border-slate-700/85 bg-[#0a0f1c]/95 px-3.5 py-1.5 shadow-xl max-w-[98%]">
      <button
        type="button"
        onClick={onOpenFate}
        className="flex flex-wrap items-center gap-x-2 gap-y-1 text-left min-w-0"
        title="View Fate Engine Verdict (D)"
      >
        <Dices
          className={`w-3.5 h-3.5 shrink-0 ${
            anyHit ? 'text-red-400' : 'text-emerald-400'
          }`}
        />
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300 shrink-0">
          Judge Verdict
        </span>
        <span className="text-slate-600" aria-hidden="true">
          ·
        </span>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono">
          {verdict.results.map((r) => (
            <span key={r.modelId} className="inline-flex items-center gap-1 whitespace-nowrap">
              <span
                className="w-1.5 h-1.5 rounded-sm shrink-0"
                style={{ backgroundColor: r.color }}
              />
              <span className="text-slate-200 font-semibold">{r.modelName}</span>
              <span
                className={
                  r.survived
                    ? 'text-emerald-400 font-bold'
                    : 'text-red-400 font-bold'
                }
              >
                {r.survived ? 'SURVIVED' : 'CRISIS HIT'} ({r.roll}/{r.target})
              </span>
            </span>
          ))}
        </div>
      </button>

      {!cleanRecordMode && (
        <button
          type="button"
          onClick={onReroll}
          title="Re-roll Fate for this Era"
          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-amber-300 transition-colors shrink-0"
        >
          <RefreshCw className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}
