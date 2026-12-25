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
  const enterT = easeOutCubic(Math.max(remap(p, 0, 0.14), clamp01(shotElapsedSec / 0.3)));
  const exitT = 1 - remap(p, 0.9, 1.0);
  const opacity = Math.min(enterT, exitT);

  const items = compare.items.slice(0, 3);
  const gridCols = items.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3';

  return (
    <div
      role="region"
      aria-label={`Comparison: ${compare.title}`}
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center px-4 sm:px-6 pb-20 sm:pb-24"
      style={{
        opacity,
        backgroundColor: `rgba(5, 8, 15, ${(0.5 * opacity).toFixed(3)})`,
      }}
    >
      <div
        className="w-full max-w-[1060px] rounded-2xl border border-white/12 bg-[#090e18]/92 backdrop-blur-[12px] p-5 sm:p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_64px_rgba(0,0,0,0.72)]"
        style={{
          transform: `translate3d(0, ${lerp(12, 0, enterT).toFixed(1)}px, 0) scale(${lerp(0.94, 1, enterT).toFixed(4)})`,
        }}
      >
        {/* Editorial Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <h2 className="font-[var(--font-display)] text-lg sm:text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
            {compare.title}
          </h2>
          <span className="rounded-[4px] border border-[#facc15]/35 bg-[#facc15]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#facc15]">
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
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#0d1424]/92 p-4"
                style={{
                  opacity: colT,
                  transform: `translate3d(0, ${lerp(14, 0, colT).toFixed(1)}px, 0)`,
                  borderTopWidth: '2px',
                  borderTopColor: color,
                  boxShadow: `inset 0 1px 0 ${color}66, 0 14px 36px rgba(0, 0, 0, 0.55)`,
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
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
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
                  <div className="mt-3.5 border-t border-white/10 pt-2.5">
                    <span
                      className="inline-block rounded-[4px] border px-2 py-0.5 font-mono text-[11px] font-bold [font-variant-numeric:tabular-nums]"
                      style={{
                        borderColor: `${color}55`,
                        backgroundColor: `${color}1a`,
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
