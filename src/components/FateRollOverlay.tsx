import { useEffect, useRef, useState } from 'react';
import { Dices, RefreshCw, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { EraFateVerdict } from '../types/episode';
import { STAT_LABELS } from '../data/fateEngine';
import { SoundEngine } from '../audio/SoundEngine';

interface FateRollOverlayProps {
  verdict: EraFateVerdict;
  rollTriggerKey: number;
  soundEngine: SoundEngine | null;
  onReroll: () => void;
  onClose: () => void;
}

export function FateRollOverlay({
  verdict,
  rollTriggerKey,
  soundEngine,
  onReroll,
  onClose,
}: FateRollOverlayProps) {
  const [settled, setSettled] = useState(false);
  const [displayNums, setDisplayNums] = useState<number[]>(() =>
    verdict.results.map(() => 50),
  );
  const soundRef = useRef(soundEngine);
  soundRef.current = soundEngine;

  // Spinning d100 roulette slowing down tick... tick... tick...
  useEffect(() => {
    setSettled(false);
    let cancelled = false;
    const timeouts: number[] = [];

    // Ease-out schedule of 16 ticks over ~1.85s
    const tickDelays = [
      45, 55, 65, 75, 85, 95, 110, 125, 145, 170, 200, 235, 280, 340,
    ];
    let elapsed = 0;

    tickDelays.forEach((delay, stepIdx) => {
      elapsed += delay;
      const t = window.setTimeout(() => {
        if (cancelled) return;
        const progress = stepIdx / tickDelays.length;
        soundRef.current?.playDieTick(progress);

        setDisplayNums(
          verdict.results.map((r, mIdx) => {
            if (stepIdx >= tickDelays.length - 2 && mIdx === 0) {
              return r.roll;
            }
            return ((Math.floor(Math.random() * 99) + stepIdx * 17 + mIdx * 31) % 100) + 1;
          }),
        );
      }, elapsed);
      timeouts.push(t);
    });

    const settleTimer = window.setTimeout(() => {
      if (cancelled) return;
      setDisplayNums(verdict.results.map((r) => r.roll));
      setSettled(true);

      const anyCrisisHit = verdict.results.some((r) => !r.survived);
      if (anyCrisisHit) {
        soundRef.current?.playDramaticBoom(0.95);
      } else {
        soundRef.current?.playUpliftChime();
      }
    }, elapsed + 220);
    timeouts.push(settleTimer);

    return () => {
      cancelled = true;
      timeouts.forEach((id) => clearTimeout(id));
    };
  }, [verdict, rollTriggerKey]);

  const statName = STAT_LABELS[verdict.shock.test] ?? verdict.shock.test.toUpperCase();

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060911]/92 p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Fate Engine d100 Roll"
    >
      <div className="modal-enter relative w-full max-w-5xl rounded-2xl border border-amber-500/35 bg-[#0c111d] p-7 shadow-2xl">
        {/* Top Action Controls */}
        <div className="absolute top-5 right-5 flex items-center gap-2">
          <button
            type="button"
            onClick={onReroll}
            title="Re-roll Fate d100"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-[#141b2c] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-300" />
            <span>Re-roll</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Fate Engine"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Header: Historical Shock */}
        <div className="pr-32 mb-6">
          <div className="flex items-center gap-2.5 text-amber-400 font-mono text-xs uppercase tracking-[0.18em] mb-1.5">
            <Dices className="w-4 h-4 shrink-0" />
            <span>
              4th AI Judge · FATE ENGINE · {verdict.eraLabel}
            </span>
          </div>
          <h2 className="font-[var(--font-display)] text-2xl md:text-3xl font-extrabold tracking-tight text-white">
            {verdict.shock.title}
          </h2>
          <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-400">
            <span>{verdict.shock.description}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-amber-300 uppercase">
              Tests {statName} (Roll ≤ Target to Survive)
            </span>
          </div>
        </div>

        {/* 3 Model d100 Tumblers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {verdict.results.map((res, idx) => {
            const num = displayNums[idx] ?? res.roll;
            const isCrisisHit = settled && !res.survived;
            const isSurvived = settled && res.survived;

            return (
              <div
                key={res.modelId}
                className={`relative rounded-xl border p-5 transition-colors ${
                  isCrisisHit
                    ? 'bg-[#1c1015] border-red-500/75 crisis-shatter'
                    : isSurvived
                      ? 'bg-[#0e1b18] border-emerald-500/70'
                      : 'bg-[#121827] border-slate-700/80'
                }`}
              >
                {/* Shatter fracture SVG overlay when Crisis Hit */}
                {isCrisisHit && (
                  <svg
                    viewBox="0 0 200 120"
                    className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
                    preserveAspectRatio="none"
                  >
                    <polyline
                      points="15,0 58,42 36,68 95,120"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="1.8"
                    />
                    <polyline
                      points="148,0 112,48 165,88 140,120"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="1.4"
                    />
                  </svg>
                )}

                {/* Model Header */}
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: res.color }}
                    />
                    <span className="font-[var(--font-display)] text-base font-bold text-white truncate">
                      {res.modelName}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                    {res.statKey.toUpperCase()} {res.statValue} → ≤{res.target}
                  </span>
                </div>

                {/* Spinning d100 Faceted Die + Number */}
                <div className="flex items-center justify-between gap-4 py-3 px-4 rounded-xl bg-[#090d17] border border-slate-800/90 mb-4">
                  <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
                    <svg
                      viewBox="0 0 80 80"
                      className={`w-16 h-16 ${!settled ? 'fate-die-spin' : ''}`}
                    >
                      <polygon
                        points="40,4 72,22 72,58 40,76 8,58 8,22"
                        fill="none"
                        stroke={
                          isCrisisHit
                            ? '#ef4444'
                            : isSurvived
                              ? '#10b981'
                              : res.color
                        }
                        strokeWidth="3"
                      />
                      <polygon
                        points="40,14 62,27 62,53 40,66 18,53 18,27"
                        fill="none"
                        stroke="rgba(148,163,184,0.28)"
                        strokeWidth="1.5"
                      />
                    </svg>
                    <span className="absolute font-mono text-[10px] font-bold text-slate-400 uppercase tracking-wider -bottom-1">
                      d100
                    </span>
                  </div>

                  <div className="text-right">
                    <div
                      className={`font-mono text-4xl font-extrabold tabular-nums leading-none ${
                        isCrisisHit
                          ? 'text-red-400'
                          : isSurvived
                            ? 'text-emerald-400'
                            : 'text-slate-100'
                      }`}
                    >
                      {String(num).padStart(2, '0')}
                    </div>
                    <div className="font-mono text-[11px] text-slate-400 mt-1 tabular-nums">
                      Target ≤ {res.target}
                    </div>
                  </div>
                </div>

                {/* Outcome Badge + Judge Commentary */}
                <div className="min-h-[68px] flex flex-col justify-between">
                  {!settled ? (
                    <div className="font-mono text-xs uppercase tracking-widest text-amber-300/90">
                      Rolling Fate...
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 mb-1.5">
                        {res.survived ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                            <ShieldCheck className="w-4 h-4" />
                            SURVIVED
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold uppercase tracking-wider text-red-400">
                            <ShieldAlert className="w-4 h-4" />
                            CRISIS HIT
                          </span>
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-300">
                        {res.commentary}
                      </p>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
