import { X } from 'lucide-react';
import { ModelLane } from '../types/episode';

interface ReasoningMemoOverlayProps {
  model: ModelLane;
  eraLabel: string;
  eraIndex: number;
  onClose: () => void;
}

export function ReasoningMemoOverlay({
  model,
  eraLabel,
  eraIndex,
  onClose,
}: ReasoningMemoOverlayProps) {
  const era = model.eras[eraIndex] ?? model.eras[0];
  if (!era) return null;
  const isReal = model.id === 'real';

  return (
    <div
      className="pointer-events-none fixed bottom-28 right-6 z-25 w-[min(360px,88vw)]"
      role="region"
      aria-label="Highlighted Reasoning Memo"
    >
      <article className="pointer-events-auto modal-enter relative rounded-xl border border-[#d6c9ae] bg-[#fbf7ee]/96 text-[#1e1b18] shadow-2xl px-4 py-3.5 overflow-hidden">
        {/* Subtle top archive tape */}
        <div
          aria-hidden="true"
          className="absolute top-0 left-0 right-0 h-1"
          style={{ backgroundColor: model.color }}
        />

        <div className="flex items-start justify-between gap-2 mb-1.5">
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
            <div className="text-[10px] font-mono text-[#57534e] mt-0.5">
              {eraLabel}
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

        {/* Highlighted key decision line with animated yellow sweep */}
        <div className="relative inline-block mb-2">
          <span
            aria-hidden="true"
            className="highlight-sweep absolute inset-x-[-2px] bottom-0 h-[55%] rounded-xs bg-[#fde047]/70 -z-0"
          />
          <p className="relative z-10 font-[var(--font-display)] text-sm font-extrabold text-[#111827] leading-snug">
            {era.decision}
          </p>
        </div>

        <blockquote className="text-xs italic leading-relaxed text-[#292524] border-l-2 border-[#d6c9ae] pl-2.5">
          &ldquo;{era.quote}&rdquo;
        </blockquote>

        <p className="text-[10px] font-mono text-[#57534e] mt-2 pt-1.5 border-t border-[#e8dfd0] truncate">
          {era.budget}
        </p>
      </article>
    </div>
  );
}
