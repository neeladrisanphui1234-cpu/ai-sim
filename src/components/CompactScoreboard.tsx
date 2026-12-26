import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { CompactScoreboardSpec, ModelLane, computeFinalAverage } from '../types/episode';
import { clamp01, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface CompactScoreboardProps {
  scoreboard: CompactScoreboardSpec;
  models: ModelLane[];
  eraIndex: number;
  isTurnZero?: boolean;
  scoreOverrides?: Record<string, number> | null;
  shotProgress?: number;
  shotElapsedSec?: number;
}

/**
 * Clean #0f172a 4-row scoreboard comparing ChatGPT, Claude, Grok, and REAL HISTORY (Est.)
 * with clear delta arrows and large readable tabular numbers.
 * Strictly driven by shotProgress / shotElapsedSec with zero CSS transitions or timers.
 */
export function CompactScoreboard({
  scoreboard,
  models,
  eraIndex,
  isTurnZero = false,
  scoreOverrides = null,
  shotProgress,
  shotElapsedSec,
}: CompactScoreboardProps) {
  const p = clamp01(shotProgress ?? 1);
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 10);
  const cardT = easeOutCubic(remap(t, 0.0, 0.28));

  const rows =
    scoreboard.rows && scoreboard.rows.length > 0
      ? scoreboard.rows
      : models.slice(0, 4).map((m) => {
          const curEra = isTurnZero ? m.eras[0] : (m.eras[eraIndex] ?? m.eras[0]);
          const prevEra =
            !isTurnZero && eraIndex > 0 ? m.eras[eraIndex - 1] ?? curEra : curEra;
          const overrideScore =
            scoreOverrides && typeof scoreOverrides[m.id] === 'number'
              ? scoreOverrides[m.id]
              : null;
          const score =
            overrideScore !== null
              ? overrideScore
              : curEra
                ? computeFinalAverage(curEra)
                : 0;
          const prevScore = prevEra ? computeFinalAverage(prevEra) : score;
          const delta = Number((score - prevScore).toFixed(1));
          return {
            label: m.name,
            score: Number(score.toFixed(1)),
            delta,
            color: m.color,
          };
        });

  const maxScore = Math.max(100, ...rows.map((r) => r.score));

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center px-5 bg-[#05080f]"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 68% 58% at 50% 45%, rgba(15, 23, 42, 0.85) 0%, #05080f 80%), linear-gradient(rgba(148, 163, 184, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.04) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 44px 44px, 44px 44px',
      }}
    >
      <aside
        role="region"
        aria-label={scoreboard.title || 'Faction Scoreboard'}
        className="pointer-events-none relative box-border w-[min(480px,calc(100vw-40px))] rounded-2xl border border-white/14 bg-[#090e18] px-5 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_28px_72px_rgba(0,0,0,0.88)]"
        style={{
          opacity: cardT,
          transform: `translate3d(0, ${lerp(10, 0, cardT).toFixed(2)}px, 0) scale(${lerp(0.94, 1, cardT).toFixed(4)})`,
        }}
      >
        <div className="flex items-baseline justify-between gap-3 pb-3 border-b border-white/10">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#facc15]">
              {scoreboard.badge || 'SCOREBOARD'}
            </div>
            <h3 className="font-[var(--font-display)] text-xl md:text-2xl font-extrabold text-white leading-tight mt-0.5">
              {scoreboard.title || 'Cumulative Standing'}
            </h3>
          </div>
          {scoreboard.metricLabel && (
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 whitespace-nowrap">
              {scoreboard.metricLabel}
            </span>
          )}
        </div>

        <div className="mt-3 space-y-2.5">
          {rows.map((row, idx) => {
            const pct = Math.max(3, Math.min(100, (row.score / maxScore) * 100));
            const barStart = Math.min(0.28, 0.06 + idx * 0.05);
            const barT = easeOutCubic(remap(p, barStart, barStart + 0.45));
            const curPct = pct * barT;
            const col = row.color || '#94a3b8';
            const delta = row.delta ?? 0;
            const isUp = delta > 0.05;
            const isDown = delta < -0.05;

            return (
              <div
                key={`${row.label}-${idx}`}
                className="rounded-xl border border-white/10 bg-[#0d1424]/88 px-3.5 py-2.5"
                style={{ boxShadow: `inset 0 1px 0 ${col}44` }}
              >
                <div className="flex items-center justify-between gap-3 mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: col }}
                    />
                    <span className="font-[var(--font-display)] text-sm md:text-base font-bold text-white whitespace-nowrap">
                      {row.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {row.delta !== undefined && (
                      <span
                        className={`inline-flex items-center gap-0.5 font-mono text-[11px] font-bold tabular-nums whitespace-nowrap ${
                          isUp
                            ? 'text-emerald-300'
                            : isDown
                              ? 'text-rose-300'
                              : 'text-slate-400'
                        }`}
                      >
                        {isUp ? (
                          <ArrowUp className="w-3 h-3" />
                        ) : isDown ? (
                          <ArrowDown className="w-3 h-3" />
                        ) : (
                          <Minus className="w-3 h-3" />
                        )}
                        {delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)}
                      </span>
                    )}
                    <span className="font-mono text-lg md:text-xl font-black text-white tabular-nums min-w-[3.2ch] text-right">
                      {row.score.toFixed(1)}
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${curPct.toFixed(2)}%`, backgroundColor: col }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
