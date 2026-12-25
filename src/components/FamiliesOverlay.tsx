import { Users, X } from 'lucide-react';
import { ModelLane } from '../types/episode';
import { useRegion } from '../regions/RegionContext';

interface FamiliesOverlayProps {
  models: ModelLane[];
  eras: string[];
  eraIndex: number;
  onClose: () => void;
}

export function FamiliesOverlay({
  models,
  eras,
  eraIndex,
  onClose,
}: FamiliesOverlayProps) {
  const { region } = useRegion();
  const families = region.families ?? [];
  const activeEraLabel = eras[eraIndex] ?? '';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090f]/86 p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Recurring Human Families Across All 4 Timelines"
    >
      <div className="modal-enter w-full max-w-6xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-700/90 bg-[#0b101d] text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-800/90 bg-[#0e1424]">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-amber-300 mb-1">
              <Users className="w-4 h-4" />
              <span>
                {region.displayName} · Human Lens · Active Era: {activeEraLabel}
              </span>
            </div>
            <h2 className="font-[var(--font-display)] text-xl md:text-2xl font-extrabold tracking-tight text-white">
              3 Recurring Families Across All 4 Timelines
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Illustrative portraits tracking 1947 → Active Era → 2026. The REAL HISTORY column is clearly marked as an illustrative benchmark (Est.).
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Families overlay"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Families Matrix */}
        <div className="doc-scroll overflow-y-auto px-6 py-5 space-y-6">
          {families.length === 0 ? (
            <p className="text-sm text-slate-400">
              No family timelines configured for this region yet.
            </p>
          ) : (
            families.map((fam) => (
              <section key={fam.id} className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-3 border-b border-slate-800 pb-1.5">
                  <div>
                    <h3 className="font-[var(--font-display)] text-base font-bold text-white">
                      {fam.name}
                    </h3>
                    <span className="text-[11px] font-mono text-slate-400">
                      {fam.location} · {fam.focus}
                    </span>
                  </div>
                </div>

                <div
                  className={`grid grid-cols-1 gap-3 ${
                    models.length >= 4 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'
                  }`}
                >
                  {models.map((m) => {
                    const isReal = m.id === 'real';
                    const tl = fam.timelines[m.id];
                    const activeBeat =
                      tl?.byEra[eraIndex] ?? tl?.byEra[tl.byEra.length - 1] ?? '—';
                    return (
                      <article
                        key={m.id}
                        className={`rounded-xl border p-3.5 flex flex-col gap-2.5 ${
                          isReal
                            ? 'bg-[#171512] border-stone-600/80 border-dashed'
                            : 'bg-[#111726] border-slate-800/90'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800/70">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: m.color }}
                            />
                            <span className="font-[var(--font-display)] text-xs font-bold text-white truncate">
                              {isReal ? 'Real History (Est.)' : m.name}
                            </span>
                          </div>
                          {isReal && (
                            <span className="font-mono text-[9px] font-semibold px-1.5 py-0.5 rounded bg-stone-800 text-stone-300 border border-stone-600/70 shrink-0">
                              EST.
                            </span>
                          )}
                        </div>

                        <div className="space-y-2 text-[11px] leading-relaxed">
                          <div>
                            <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                              {region.startingBaseline.label}
                            </div>
                            <p className="text-slate-300">{tl?.start1947 ?? '—'}</p>
                          </div>

                          <div className="rounded-md bg-slate-900/80 border border-slate-700/60 px-2.5 py-1.5">
                            <div
                              className="font-mono text-[9px] uppercase tracking-wider font-bold mb-0.5"
                              style={{ color: isReal ? '#d6d3d1' : m.color }}
                            >
                              Active · {activeEraLabel}
                            </div>
                            <p className="text-slate-100 font-medium">{activeBeat}</p>
                          </div>

                          <div>
                            <div className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                              2026 Outcome
                            </div>
                            <p className="text-slate-300">{tl?.end2026 ?? '—'}</p>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
