import { Check, X } from 'lucide-react';
import { PaperCardSpec } from '../types/episode';
import { clamp01, easeOutBack, easeOutCubic, lerp, remap } from '../utils/clockEasing';
import { ResourceShutoffStrip, UtilityIconKind } from './NeonMicroGraphics';

interface PaperCardOverlayProps {
  card: PaperCardSpec;
  eraLabel?: string;
  utilityKinds?: UtilityIconKind[];
  shotProgress?: number;
  shotElapsedSec?: number;
  onClose?: () => void;
}

/**
 * Beat B Opaque #05080f stage hosting a crisp archival paper card.
 * Supports 4 clean variants: rule, forecast, checklist, report_card.
 * Strictly locked to shotElapsedSec with zero wall-clock timers or CSS keyframes.
 */
export function PaperCardOverlay({
  card,
  eraLabel,
  utilityKinds = [],
  shotProgress,
  shotElapsedSec,
  onClose,
}: PaperCardOverlayProps) {
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 10);
  const p = clamp01(shotProgress ?? 0);
  const cardT = easeOutCubic(remap(t, 0.0, 0.34));
  const glideScale = lerp(0.95, 1, cardT) * lerp(1.0, 1.05, p);
  const glideX = Math.sin(p * Math.PI) * 5;
  const glideY = lerp(16, 0, cardT) - p * 6;

  return (
    <div
      role="region"
      aria-label={`Paper Card: ${card.title}`}
      className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center gap-5 px-6 py-8 bg-[#05080f]"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 66% 56% at 50% 45%, rgba(15, 23, 42, 0.82) 0%, #05080f 80%), linear-gradient(rgba(148, 163, 184, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.04) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 44px 44px, 44px 44px',
      }}
    >
      {/* Top shot hairline */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-white/10">
        <div
          className="h-full w-full origin-left bg-[#facc15]"
          style={{ transform: `scaleX(${p.toFixed(4)})` }}
        />
      </div>

      <div
        className="pointer-events-auto relative w-full max-w-xl rounded-xl border border-[#d6ccb8] bg-[#f3ede0] text-[#1c1917] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_28px_72px_rgba(0,0,0,0.85)] overflow-hidden"
        style={{
          opacity: cardT,
          transform: `translate3d(${glideX.toFixed(2)}px, ${glideY.toFixed(2)}px, 0) rotate(${lerp(-1.4, -0.35 + p * 0.25, cardT).toFixed(3)}deg) scale(${glideScale.toFixed(4)})`,
          backgroundImage:
            'repeating-linear-gradient(transparent, transparent 27px, rgba(120, 113, 108, 0.11) 28px)',
        }}
      >
        <div
          className="h-2 w-full"
          style={{ backgroundColor: card.accentColor || '#b45309' }}
        />

        <div className="px-7 pt-5 pb-3 flex items-start justify-between gap-4 border-b border-[#d6ccb8] bg-[#f3ede0]/92">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block bg-[#facc15]/75 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#1c1917]">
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
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#78716c]">
                  · {eraLabel}
                </span>
              )}
            </div>
            <h3 className="mt-1.5 font-[var(--font-display)] text-2xl md:text-3xl font-extrabold tracking-tight text-[#1c1917] leading-tight">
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

        <div className="px-7 py-6">
          {(card.variant === 'rule' || card.variant === 'forecast') && (
            <div className="space-y-4">
              {card.body && (
                <p className="font-[var(--font-display)] text-lg md:text-2xl font-bold leading-snug text-[#1c1917]">
                  {card.body}
                </p>
              )}
              {card.highlight && (
                <div className="inline-flex items-center gap-2 rounded-sm border border-[#ca8a04]/50 bg-[#facc15]/65 px-3 py-1.5 font-mono text-xs font-extrabold uppercase tracking-wider text-[#1c1917]">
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
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-700 text-white shadow-sm"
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
                  className="flex items-center justify-between gap-4 rounded-lg border border-[#d6ccb8] bg-[#faf6ee] px-4 py-2.5"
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

      {utilityKinds.length > 0 && (
        <ResourceShutoffStrip utilityKinds={utilityKinds} shotElapsedSec={t} inline />
      )}
    </div>
  );
}
