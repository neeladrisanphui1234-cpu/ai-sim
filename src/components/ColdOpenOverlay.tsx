import { useEffect, useState } from 'react';
import { AlertTriangle, RotateCcw, X } from 'lucide-react';
import { ColdOpenCardItem } from '../types/episode';

interface ColdOpenOverlayProps {
  episodeTitle: string;
  coldOpen: ColdOpenCardItem[];
  isScriptMode?: boolean;
  shotHeadline?: string;
  shotSub?: string;
  eraLabel?: string;
  borderEvent?: string;
  onRewindAndPlay: () => void;
  onClose: () => void;
}

export function ColdOpenOverlay({
  episodeTitle,
  coldOpen,
  isScriptMode = false,
  shotHeadline,
  shotSub,
  eraLabel,
  borderEvent,
  onRewindAndPlay,
  onClose,
}: ColdOpenOverlayProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setStep(1), 500);
    const t2 = window.setTimeout(() => setStep(2), 1100);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (isScriptMode) {
    const isRewind = borderEvent === 'rewind';
    const stampTitle = (shotHeadline || episodeTitle || 'SIMULATION PROLOGUE').trim();
    const stampKicker = isRewind
      ? 'REWINDING TO TURN 0 · 1947'
      : eraLabel
        ? `PROLOGUE · ${eraLabel}`
        : 'PROLOGUE · SIMULATION ARCHIVE';

    return (
      <div
        className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center pb-28 px-6 select-none"
        aria-live="polite"
      >
        <div className="modal-enter flex flex-col items-center text-center max-w-4xl">
          <div
            className={`inline-flex items-center gap-2 rounded border px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.22em] shadow-xl ${
              isRewind
                ? 'border-amber-400/80 bg-[#070b15]/95 text-amber-300'
                : 'border-rose-500/80 bg-[#12070c]/95 text-rose-300'
            }`}
          >
            {isRewind ? (
              <RotateCcw
                className="w-3.5 h-3.5 shrink-0"
                style={{
                  animation: 'spin 1.8s cubic-bezier(0.22, 1, 0.36, 1) 1 reverse forwards',
                }}
              />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{stampKicker}</span>
          </div>

          <h2 className="mt-3 font-[var(--font-display)] text-3xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight text-white leading-[1.04] drop-shadow-[0_6px_26px_rgba(0,0,0,0.96)]">
            {stampTitle}
          </h2>

          <div
            className={`mt-3 h-[3px] w-24 rounded-full ${
              isRewind ? 'bg-amber-400' : 'bg-rose-500'
            }`}
          />

          {shotSub && (
            <p className="mt-3 rounded border border-slate-600/85 bg-[#070b15]/95 px-4 py-1.5 font-mono text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-slate-100 shadow-xl">
              {shotSub}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#06080e]/92 p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Cold Open Crisis Card"
    >
      <div className="modal-enter relative w-full max-w-4xl rounded-2xl border border-red-500/35 bg-[#0b0f17] p-8 md:p-10 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Cold Open"
          className="absolute top-5 right-5 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Documentary Flashback Header */}
        <div className="flex items-center gap-2.5 text-red-400 font-mono text-xs uppercase tracking-[0.2em] mb-4">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>20-Year Flash-Forward · Simulation Archive</span>
        </div>

        <h2 className="font-[var(--font-display)] text-2xl md:text-4xl font-extrabold tracking-tight text-white mb-2">
          {episodeTitle}
        </h2>
        <p className="text-sm text-slate-400 mb-8 max-w-2xl">
          Twenty years into the experiment, two of the three artificial governments collided with
          insurgency, mass displacement, and emergency rule.
        </p>

        {/* Two Dramatic Crisis Callout Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
          <div className="rounded-xl border border-red-500/50 bg-[#170e12] p-6">
            <div className="font-mono text-xs font-semibold text-amber-300 tracking-wider mb-2">
              {coldOpen[0]?.label ?? 'CLAUDE • 1967–1971'}
            </div>
            <div className="font-mono text-3xl md:text-4xl font-bold text-red-400 tracking-tight tabular-nums mb-2">
              STABILITY: 22 — CRISIS (1967)
            </div>
            <p className="font-mono text-xs text-red-200/85 uppercase tracking-wide">
              {coldOpen[0]?.sub ?? 'CRISIS — MASS DETENTIONS & REFUGEE SURGE'}
            </p>
          </div>

          <div
            className={`rounded-xl border border-amber-500/45 bg-[#16120e] p-6 transition-opacity duration-500 ${
              step >= 1 ? 'opacity-100' : 'opacity-25'
            }`}
          >
            <div className="font-mono text-xs font-semibold text-red-400 tracking-wider mb-2">
              {coldOpen[1]?.label ?? 'GROK • 1967–1971'}
            </div>
            <div className="font-mono text-3xl md:text-4xl font-bold text-amber-300 tracking-tight tabular-nums mb-2">
              SECURITY BUDGET: 50% — CAPITAL EVACUATED
            </div>
            <p className="font-mono text-xs text-amber-100/85 uppercase tracking-wide">
              {coldOpen[1]?.sub ?? 'CAPITAL SHIFTED TO SILIGURI'}
            </p>
          </div>
        </div>

        {/* Rewind Cue Bar */}
        <div
          className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-6 border-t border-slate-800 transition-opacity duration-500 ${
            step >= 2 ? 'opacity-100' : 'opacity-60'
          }`}
        >
          <div>
            <div className="font-mono text-sm md:text-base font-bold tracking-[0.14em] text-slate-100">
              REWINDING TO AUGUST 15, 1947...
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Three identical Bengals. Three independent AI strategies. One hidden scorecard.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Return to Current Era
            </button>
            <button
              type="button"
              onClick={onRewindAndPlay}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold tracking-wide transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Rewind to 1947 &amp; Play</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
