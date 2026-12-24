import { X } from 'lucide-react';
import { ModelLane } from '../types/episode';
import { RegionDecisionMemo } from '../regions/types';

interface ReasoningMemoOverlayProps {
  model: ModelLane;
  eraLabel: string;
  eraIndex: number;
  memoEntry?: RegionDecisionMemo | null;
  onClose: () => void;
}

function splitByHighlight(text: string, highlight: string): {
  before: string;
  match: string;
  after: string;
} | null {
  const trimmed = highlight.trim();
  if (!trimmed) return null;
  const idx = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (idx === -1) return null;
  return {
    before: text.slice(0, idx),
    match: text.slice(idx, idx + trimmed.length),
    after: text.slice(idx + trimmed.length),
  };
}

export function ReasoningMemoOverlay({
  model,
  eraLabel,
  eraIndex,
  memoEntry,
  onClose,
}: ReasoningMemoOverlayProps) {
  const era = model.eras[eraIndex] ?? model.eras[0];
  if (!era && !memoEntry) return null;
  const isReal = model.id === 'real';

  const displayDate = memoEntry?.date || eraLabel;
  const displayDecision = memoEntry?.decision || era?.decision || '';
  const displayMemo = memoEntry?.memo || era?.quote || '';
  const displayHighlight = memoEntry?.highlight || '';
  const inlineParts = displayHighlight
    ? splitByHighlight(displayMemo, displayHighlight)
    : null;

  return (
    <div
      className="pointer-events-none fixed bottom-28 right-6 z-25 w-[min(430px,90vw)]"
      role="region"
      aria-label="Highlighted Reasoning Memo"
    >
      <article
        key={`${model.id}-${eraIndex}-${displayDate}`}
        className="pointer-events-auto modal-enter relative rounded-xl border border-[#d6c9ae] bg-[#fbf7ee]/97 text-[#1e1b18] shadow-2xl px-4 py-3.5 overflow-hidden"
      >
        {/* Subtle top archive color bar */}
        <div
          aria-hidden="true"
          className="absolute top-0 left-0 right-0 h-1"
          style={{ backgroundColor: model.color }}
        />

        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-[0.18em] text-[#78716c]">
              <span
                className="w-2 h-2 rounded-xs shrink-0"
                style={{ backgroundColor: model.color }}
              />
              <span className="truncate">
                {isReal ? 'Archival Memo • Est.' : `${model.name} • Reasoning Memo`}
              </span>
            </div>
            <div className="text-[10px] font-mono font-semibold text-[#57534e] mt-0.5">
              {displayDate}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close memo"
            className="p-1 rounded-md text-[#78716c] hover:text-[#1c1917] hover:bg-[#ede5d4] transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Decision Title */}
        <h4 className="font-[var(--font-display)] text-sm font-extrabold text-[#111827] leading-snug mb-2">
          {displayDecision}
        </h4>

        {/* Full Memo Text on Warm Archival Paper with Inline Yellow Highlighter Sweep */}
        <p className="text-xs leading-relaxed text-[#292524] border-l-2 border-[#d6c9ae] pl-2.5 whitespace-pre-line">
          {inlineParts ? (
            <>
              {inlineParts.before}
              <mark className="relative inline bg-transparent text-[#111827] font-semibold px-0.5">
                <span
                  aria-hidden="true"
                  className="highlight-sweep absolute inset-x-[-2px] bottom-[1px] h-[88%] rounded-[2px] bg-[#fde047]/72 -z-0"
                />
                <span className="relative z-10">{inlineParts.match}</span>
              </mark>
              {inlineParts.after}
            </>
          ) : (
            displayMemo
          )}
        </p>

        {/* Separate Yellow-Highlighted Key Line when highlight is a distilled pull-quote */}
        {displayHighlight && !inlineParts && (
          <div className="mt-2.5 pt-2 border-t border-[#e8dfd0]">
            <div className="text-[9px] font-mono uppercase tracking-[0.16em] text-[#78716c] mb-1">
              Key Line
            </div>
            <div className="relative inline">
              <mark className="relative inline bg-transparent text-xs font-bold text-[#111827] leading-snug px-0.5">
                <span
                  aria-hidden="true"
                  className="highlight-sweep absolute inset-x-[-2px] bottom-[1px] h-[88%] rounded-[2px] bg-[#fde047]/75 -z-0"
                />
                <span className="relative z-10">&ldquo;{displayHighlight}&rdquo;</span>
              </mark>
            </div>
          </div>
        )}

        {era?.budget && (
          <p className="text-[10px] font-mono text-[#57534e] mt-2.5 pt-1.5 border-t border-[#e8dfd0] truncate">
            {era.budget}
          </p>
        )}
      </article>
    </div>
  );
}
