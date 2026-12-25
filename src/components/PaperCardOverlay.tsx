import { Check, X } from 'lucide-react';
import { PaperCardSpec } from '../types/episode';
import { clamp01, easeOutBack, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface PaperCardOverlayProps {
  card: PaperCardSpec;
  eraLabel?: string;
  shotProgress?: number;
  shotElapsedSec?: number;
  onClose?: () => void;
}

/**
 * Tactile off-white/cream paper card replacing dense spreadsheets at video speed.
 * Supports 4 clean variants: rule, forecast, checklist, report_card.
 * Strictly locked to shotElapsedSec with zero wall-clock timers or CSS keyframes.
 */
export function PaperCardOverlay({
  card,
  eraLabel,
  shotElapsedSec,
  onClose,
}: PaperCardOverlayProps) {
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 10);
  const cardT = easeOutCubic(remap(t, 0.0, 0.42));

  return (
    <div
      role="region"
      aria-label={`Paper Card: ${card.title}`}
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center px-6 py-8"
    >
      <div
        className="pointer-events-auto relative w-full max-w-xl rounded-xl border border-[#d6cbb3] bg-[#f7f1e3] text-[#1c1917] shadow-[0_28px_70px_rgba(0,0,0,0.62)] overflow-hidden"
        style={{
          opacity: cardT,
          transform: `translate3d(0, ${lerp(18, 0, cardT).toFixed(2)}px, 0) rotate(${lerp(-1.5, -0.4, cardT).toFixed(3)}deg) scale(${lerp(0.96, 1, cardT).toFixed(4)})`,
          backgroundImage:
            'repeating-linear-gradient(transparent, transparent 27px, rgba(120, 113, 108, 0.11) 28px)',
        }}
      >
        {/* Top tactile binding stripe */}
        <div
          className="h-2 w-full"
          style={{ backgroundColor: card.accentColor || '#b45309' }}
        />

        {/* Header */}
        <div className="px-7 pt-5 pb-3 flex items-start justify-between gap-4 border-b border-[#d6cbb3]/80 bg-[#f7f1e3]/90">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#78716c]">
                {card.badge ||
                  (card.variant === 'rule'
                    ? 'FIELD RULE'
                    : card.variant === 'forecast'
                      ? 'FORECAST'
                      : card.variant === 'checklist'
                        ? 'CHECKLIST'
                        : 'REPORT CARD')}
              </span>
              {eraLabel && (
                <span className="font-mono text-[10px] text-[#a8a29e]">· {eraLabel}</span>
              )}
            </div>
            <h3 className="mt-1 font-[var(--font-display)] text-2xl md:text-3xl font-extrabold tracking-tight text-[#1c1917] leading-tight">
              {card.title}
            </h3>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close paper card"
              className="p-1.5 rounded-md text-[#78716c] hover:text-[#1c1917] hover:bg-black/5 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body Variants */}
        <div className="px-7 py-6">
          {(card.variant === 'rule' || card.variant === 'forecast') && (
            <div className="space-y-4">
              {card.body && (
                <p className="font-[var(--font-display)] text-lg md:text-2xl font-bold leading-snug text-[#1c1917]">
                  {card.body}
                </p>
              )}
              {card.highlight && (
                <div className="inline-flex items-center gap-2 rounded-md border border-[#b45309]/40 bg-[#fde68a]/65 px-3 py-1.5 font-mono text-xs font-extrabold uppercase tracking-wider text-[#78350f]">
                  {card.highlight}
                </div>
              )}
            </div>
          )}

          {card.variant === 'checklist' && (
            <ul className="space-y-3">
              {(card.items ?? []).slice(0, 5).map((item, idx) => {
                const checkStart = 0.18 + idx * 0.14;
                const checkPopT = easeOutBack(remap(t, checkStart, checkStart + 0.32));
                const checkAlpha = clamp01(remap(t, checkStart, checkStart + 0.12));
                return (
                  <li
                    key={`${item}-${idx}`}
                    className="flex items-start gap-3 text-base md:text-lg font-semibold text-[#1c1917]"
                  >
                    <span
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm"
                      style={{
                        opacity: checkAlpha,
                        transform: `scale(${lerp(0.4, 1, checkPopT).toFixed(4)}) rotate(${lerp(-12, 0, checkPopT).toFixed(2)}deg)`,
                      }}
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>
                    <span className="leading-snug">{item}</span>
                  </li>
                );
              })}
            </ul>
          )}

          {card.variant === 'report_card' && (
            <div className="space-y-2.5">
              {(card.grades ?? []).slice(0, 4).map((g, idx) => (
                <div
                  key={`${g.label}-${idx}`}
                  className="flex items-center justify-between gap-4 rounded-lg border border-[#d6cbb3] bg-white/75 px-4 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3 w-3 rounded-sm shrink-0"
                      style={{ backgroundColor: g.color || '#64748b' }}
                    />
                    <span className="font-[var(--font-display)] text-base md:text-lg font-extrabold text-[#1c1917] whitespace-nowrap">
                      {g.label}
                    </span>
                    {g.note && (
                      <span className="hidden sm:inline text-xs text-[#57534e] font-medium">
                        {g.note}
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-2.5 shrink-0">
                    {g.score !== undefined && (
                      <span className="font-mono text-sm font-bold text-[#57534e] tabular-nums">
                        {g.score}
                      </span>
                    )}
                    <span
                      className="font-[var(--font-display)] text-2xl md:text-3xl font-black leading-none min-w-[2.2ch] text-right"
                      style={{ color: g.color || '#1c1917' }}
                    >
                      {g.grade}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {card.footer && (
            <div className="mt-5 pt-3 border-t border-dashed border-[#c7bba0] font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#78716c]">
              {card.footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
