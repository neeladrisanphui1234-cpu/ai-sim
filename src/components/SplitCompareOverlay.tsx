import { SplitCompareSpec } from '../types/episode';
import { clamp01, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface SplitCompareOverlayProps {
  compare: SplitCompareSpec;
  eraLabel?: string;
  shotProgress: number;
  shotElapsedSec: number;
}

function defaultFactionColor(faction: string, idx: number): string {
  const k = faction.toLowerCase();
  if (k.includes('chatgpt') || k.includes('technoc')) return '#38bdf8';
  if (k.includes('claude') || k.includes('social')) return '#f59e0b';
  if (k.includes('grok') || k.includes('capital')) return '#ef4444';
  return ['#38bdf8', '#f59e0b', '#ef4444', '#94a3b8'][idx % 4];
}

export function SplitCompareOverlay({
  compare,
  eraLabel,
  shotProgress,
  shotElapsedSec,
}: SplitCompareOverlayProps) {
  const p = clamp01(shotProgress);
  const enterT = easeOutCubic(Math.max(remap(p, 0, 0.16), clamp01(shotElapsedSec / 0.38)));
  const exitT = 1 - remap(p, 0.9, 1.0);
  const opacity = Math.min(enterT, exitT);

  const items = compare.items.slice(0, 3);
  const gridCols = items.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3';

  return (
    <div
      role="region"
      aria-label={`Comparison: ${compare.title}`}
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-[#070b15]/84 px-4 sm:px-6 pb-20 sm:pb-24"
      style={{ opacity }}
    >
      <div
        className="w-full max-w-[1060px] rounded-2xl border border-slate-700/80 bg-[#0d1424]/96 p-5 sm:p-6 shadow-[0_28px_72px_rgba(0,0,0,0.78)]"
        style={{
          transform: `translate3d(0, ${lerp(14, 0, enterT).toFixed(1)}px, 0) scale(${lerp(0.97, 1, enterT).toFixed(4)})`,
        }}
      >
        {/* Editorial Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/60 pb-3">
          <h2 className="font-[var(--font-display)] text-lg sm:text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
            {compare.title}
          </h2>
          <span className="rounded border border-slate-600/70 bg-slate-800/80 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-300">
            {compare.badge ?? eraLabel ?? 'IDEOLOGY CLASH'}
          </span>
        </div>

        {/* 3-Column Side-by-Side Comparison Cards */}
        <div className={`grid grid-cols-1 ${gridCols} gap-3.5 sm:gap-4`}>
          {items.map((item, idx) => {
            const color = item.color ?? defaultFactionColor(item.faction, idx);
            const colStart = 0.06 + idx * 0.12;
            const colT = easeOutCubic(remap(p, colStart, colStart + 0.24));

            return (
              <div
                key={`${item.faction}-${idx}`}
                className="flex flex-col justify-between rounded-xl border border-slate-700/75 bg-[#121b2f]/95 p-4 shadow-lg"
                style={{
                  opacity: colT,
                  transform: `translate3d(0, ${lerp(18, 0, colT).toFixed(1)}px, 0)`,
                  borderTopWidth: '3px',
                  borderTopColor: color,
                }}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className="font-[var(--font-display)] text-base sm:text-lg font-extrabold tracking-tight"
                      style={{ color }}
                    >
                      {item.faction}
                    </span>
                    {item.archetype && (
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                        {item.archetype}
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 text-sm sm:text-[15px] font-bold leading-snug text-slate-100 [text-wrap:balance]">
                    {item.stance}
                  </div>

                  {item.shortQuote && (
                    <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-slate-300">
                      “{item.shortQuote}”
                    </p>
                  )}
                </div>

                {item.deltaLabel && (
                  <div className="mt-3.5 border-t border-slate-700/60 pt-2.5">
                    <span
                      className="inline-block rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold [font-variant-numeric:tabular-nums]"
                      style={{
                        borderColor: `${color}55`,
                        backgroundColor: `${color}18`,
                        color,
                      }}
                    >
                      {item.deltaLabel}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
