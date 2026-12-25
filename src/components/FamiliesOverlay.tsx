import { useEffect, useMemo, useState } from 'react';
import { Users, X } from 'lucide-react';
import { ModelLane } from '../types/episode';
import { useRegion } from '../regions/RegionContext';
import { SilhouetteCutscene, SilhouetteOutcome } from './SilhouetteCutscene';

interface FamiliesOverlayProps {
  models: ModelLane[];
  eras: string[];
  eraIndex: number;
  initialFamilyId?: string | null;
  progress?: number;
  onClose: () => void;
}

function resolveFamilyOutcome(familyId: string, modelId: string, beatText: string): SilhouetteOutcome {
  const lower = beatText.toLowerCase();
  if (lower.includes('loses') || lower.includes('displaced') || lower.includes('dies') || lower.includes('fled') || lower.includes('ruined')) {
    return 'loss';
  }
  if (lower.includes('sector v') || lower.includes('tech') || lower.includes('engineer') || lower.includes('office') || lower.includes('school') || lower.includes('college')) {
    return 'office';
  }
  if (lower.includes('mill') || lower.includes('factory') || lower.includes('plant') || lower.includes('steel') || lower.includes('shut')) {
    return 'factory_gate';
  }
  if (familyId === 'kolkata_student') return modelId === 'grok' ? 'factory_gate' : 'office';
  if (familyId === 'petrapole_border') return 'field';
  return 'field';
}

function resolveFamilyKey(raw: string | null | undefined, availableIds: string[]): string {
  if (!raw) return availableIds[0] ?? '';
  const norm = raw.trim().toLowerCase();
  if (availableIds.includes(norm)) return norm;
  if (norm === 'hooghly_farmer' && availableIds.includes('hooghly_farming')) {
    return 'hooghly_farming';
  }
  if (norm === 'hooghly_farming' && availableIds.includes('hooghly_farmer')) {
    return 'hooghly_farmer';
  }
  return availableIds[0] ?? '';
}

export function FamiliesOverlay({
  models,
  eras,
  eraIndex,
  initialFamilyId,
  progress,
  onClose,
}: FamiliesOverlayProps) {
  const { region } = useRegion();
  const families = region.families ?? [];
  const availableIds = useMemo(() => families.map((f) => f.id), [families]);
  const [selectedId, setSelectedId] = useState<string>(() =>
    resolveFamilyKey(initialFamilyId, availableIds),
  );

  // Sync automatically when story JSON drives a specific familyId or region changes
  useEffect(() => {
    setSelectedId(resolveFamilyKey(initialFamilyId, availableIds));
  }, [initialFamilyId, availableIds]);

  const activeFamily =
    families.find((f) => f.id === selectedId) ?? families[0] ?? null;
  const activeEraLabel = eras[eraIndex] ?? '';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Single-Family Documentary Stage"
    >
      <div className="modal-enter w-full max-w-[1220px] flex flex-col rounded-2xl border border-slate-700/90 bg-[#0b101d]/97 text-slate-100 shadow-2xl overflow-hidden">
        {/* Compact Header + Pill Tabs (zero scroll needed at 16:9) */}
        <div className="px-6 py-4 border-b border-slate-800/90 bg-[#0e1424] flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-amber-300 mb-0.5">
                <Users className="w-4 h-4 shrink-0" />
                <span>
                  {region.displayName} · Human Lens · Active Era: {activeEraLabel}
                </span>
              </div>
              <h2 className="font-[var(--font-display)] text-xl md:text-2xl font-extrabold tracking-tight text-white">
                {activeFamily?.name ?? 'Recurring Family Timelines'}
              </h2>
              {activeFamily && (
                <p className="text-xs font-mono text-slate-400 mt-0.5">
                  {activeFamily.location} · {activeFamily.focus}
                </p>
              )}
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

          {/* Clean top pill tabs to switch manually or drive via story JSON */}
          {families.length > 0 && (
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Select family">
              {families.map((fam, idx) => {
                const isSelected = activeFamily?.id === fam.id;
                return (
                  <button
                    key={fam.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedId(fam.id)}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-mono font-semibold transition-all border ${
                      isSelected
                        ? 'bg-amber-400/18 border-amber-300/75 text-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.2)]'
                        : 'bg-slate-900/75 border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-500'
                    }`}
                  >
                    <span className="text-[10px] opacity-70">{idx + 1}.</span>
                    <span>{fam.name}</span>
                  </button>
                );
              })}
              <span className="ml-auto hidden sm:inline-block text-[10px] font-mono uppercase tracking-[0.16em] text-stone-400">
                Real History column = Est. Benchmark
              </span>
            </div>
          )}
        </div>

        {/* Full-Width Single-Family 4-Column Animated Stage */}
        <div className="px-6 py-5">
          {!activeFamily ? (
            <p className="text-sm text-slate-400">
              No family timelines configured for this region yet.
            </p>
          ) : (
            <div
              key={`${activeFamily.id}-${eraIndex}`}
              className={`grid grid-cols-1 gap-4 ${
                models.length >= 4 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'
              }`}
            >
              {models.map((m, colIdx) => {
                const isReal = m.id === 'real';
                const tl = activeFamily.timelines[m.id];
                const activeBeat =
                  tl?.byEra[eraIndex] ?? tl?.byEra[tl.byEra.length - 1] ?? '—';
                const accentColor = isReal ? '#a8a29e' : m.color;

                return (
                  <article
                    key={m.id}
                    style={{ animationDelay: `${colIdx * 120}ms` }}
                    className={`family-col-enter rounded-xl border p-4 flex flex-col gap-3 shadow-lg ${
                      isReal
                        ? 'bg-[#181511] border-stone-500/85 border-dashed'
                        : 'bg-[#101727] border-slate-700/85'
                    }`}
                  >
                      {/* Column Header */}
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800/80">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-sm shrink-0"
                            style={{ backgroundColor: m.color }}
                          />
                          <span className="font-[var(--font-display)] text-sm font-bold text-white truncate">
                            {isReal ? 'REAL HISTORY' : m.name}
                          </span>
                        </div>
                        {isReal ? (
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-stone-800 text-stone-200 border border-stone-500/80 shrink-0">
                            EST.
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] font-semibold text-slate-400 shrink-0">
                            #{colIdx + 1}
                          </span>
                        )}
                      </div>

                      {/* Editorial 2D Silhouette Header (same 3 recurring figures across all 4 worlds) */}
                      <SilhouetteCutscene
                        sceneType="family_fate"
                        outcome={resolveFamilyOutcome(activeFamily.id, m.id, activeBeat)}
                        era={activeEraLabel}
                        accentColor={accentColor}
                        progress={progress}
                        isArchival={isReal}
                        compact
                      />

                      {/* Vertical Animated Progression Line: 1947 -> Active Era -> 2026 Outcome */}
                      <div className="relative pl-5 flex flex-col justify-between gap-2.5 flex-1">
                      {/* Animated vertical connector track */}
                      <div
                        aria-hidden="true"
                        className="family-progress-line absolute left-[6px] top-2 bottom-2 w-[2px] rounded-full"
                        style={{
                          background: `linear-gradient(180deg, ${accentColor}55 0%, ${accentColor} 50%, ${accentColor}88 100%)`,
                        }}
                      />

                      {/* 1947 Baseline */}
                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className="absolute -left-[19px] top-1.5 w-2.5 h-2.5 rounded-full border-2 bg-[#0b101d]"
                          style={{ borderColor: accentColor }}
                        />
                        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400 mb-1">
                          {region.startingBaseline.label}
                        </div>
                        <p className="text-[13px] md:text-sm leading-snug text-slate-200">
                          {tl?.start1947 ?? '—'}
                        </p>
                      </div>

                      {/* Active Era Highlight Box */}
                      <div
                        className="relative rounded-lg border px-3 py-2.5"
                        style={{
                          backgroundColor: isReal ? 'rgba(41, 37, 36, 0.78)' : `${accentColor}14`,
                          borderColor: `${accentColor}cc`,
                          boxShadow: `0 0 18px ${accentColor}26`,
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="absolute -left-[25px] top-3.5 w-3 h-3 rounded-full"
                          style={{
                            backgroundColor: accentColor,
                            boxShadow: `0 0 10px ${accentColor}`,
                          }}
                        />
                        <div
                          className="font-mono text-[10px] uppercase tracking-[0.16em] font-bold mb-1"
                          style={{ color: isReal ? '#e7e5e4' : accentColor }}
                        >
                          Active · {activeEraLabel}
                        </div>
                        <p className="text-[13px] md:text-sm leading-snug font-semibold text-white">
                          {activeBeat}
                        </p>
                      </div>

                      {/* 2026 Outcome */}
                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className="absolute -left-[19px] top-1.5 w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: `${accentColor}cc` }}
                        />
                        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400 mb-1">
                          2026 Outcome
                        </div>
                        <p className="text-[13px] md:text-sm leading-snug text-slate-200">
                          {tl?.end2026 ?? '—'}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
