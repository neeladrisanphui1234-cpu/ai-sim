import { useEffect, useState } from 'react';
import { Terminal, X, RotateCw, FastForward } from 'lucide-react';
import { ModelLane } from '../types/episode';
import { SoundEngine } from '../audio/SoundEngine';

interface RawQuoteOverlayProps {
  models: ModelLane[];
  eraLabel: string;
  eraIndex: number;
  soundEngine?: SoundEngine | null;
  onClose: () => void;
}

export function RawQuoteOverlay({
  models,
  eraLabel,
  eraIndex,
  soundEngine,
  onClose,
}: RawQuoteOverlayProps) {
  const [typedChars, setTypedChars] = useState(0);
  const [selectedId, setSelectedId] = useState<string>('all');

  const maxQuoteLen = Math.max(
    ...models.map((m) => (m.eras[eraIndex]?.quote ?? '').length),
    1,
  );

  useEffect(() => {
    setTypedChars(0);
  }, [eraIndex, selectedId]);

  useEffect(() => {
    if (typedChars >= maxQuoteLen) return;
    const timer = window.setTimeout(() => {
      setTypedChars((c) => {
        const next = Math.min(maxQuoteLen, c + 2);
        if (next % 6 === 2) {
          soundEngine?.playTypewriterTick((next % 12) / 12 - 0.5);
        }
        return next;
      });
    }, 18);
    return () => clearTimeout(timer);
  }, [typedChars, maxQuoteLen, soundEngine]);

  const visibleModels =
    selectedId === 'all' ? models : models.filter((m) => m.id === selectedId);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#070a10]/88 p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Raw AI Proof Overlay"
    >
      <div className="modal-enter w-full max-w-6xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-700/80 bg-[#0b0f18] shadow-2xl overflow-hidden">
        {/* Terminal Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#101624] border-b border-slate-800">
          <div className="flex items-center gap-3">
            <Terminal className="w-4 h-4 text-sky-400 shrink-0" />
            <h2 className="font-mono text-sm font-bold text-slate-100 tracking-wide">
              RAW AI DECISION TRANSCRIPT · {eraLabel}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* Filter by model */}
            <div className="flex items-center bg-[#0b0f18] border border-slate-800 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setSelectedId('all')}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                  selectedId === 'all'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                All 3
              </button>
              {models.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedId(m.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                    selectedId === m.id
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>

            {typedChars < maxQuoteLen ? (
              <button
                type="button"
                onClick={() => setTypedChars(maxQuoteLen)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs font-mono text-slate-300 hover:bg-slate-800 transition-colors"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>Skip</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setTypedChars(0)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-700 text-xs font-mono text-slate-300 hover:bg-slate-800 transition-colors"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Replay</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Raw AI Quote"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Model Terminal Columns */}
        <div
          className={`doc-scroll overflow-y-auto p-6 grid gap-5 ${
            visibleModels.length === 1
              ? 'grid-cols-1 max-w-3xl mx-auto w-full'
              : 'grid-cols-1 lg:grid-cols-3'
          }`}
        >
          {visibleModels.map((model) => {
            const entry = model.eras[eraIndex] ?? model.eras[0];
            const revealedQuote = entry.quote.slice(0, typedChars);
            const stillTyping = typedChars < entry.quote.length;

            return (
              <article
                key={model.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0f1522] p-5"
              >
                <div>
                  {/* Model Name Header */}
                  <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-sm"
                          style={{ backgroundColor: model.color }}
                        />
                        <h3 className="font-[var(--font-display)] text-base font-bold text-white">
                          {model.name}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{model.archetype}</p>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">
                      {entry.status}
                    </span>
                  </div>

                  {/* Decision */}
                  <div className="mb-4">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                      DECISION_TITLE
                    </div>
                    <div className="text-sm font-bold text-slate-100">
                      {entry.decision}
                    </div>
                  </div>

                  {/* Budget Split */}
                  <div className="mb-4">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                      BUDGET_SPLIT
                    </div>
                    <div className="font-mono text-xs text-amber-300 bg-[#090d16] border border-slate-800/90 rounded-lg px-3 py-2 leading-relaxed">
                      {entry.budget}
                    </div>
                  </div>

                  {/* Policy */}
                  <div className="mb-4">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                      POLICY
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {entry.policy}
                    </p>
                  </div>

                  {/* Crisis or Gamble */}
                  <div className="mb-5">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-red-400/90 mb-1">
                      CRISIS_OR_GAMBLE
                    </div>
                    <p className="text-xs text-red-200/85 leading-relaxed">
                      {entry.crisis}
                    </p>
                  </div>
                </div>

                {/* Typewriter Leader Quote */}
                <div className="pt-4 border-t border-slate-800">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">
                    LEADER_QUOTE
                  </div>
                  <blockquote className="font-mono text-xs md:text-[13px] leading-relaxed text-slate-50 bg-[#090d16] border border-slate-800 rounded-lg p-3.5 min-h-[78px]">
                    &ldquo;{revealedQuote}
                    {stillTyping && (
                      <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-amber-400 align-middle" />
                    )}
                    {!stillTyping && <>&rdquo;</>}
                  </blockquote>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
