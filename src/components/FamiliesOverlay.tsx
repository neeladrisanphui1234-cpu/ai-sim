import { useEffect, useMemo, useState } from 'react';
import { Info, Users, X } from 'lucide-react';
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

type StagePhase = 'start' | 'active' | 'end';
type TrendKind = 'up' | 'steady' | 'loss';

function resolveFamilyOutcome(
  familyId: string,
  modelId: string,
  beatText: string,
  phase: StagePhase,
): SilhouetteOutcome {
  const lower = beatText.toLowerCase();
  const fId = familyId.toLowerCase();

  // Farmer (Punjab / Hooghly)
  if (fId.includes('farmer') || fId.includes('farming')) {
    if (
      lower.includes('drought') ||
      lower.includes('monsoon failure') ||
      lower.includes('water tables fall') ||
      lower.includes('depletion') ||
      lower.includes('rationing strain') ||
      lower.includes('amphan') ||
      lower.includes('cyclone')
    ) {
      return 'drought';
    }
    if (
      lower.includes('loses') ||
      lower.includes('lost ancestral') ||
      lower.includes('sell land') ||
      lower.includes('eviction') ||
      lower.includes('displaced')
    ) {
      return 'loss';
    }
    if (
      lower.includes('prosper') ||
      lower.includes('silo') ||
      lower.includes('cold-chain') ||
      lower.includes('solar') ||
      lower.includes('agritech') ||
      lower.includes('agri-tech') ||
      lower.includes('horticulture') ||
      lower.includes('bumper') ||
      lower.includes('breadbasket') ||
      lower.includes('cooperative') ||
      lower.includes('combine') ||
      lower.includes('export')
    ) {
      return 'prosper';
    }
    return 'grow';
  }

  // Mill Worker (Mumbai)
  if (fId.includes('mill')) {
    if (
      lower.includes('strike') ||
      lower.includes('closures') ||
      lower.includes('undercut') ||
      lower.includes('stalls') ||
      lower.includes('standoff') ||
      lower.includes('vanished')
    ) {
      return 'unrest';
    }
    if (
      lower.includes('metro') ||
      lower.includes('glass tower') ||
      lower.includes('fintech') ||
      lower.includes('apartments') ||
      lower.includes('freehold') ||
      lower.includes('retail') ||
      lower.includes('bpo') ||
      lower.includes('service')
    ) {
      return 'modern';
    }
    if (
      lower.includes('port') ||
      lower.includes('crane') ||
      lower.includes('customs') ||
      lower.includes('freight') ||
      lower.includes('dock') ||
      lower.includes('warehous') ||
      lower.includes('sez')
    ) {
      return 'trade';
    }
    return 'factory_gate';
  }

  // Engineer / Student (Kanpur-Bengaluru / Kolkata)
  if (fId.includes('engineer') || fId.includes('student')) {
    if (
      phase === 'start' ||
      lower.includes('kerosene') ||
      lower.includes('scholarship') ||
      lower.includes('iit') ||
      lower.includes('college') ||
      lower.includes('school') ||
      lower.includes('student')
    ) {
      return 'study';
    }
    if (
      lower.includes('emigrate') ||
      lower.includes('overseas') ||
      lower.includes('abroad') ||
      lower.includes('leaves') ||
      lower.includes('loses') ||
      lower.includes('fled')
    ) {
      return 'migration';
    }
    if (
      lower.includes('return') ||
      lower.includes('remote') ||
      lower.includes('hybrid') ||
      lower.includes('telemedicine') ||
      lower.includes('village micro-grids')
    ) {
      return 'return';
    }
    if (
      lower.includes('bengaluru') ||
      lower.includes('sector v') ||
      lower.includes('software') ||
      lower.includes('chip') ||
      lower.includes('cloud') ||
      lower.includes('ai ') ||
      lower.includes('upi') ||
      lower.includes('fiber') ||
      lower.includes('electronic') ||
      lower.includes('telecom') ||
      lower.includes('tech') ||
      lower.includes('r&d')
    ) {
      return 'it_boom';
    }
    return modelId === 'grok' ? 'it_boom' : 'study';
  }

  // Petrapole Border & fallback
  if (
    lower.includes('cut off') ||
    lower.includes('displaced') ||
    lower.includes('overwhelmed') ||
    lower.includes('severed') ||
    lower.includes('shutters')
  ) {
    return 'loss';
  }
  if (
    lower.includes('tension') ||
    lower.includes('watchtower') ||
    lower.includes('surveillance') ||
    lower.includes('militarized') ||
    lower.includes('cordon')
  ) {
    return 'unrest';
  }
  if (
    lower.includes('freight') ||
    lower.includes('truck') ||
    lower.includes('customs') ||
    lower.includes('land port') ||
    lower.includes('land-port') ||
    lower.includes('exporter') ||
    lower.includes('trade') ||
    lower.includes('commerce') ||
    lower.includes('cold-chain')
  ) {
    return 'trade';
  }
  return 'field';
}

function resolveFamilyTrend(beatText: string, outcome: SilhouetteOutcome): TrendKind {
  const lower = beatText.toLowerCase();
  if (
    outcome === 'loss' ||
    outcome === 'drought' ||
    outcome === 'migration' ||
    lower.includes('closures') ||
    lower.includes('squeeze') ||
    lower.includes('shutters') ||
    lower.includes('crisis') ||
    lower.includes('strained') ||
    lower.includes('strain') ||
    lower.includes('loses') ||
    lower.includes('slow capital')
  ) {
    return 'loss';
  }
  if (
    outcome === 'prosper' ||
    outcome === 'modern' ||
    outcome === 'it_boom' ||
    outcome === 'trade' ||
    outcome === 'return' ||
    lower.includes('bloom') ||
    lower.includes('boom') ||
    lower.includes('surplus') ||
    lower.includes('triple') ||
    lower.includes('thriving') ||
    lower.includes('scales') ||
    lower.includes('elevates') ||
    lower.includes('prosper') ||
    lower.includes('double') ||
    lower.includes('high-yield')
  ) {
    return 'up';
  }
  return 'steady';
}

function toPunchyHeadline(rawText: string, maxWords = 7): string {
  let clean = rawText
    .replace(/^Est\.\s*benchmark:\s*/i, '')
    .replace(/^Est\.:\s*/i, '')
    .replace(/\([^)]*\)/g, '')
    .trim();

  // Keep primary clause before semicolon or contrast conjunctions
  clean = clean.split(/[;—]/)[0].trim();
  clean = clean.split(/,\s*(?:though|alongside|while|and)\s+/i)[0].trim();
  clean = clean.replace(/[.,:]+$/, '').trim();

  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) {
    return clean;
  }

  const sliced = words.slice(0, maxWords);
  const trailingStop = new Set(['the', 'a', 'an', 'in', 'on', 'of', 'with', 'and', 'to', 'for', 'as', 'into', 'by', 'from']);
  while (sliced.length > 4 && trailingStop.has(sliced[sliced.length - 1].toLowerCase())) {
    sliced.pop();
  }
  return sliced.join(' ');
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
  const [stagePhase, setStagePhase] = useState<StagePhase>('active');
  const [openDetailsId, setOpenDetailsId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedId(resolveFamilyKey(initialFamilyId, availableIds));
  }, [initialFamilyId, availableIds]);

  const activeFamily = families.find((f) => f.id === selectedId) ?? families[0] ?? null;
  const activeEraLabel = eras[eraIndex] ?? '';
  const startLabel = region.startingBaseline.label || 'START';
  const endLabel = region.geo.sceneLabels.finalYearFallback || 'FINAL';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-4 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Single-Family Documentary Stage"
    >
      <div className="modal-enter w-full max-w-[1220px] flex flex-col rounded-2xl border border-slate-700/90 bg-[#0b101d]/97 text-slate-100 shadow-2xl overflow-hidden">
        {/* Compact Header + Family & Era Stage Selectors */}
        <div className="px-5 py-3.5 border-b border-slate-800/90 bg-[#0e1424] flex flex-col gap-2.5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10.5px] font-mono uppercase tracking-[0.2em] text-amber-300 mb-0.5">
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {region.displayName} · Human Lens · {activeEraLabel}
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <h2 className="font-[var(--font-display)] text-xl font-extrabold tracking-tight text-white">
                  {activeFamily?.name ?? 'Recurring Family Timelines'}
                </h2>
                {activeFamily && (
                  <span className="text-[11px] font-mono text-slate-400">
                    {activeFamily.location}
                  </span>
                )}
              </div>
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

          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Family selector tabs */}
            {families.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Select family">
                {families.map((fam, idx) => {
                  const isSelected = activeFamily?.id === fam.id;
                  return (
                    <button
                      key={fam.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => {
                        setSelectedId(fam.id);
                        setOpenDetailsId(null);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-mono font-semibold transition-all border ${
                        isSelected
                          ? 'bg-amber-400/18 border-amber-300/75 text-amber-200 shadow-[0_0_14px_rgba(251,191,36,0.18)]'
                          : 'bg-slate-900/75 border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-500'
                      }`}
                    >
                      <span className="text-[10px] opacity-70">{idx + 1}.</span>
                      <span>{fam.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Quick phase preview pill toggle (defaults to Active Era) */}
            <div className="inline-flex items-center rounded-full bg-slate-900/90 border border-slate-700/80 p-0.5 text-[10px] font-mono">
              {([
                { id: 'start', label: startLabel },
                { id: 'active', label: `ACTIVE (${activeEraLabel || 'ERA'})` },
                { id: 'end', label: endLabel },
              ] as const).map((item) => {
                const isOn = stagePhase === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStagePhase(item.id)}
                    className={`rounded-full px-2.5 py-0.5 transition-colors ${
                      isOn
                        ? 'bg-amber-400/20 text-amber-200 font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 65% Animated SVG Stage / 35% Punchy Headline 4-Column Grid */}
        <div className="px-5 py-4">
          {!activeFamily ? (
            <p className="text-sm text-slate-400">
              No family timelines configured for this region yet.
            </p>
          ) : (
            <div
              key={`${activeFamily.id}-${eraIndex}-${stagePhase}`}
              className={`grid grid-cols-1 gap-3.5 ${
                models.length >= 4 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'
              }`}
            >
              {models.map((m, colIdx) => {
                const isReal = m.id === 'real';
                const tl = activeFamily.timelines[m.id];
                const activeBeat =
                  tl?.byEra[eraIndex] ?? tl?.byEra[tl.byEra.length - 1] ?? '—';
                const phaseText =
                  stagePhase === 'start'
                    ? (tl?.start1947 ?? '—')
                    : stagePhase === 'end'
                      ? (tl?.end2026 ?? '—')
                      : activeBeat;

                const accentColor = isReal ? '#a8a29e' : m.color;
                const outcome = resolveFamilyOutcome(activeFamily.id, m.id, phaseText, stagePhase);
                const trend = resolveFamilyTrend(phaseText, outcome);
                const headline = toPunchyHeadline(phaseText, 7);
                const isDetailsOpen = openDetailsId === m.id;

                const trendBadge =
                  trend === 'up'
                    ? { text: '▲ UP', cls: 'bg-emerald-500/18 text-emerald-300 border-emerald-400/45' }
                    : trend === 'loss'
                      ? { text: '▼ LOSS', cls: 'bg-rose-500/18 text-rose-300 border-rose-400/45' }
                      : { text: '● STEADY', cls: 'bg-sky-500/15 text-sky-200 border-sky-400/40' };

                const phasePillLabel =
                  stagePhase === 'start'
                    ? startLabel
                    : stagePhase === 'end'
                      ? endLabel
                      : activeEraLabel || 'ACTIVE';

                return (
                  <article
                    key={m.id}
                    style={{ animationDelay: `${colIdx * 90}ms` }}
                    className={`family-col-enter relative rounded-xl border p-3 flex flex-col gap-2.5 shadow-lg ${
                      isReal
                        ? 'bg-[#181511] border-stone-500/85 border-dashed'
                        : 'bg-[#101727] border-slate-700/85'
                    }`}
                  >
                    {/* Card Header: Faction + Trend Chip */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: m.color }}
                        />
                        <span className="font-[var(--font-display)] text-sm font-bold text-white whitespace-nowrap">
                          {isReal ? 'REAL HISTORY' : m.name}
                        </span>
                      </div>
                      <span
                        className={`font-mono text-[9.5px] font-extrabold tracking-wider px-2 py-0.5 rounded-full border shrink-0 ${trendBadge.cls}`}
                      >
                        {trendBadge.text}
                      </span>
                    </div>

                    {/* 65% BIG Animated 2D Vector Stage */}
                    <SilhouetteCutscene
                      sceneType="family_fate"
                      familyId={activeFamily.id}
                      outcome={outcome}
                      era={phasePillLabel}
                      accentColor={accentColor}
                      progress={progress}
                      isArchival={isReal}
                      stageHeightClass="h-44"
                    />

                    {/* 35% Punchy Headline & Minimal Metadata */}
                    <div className="flex flex-col justify-between gap-2 pt-0.5 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-wider border"
                          style={{
                            borderColor: `${accentColor}66`,
                            backgroundColor: isReal ? 'rgba(68,64,60,0.45)' : `${accentColor}16`,
                            color: isReal ? '#e7e5e4' : accentColor,
                          }}
                        >
                          {isReal ? `EST. · ${phasePillLabel}` : phasePillLabel}
                        </span>

                        <button
                          type="button"
                          onClick={() => setOpenDetailsId(isDetailsOpen ? null : m.id)}
                          aria-expanded={isDetailsOpen}
                          className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400 hover:text-white transition-colors"
                          title="View full 3-era life arc"
                        >
                          <Info className="w-3 h-3" />
                          <span>{isDetailsOpen ? 'Hide' : 'Details'}</span>
                        </button>
                      </div>

                      <h3 className="font-[var(--font-display)] text-[15px] leading-snug font-bold text-white line-clamp-2 min-h-[2.65rem]">
                        {headline}
                      </h3>
                    </div>

                    {/* Collapsed Details Drawer (only visible on click so video frame stays ultra-clean) */}
                    {isDetailsOpen && (
                      <div
                        className="absolute inset-x-2.5 bottom-2.5 z-20 rounded-lg border border-slate-600/90 bg-[#090e1a]/96 p-3 shadow-2xl text-xs space-y-2 modal-enter"
                        onClick={() => setOpenDetailsId(null)}
                      >
                        <div className="flex items-center justify-between border-b border-slate-800 pb-1">
                          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                            {isReal ? 'REAL HISTORY (EST.)' : m.name} · Full Arc
                          </span>
                          <span className="font-mono text-[9.5px] text-slate-400">Close ×</span>
                        </div>
                        <div>
                          <div className="font-mono text-[9px] uppercase text-slate-400">{startLabel}</div>
                          <p className="text-[11.5px] leading-snug text-slate-200">{tl?.start1947 ?? '—'}</p>
                        </div>
                        <div>
                          <div className="font-mono text-[9px] uppercase text-amber-300">Active · {activeEraLabel}</div>
                          <p className="text-[11.5px] leading-snug font-semibold text-white">{activeBeat}</p>
                        </div>
                        <div>
                          <div className="font-mono text-[9px] uppercase text-slate-400">{endLabel} Outcome</div>
                          <p className="text-[11.5px] leading-snug text-slate-200">{tl?.end2026 ?? '—'}</p>
                        </div>
                      </div>
                    )}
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
