import { useEffect, useRef, useState } from 'react';
import { Dices, ShieldAlert, ShieldCheck } from 'lucide-react';
import { EraFateVerdict } from '../types/episode';
import { STAT_LABELS } from '../data/fateEngine';
import { SoundEngine } from '../audio/SoundEngine';

interface CornerDiceToastProps {
  verdict: EraFateVerdict | null;
  rollTriggerKey: number;
  visible: boolean;
  soundEngine: SoundEngine | null;
  onSettled?: (verdict: EraFateVerdict) => void;
}

export function CornerDiceToast({
  verdict,
  rollTriggerKey,
  visible,
  soundEngine,
  onSettled,
}: CornerDiceToastProps) {
  const [settled, setSettled] = useState(false);
  const [displayNums, setDisplayNums] = useState<number[]>(() =>
    verdict ? verdict.results.map(() => 50) : [50, 50, 50],
  );
  const soundRef = useRef(soundEngine);
  soundRef.current = soundEngine;
  const onSettledRef = useRef(onSettled);
  onSettledRef.current = onSettled;

  useEffect(() => {
    if (!verdict || !visible) return;
    setSettled(false);
    let cancelled = false;
    const timeouts: number[] = [];

    // Fast punchy 1.25s d100 spin for corner documentary toast
    const tickDelays = [45, 55, 65, 80, 95, 115, 135, 160, 190, 225];
    let elapsed = 0;

    tickDelays.forEach((delay, stepIdx) => {
      elapsed += delay;
      const t = window.setTimeout(() => {
        if (cancelled) return;
        soundRef.current?.playDieTick(stepIdx / tickDelays.length);
        setDisplayNums(
          verdict.results.map((r, mIdx) => {
            if (stepIdx >= tickDelays.length - 2 && mIdx === 0) {
              return r.roll;
            }
            return ((Math.floor(Math.random() * 99) + stepIdx * 19 + mIdx * 29) % 100) + 1;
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
        soundRef.current?.playDramaticBoom(0.8);
      } else {
        soundRef.current?.playUpliftChime();
      }
      onSettledRef.current?.(verdict);
    }, elapsed + 160);
    timeouts.push(settleTimer);

    return () => {
      cancelled = true;
      timeouts.forEach((id) => clearTimeout(id));
    };
  }, [verdict, rollTriggerKey, visible]);

  if (!verdict) return null;

  const statName = STAT_LABELS[verdict.shock.test] ?? verdict.shock.test.toUpperCase();
  const anyHit = settled && verdict.results.some((r) => !r.survived);
  const allSurvived = settled && verdict.results.every((r) => r.survived);

  return (
    <aside
      aria-live="polite"
      aria-label="Fate Engine Corner Roll"
      className={`pointer-events-none fixed bottom-24 right-5 z-30 w-[348px] max-w-[92vw] rounded-xl border bg-[#0b101c]/92 p-3.5 shadow-2xl transition-all duration-300 ease-out ${
        anyHit
          ? 'border-red-500/75'
          : allSurvived
            ? 'border-emerald-500/70'
            : 'border-amber-500/55'
      } ${
        visible
          ? 'translate-x-0 opacity-100'
          : 'translate-x-10 opacity-0'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-amber-300">
            <Dices className="w-3.5 h-3.5 shrink-0" />
            <span>FATE DIE · {verdict.eraLabel}</span>
          </div>
          <div className="font-[var(--font-display)] text-sm font-bold text-white truncate mt-0.5">
            {verdict.shock.title}
          </div>
          <div className="font-mono text-[10px] text-slate-400">
            Tests {statName} (≤ Target)
          </div>
        </div>

        {/* Status Pill */}
        {settled ? (
          anyHit ? (
            <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 bg-red-500/20 border border-red-400/70 font-mono text-[10px] font-extrabold uppercase tracking-wider text-red-300 shrink-0">
              <ShieldAlert className="w-3 h-3" />
              CRISIS HIT
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 bg-emerald-500/20 border border-emerald-400/70 font-mono text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 shrink-0">
              <ShieldCheck className="w-3 h-3" />
              SURVIVED
            </span>
          )
        ) : (
          <span className="rounded px-2 py-0.5 bg-amber-500/15 border border-amber-400/50 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-200 shrink-0">
            ROLLING
          </span>
        )}
      </div>

      {/* 3 Compact Model Roll Rows */}
      <div className="grid grid-cols-3 gap-2">
        {verdict.results.map((res, idx) => {
          const num = displayNums[idx] ?? res.roll;
          const isCrisisHit = settled && !res.survived;
          const isSurvived = settled && res.survived;

          return (
            <div
              key={res.modelId}
              className={`rounded-lg border px-2 py-1.5 transition-colors ${
                isCrisisHit
                  ? 'bg-[#211017] border-red-500/75'
                  : isSurvived
                    ? 'bg-[#0e1e1a] border-emerald-500/65'
                    : 'bg-[#121827] border-slate-700/80'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span
                  className="w-2 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: res.color }}
                />
                <span className="text-[11px] font-bold text-slate-100 truncate">
                  {res.modelName}
                </span>
              </div>

              <div className="flex items-center justify-between gap-1">
                <svg
                  viewBox="0 0 80 80"
                  className={`w-6 h-6 shrink-0 ${!settled ? 'fate-die-spin' : ''}`}
                >
                  <polygon
                    points="40,6 70,23 70,57 40,74 10,57 10,23"
                    fill="none"
                    stroke={
                      isCrisisHit ? '#ef4444' : isSurvived ? '#10b981' : res.color
                    }
                    strokeWidth="5"
                  />
                </svg>

                <div className="text-right">
                  <div
                    className={`font-mono text-lg font-extrabold leading-none tabular-nums ${
                      isCrisisHit
                        ? 'text-red-400'
                        : isSurvived
                          ? 'text-emerald-400'
                          : 'text-slate-100'
                    }`}
                  >
                    {String(num).padStart(2, '0')}
                  </div>
                  <div className="font-mono text-[9px] text-slate-400 tabular-nums mt-0.5">
                    ≤{res.target}
                  </div>
                </div>
              </div>

              <div className="mt-1 font-mono text-[9px] font-bold uppercase tracking-wider truncate">
                {!settled ? (
                  <span className="text-amber-300/80">d100...</span>
                ) : res.survived ? (
                  <span className="text-emerald-400">SURVIVED</span>
                ) : (
                  <span className="text-red-400">CRISIS HIT</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
