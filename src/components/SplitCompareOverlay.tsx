import { SplitCompareSpec } from '../types/episode';
import { clamp01, easeOutCubic, lerp, remap } from '../utils/clockEasing';
import { ResourceShutoffStrip, UtilityIconKind } from './NeonMicroGraphics';

interface SplitCompareOverlayProps {
  compare: SplitCompareSpec;
  eraLabel?: string;
  scoreOverrides?: Record<string, number> | null;
  utilityKinds?: UtilityIconKind[];
  shotProgress: number;
  shotElapsedSec: number;
}

function defaultFactionColor(faction: string, idx: number): string {
  const k = faction.toLowerCase();
  if (k.includes('chatgpt') || k.includes('technoc')) return '#3b82f6';
  if (k.includes('claude') || k.includes('social')) return '#f59e0b';
  if (k.includes('grok') || k.includes('capital')) return '#ef4444';
  return ['#3b82f6', '#f59e0b', '#ef4444', '#94a3b8'][idx % 4];
}

function resolveColumnMetric(
  faction: string,
  deltaLabel?: string,
  scoreOverrides?: Record<string, number> | null,
): number | null {
  if (scoreOverrides) {
    const k = faction.toLowerCase();
    for (const [id, val] of Object.entries(scoreOverrides)) {
      if (k.includes(id.toLowerCase()) && typeof val === 'number' && Number.isFinite(val)) {
        return Math.max(4, Math.min(100, val));
      }
    }
  }
  if (deltaLabel) {
    const numMatch = deltaLabel.match(/(\d+(?:\.\d+)?)/);
    if (numMatch) {
      const parsed = Number.parseFloat(numMatch[1]);
      if (Number.isFinite(parsed) && parsed > 0 && parsed <= 100) return parsed;
    }
  }
  return null;
}

export function SplitCompareOverlay({
  compare,
  eraLabel,
  scoreOverrides = null,
  utilityKinds = [],
  shotProgress,
  shotElapsedSec,
}: SplitCompareOverlayProps) {
  const p = clamp01(shotProgress);
  const enterT = easeOutCubic(Math.max(remap(p, 0, 0.14), clamp01(shotElapsedSec / 0.3)));
  const exitT = 1 - remap(p, 0.92, 1.0);
  const cardOpacity = Math.min(enterT, exitT);

  const items = compare.items.slice(0, 3);
  const gridCols = items.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3';

  return (
    <div
      role="region"
      aria-label={`Comparison: ${compare.title}`}
      className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center gap-5 px-4 sm:px-6 bg-[#05080f]"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 70% 58% at 50% 44%, rgba(15, 23, 42, 0.85) 0%, #05080f 80%), linear-gradient(rgba(148, 163, 184, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.04) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 44px 44px, 44px 44px',
      }}
    >
      {/* Top shot hairline */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-white/10">
        <div
          className="h-full w-full origin-left bg-gradient-to-r from-[#facc15] via-sky-400 to-rose-500"
          style={{ transform: `scaleX(${p.toFixed(4)})` }}
        />
      </div>

      <div
        className="w-full max-w-[1060px] rounded-2xl border border-white/14 bg-[#090e18] p-5 sm:p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_28px_72px_rgba(0,0,0,0.86)]"
        style={{
          opacity: cardOpacity,
          transform: `translate3d(0, ${lerp(12, 0, enterT).toFixed(1)}px, 0) scale(${lerp(0.95, 1, enterT).toFixed(4)})`,
        }}
      >
        {/* Editorial Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <h2 className="font-[var(--font-display)] text-lg sm:text-2xl font-bold tracking-tight text-white [text-wrap:balance]">
            {compare.title}
          </h2>
          <span className="rounded-[4px] border border-[#facc15]/45 bg-[#facc15]/14 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#facc15]">
            {compare.badge ?? eraLabel ?? 'IDEOLOGY CLASH'}
          </span>
        </div>

        {/* Side-by-Side Comparison Cards */}
        <div className={`grid grid-cols-1 ${gridCols} gap-3.5 sm:gap-4`}>
          {items.map((item, idx) => {
            const color = item.color ?? defaultFactionColor(item.faction, idx);
            const colStart = 0.06 + idx * 0.1;
            const colT = easeOutCubic(remap(p, colStart, colStart + 0.24));
            const metricVal = resolveColumnMetric(item.faction, item.deltaLabel, scoreOverrides);
            const barT = easeOutCubic(remap(p, colStart + 0.08, colStart + 0.45));

            return (
              <div
                key={`${item.faction}-${idx}`}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#0d1424] p-4"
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

                {(item.deltaLabel || metricVal !== null) && (
                  <div className="mt-3.5 border-t border-white/10 pt-2.5 space-y-2">
                    {metricVal !== null && (
                      <div className="h-2 w-full rounded-full bg-slate-900 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${(metricVal * barT).toFixed(2)}%`,
                            backgroundColor: color,
                          }}
                        />
                      </div>
                    )}
                    {item.deltaLabel && (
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
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {utilityKinds.length > 0 && (
        <ResourceShutoffStrip utilityKinds={utilityKinds} shotElapsedSec={shotElapsedSec} inline />
      )}
    </div>
  );
}
