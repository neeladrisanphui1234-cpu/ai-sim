import { DeskIntroSpec, DeskIntroTabSpec, ModelLane } from '../types/episode';
import { clamp01, easeInOutCubic, easeOutBack, easeOutCubic, lerp, remap } from '../utils/clockEasing';

export interface DeskIntroStoryMeta {
  title?: string;
  regionId?: string;
  yearStart?: number;
  yearEnd?: number;
  baselineOverall?: number;
  baselineLabel?: string;
  baselineStability?: number;
  baselineRank?: number | string;
  factions?: ModelLane[];
}

interface DeskIntroOverlayProps {
  spec: DeskIntroSpec;
  storyMeta?: DeskIntroStoryMeta;
  shotProgress?: number;
  shotElapsedSec?: number;
}

function getNeutralRegionOutlinePath(): string {
  // Stylized crisp dossier silhouette outline centered inside a 140x160 SVG viewBox
  return 'M 64 10 L 78 16 L 80 28 L 72 34 L 84 44 L 98 48 L 118 42 L 128 50 L 120 62 L 108 60 L 102 72 L 90 78 L 88 94 L 78 112 L 68 134 L 62 148 L 56 132 L 46 106 L 38 86 L 24 78 L 18 64 L 30 52 L 36 38 L 48 26 L 54 14 Z';
}

export function DeskIntroOverlay({ spec, storyMeta, shotProgress }: DeskIntroOverlayProps) {
  const p = clamp01(shotProgress ?? 0.5);

  const regionLabel = (storyMeta?.regionId || 'SCENARIO')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toUpperCase();
  const titleText = (spec.slamTitle || storyMeta?.title || 'SIMULATION').trim();
  const startStr =
    storyMeta?.yearStart !== undefined
      ? String(storyMeta.yearStart)
      : storyMeta?.baselineLabel || '';
  const endStr = storyMeta?.yearEnd !== undefined ? String(storyMeta.yearEnd) : '';
  const dateSpan = startStr && endStr ? `${startStr}–${endStr}` : startStr || endStr || '';
  const durationYrs =
    storyMeta?.yearStart !== undefined && storyMeta?.yearEnd !== undefined
      ? Math.max(0, storyMeta.yearEnd - storyMeta.yearStart)
      : undefined;

  const baselineAvgStr =
    storyMeta?.baselineOverall !== undefined && Number.isFinite(storyMeta.baselineOverall)
      ? storyMeta.baselineOverall.toFixed(1)
      : '—';
  const baselineStabStr =
    storyMeta?.baselineStability !== undefined && Number.isFinite(storyMeta.baselineStability)
      ? String(Math.round(storyMeta.baselineStability))
      : '';
  const baselineRankStr =
    storyMeta?.baselineRank !== undefined && storyMeta.baselineRank !== ''
      ? `#${storyMeta.baselineRank}`
      : '';

  const highlights = [
    spec.highlights?.[0] ?? (startStr || regionLabel),
    spec.highlights?.[1] ?? (dateSpan || 'BASELINE'),
    spec.highlights?.[2] ?? (baselineAvgStr !== '—' ? `INDEX ${baselineAvgStr}` : 'DOSSIER'),
    spec.highlights?.[3] ?? (durationYrs ? `${durationYrs} YRS` : 'ARCHIVE'),
  ];

  // Build tabs strictly from spec.tabs or story.factions (zero hardcoded Ep.1 doctrines)
  const factionTabs: DeskIntroTabSpec[] = (storyMeta?.factions ?? [])
    .slice(0, 3)
    .map((m) => ({
      id: m.id,
      label: m.name,
      color: m.color,
      prompt: dateSpan ? `Run ${regionLabel} ${dateSpan}: ${m.doctrine || m.archetype}` : `${m.name}: ${m.doctrine || m.archetype}`,
      response: `POLICY ENGINE READY · ${m.doctrine || m.archetype || m.name}`,
    }));

  const tabs: DeskIntroTabSpec[] =
    spec.tabs && spec.tabs.length > 0
      ? spec.tabs.slice(0, 3)
      : factionTabs.length > 0
        ? factionTabs
        : [
            {
              id: 'alpha',
              label: 'MODEL A',
              color: '#3b82f6',
              prompt: dateSpan ? `Run ${regionLabel} ${dateSpan}` : `Run ${regionLabel}`,
              response: 'POLICY ENGINE READY',
            },
          ];

  const safeSlug = regionLabel.toLowerCase().replace(/\s+/g, '-');
  const browserUrl =
    spec.url || `sim://engine/${safeSlug}${dateSpan ? `-${dateSpan.replace(/[^\d-]+/g, '')}` : ''}`;

  // Master phase weights (100% deterministic from shotProgress 0..1)
  const papersOpacity =
    p < 0.22
      ? easeOutCubic(remap(p, 0.0, 0.06))
      : p < 0.72
        ? lerp(1, 0.2, easeInOutCubic(remap(p, 0.2, 0.29)))
        : p < 0.81
          ? lerp(0.2, 0.55, easeOutCubic(remap(p, 0.72, 0.76)))
          : lerp(0.55, 0, easeOutCubic(remap(p, 0.8, 0.84)));

  const browserOpacity =
    p < 0.2
      ? 0
      : p < 0.72
        ? easeOutCubic(remap(p, 0.2, 0.25))
        : lerp(1, 0, easeOutCubic(remap(p, 0.71, 0.75)));

  const collageOpacity =
    p >= 0.71 && p < 0.83
      ? Math.min(
          easeOutCubic(remap(p, 0.71, 0.74)),
          1 - easeInOutCubic(remap(p, 0.79, 0.83)),
        )
      : 0;

  const slamOpacity = p >= 0.8 ? easeOutCubic(remap(p, 0.8, 0.835)) : 0;

  // Brief crisp editorial flash cuts at major phase boundaries (0.22, 0.72, 0.81)
  const flash0 = p >= 0.21 && p <= 0.25 ? Math.sin(remap(p, 0.21, 0.25) * Math.PI) * 0.28 : 0;
  const flash1 = p >= 0.71 && p <= 0.75 ? Math.sin(remap(p, 0.71, 0.75) * Math.PI) * 0.42 : 0;
  const flash2 = p >= 0.8 && p <= 0.84 ? Math.sin(remap(p, 0.8, 0.84) * Math.PI) * 0.55 : 0;
  const flashAlpha = Math.min(0.6, flash0 + flash1 + flash2);

  const exitDarken = easeInOutCubic(remap(p, 0.945, 1.0));

  // Browser sub-beats across active tabs
  const tabCount = Math.max(1, tabs.length);
  const rawTabSlice = clamp01(remap(p, 0.22, 0.72));
  const activeTabIdx = Math.min(tabCount - 1, Math.floor(rawTabSlice * tabCount));
  const tabStart = 0.22 + (activeTabIdx / tabCount) * 0.5;
  const tabEnd = 0.22 + ((activeTabIdx + 1) / tabCount) * 0.5;
  const tabLocal = clamp01((p - tabStart) / Math.max(0.01, tabEnd - tabStart));
  const activeTab = tabs[activeTabIdx] ?? tabs[0];

  const tabCenterX = tabs.map((_, idx) => ((idx + 0.5) / tabCount) * 100);
  const prevCenterX = activeTabIdx === 0 ? 50 : tabCenterX[activeTabIdx - 1];
  const targetCenterX = tabCenterX[activeTabIdx];
  const prevCenterY = activeTabIdx === 0 ? 72 : 12;

  let cursorX = targetCenterX;
  let cursorY = 12;
  if (tabLocal < 0.18) {
    const u = easeInOutCubic(tabLocal / 0.18);
    cursorX = lerp(prevCenterX, targetCenterX, u);
    cursorY = lerp(prevCenterY, 12, u);
  } else if (tabLocal < 0.3) {
    cursorX = targetCenterX;
    cursorY = 12;
  } else {
    const u = easeInOutCubic(remap(tabLocal, 0.3, 0.55));
    cursorX = lerp(targetCenterX, 66, u);
    cursorY = lerp(12, 39, u);
  }

  const clickRippleT = remap(tabLocal, 0.18, 0.36);

  const typePct = clamp01(remap(tabLocal, 0.28, 0.56));
  const typedLen = Math.round(activeTab.prompt.length * typePct);
  const typedPrompt = activeTab.prompt.slice(0, typedLen);

  const streamPct = clamp01(remap(tabLocal, 0.54, 0.92));
  const streamedLen = Math.round(activeTab.response.length * streamPct);
  const streamedResponse = activeTab.response.slice(0, streamedLen);

  const caretOn = Math.floor(p * 40) % 2 === 0;

  const p1In = easeOutCubic(remap(p, 0.0, 0.055));
  const p2In = easeOutCubic(remap(p, 0.04, 0.1));
  const p3In = easeOutCubic(remap(p, 0.08, 0.145));
  const p4In = easeOutCubic(remap(p, 0.12, 0.19));

  const hl1 = easeOutCubic(remap(p, 0.04, 0.095));
  const hl2 = easeOutCubic(remap(p, 0.085, 0.14));
  const hl3 = easeOutCubic(remap(p, 0.125, 0.175));
  const hl4 = easeOutCubic(remap(p, 0.155, 0.21));

  const slamWords = titleText.toUpperCase().split(/\s+/).filter(Boolean);
  const line1 = slamWords.slice(0, Math.max(1, Math.ceil(slamWords.length / 2))).join(' ');
  const line2 = slamWords.slice(Math.max(1, Math.ceil(slamWords.length / 2))).join(' ');

  const s1 = easeOutBack(remap(p, 0.805, 0.85));
  const s2 = easeOutBack(remap(p, 0.845, 0.895));
  const s3 = easeOutBack(remap(p, 0.89, 0.935));

  const subtitleText =
    spec.slamSubtitle ||
    [regionLabel, dateSpan ? `${dateSpan} SIMULATION` : 'SIMULATION']
      .filter(Boolean)
      .join(' · ');

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden bg-[#05080f] select-none"
      role="region"
      aria-label="Simulation Desk Intro"
    >
      {/* Obsidian-navy vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 42%, rgba(245, 194, 102, 0.12) 0%, rgba(15, 23, 42, 0.35) 48%, rgba(5, 8, 15, 0.96) 86%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.4) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />

      {/* PHASE 1: Archival Dossier Sheets driven strictly by story metadata */}
      {papersOpacity > 0.01 && (
        <div
          className="absolute inset-0"
          style={{
            opacity: papersOpacity,
            transform: `scale(${lerp(1.03, 0.98, clamp01(p / 0.25)).toFixed(4)})`,
          }}
        >
          {/* Sheet 1: Region Dossier (Top-Left) */}
          <div
            className="absolute left-[5%] top-[9%] w-[min(360px,42vw)] rounded-sm border border-[#cbbd98] bg-[#f4ebd4] p-4 text-[#1c1917] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
            style={{
              opacity: p1In,
              transform: `translate3d(${lerp(-90, 0, p1In).toFixed(1)}px, ${lerp(-40, 0, p1In).toFixed(1)}px, 0) rotate(${lerp(-14, -5.5, p1In).toFixed(2)}deg)`,
            }}
          >
            <div className="flex items-center justify-between border-b border-[#b9aa86] pb-1.5 mb-2">
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#57534e]">
                {regionLabel} · DOSSIER I
              </span>
              {startStr && (
                <span className="border border-rose-700/75 px-1.5 py-0.5 font-mono text-[8.5px] font-black uppercase text-rose-800">
                  {startStr}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 140 160" className="w-24 h-28 shrink-0">
                <rect x="2" y="2" width="136" height="156" fill="#ebe0c3" stroke="#b9aa86" strokeWidth="1" />
                <path
                  d={getNeutralRegionOutlinePath()}
                  fill="#d9cba4"
                  stroke="#57534e"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <circle cx="58" cy="48" r="3" fill="#b91c1c" />
                <circle cx="38" cy="86" r="2.5" fill="#1d4ed8" />
                <circle cx="88" cy="78" r="2.5" fill="#b45309" />
              </svg>
              <div className="min-w-0">
                <div className="font-mono text-[9.5px] uppercase tracking-wider text-[#57534e]">
                  {regionLabel}
                </div>
                <div className="relative inline-block mt-1 px-1">
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0.5 h-[72%] bg-yellow-300/85 origin-left -rotate-1"
                    style={{ transform: `scaleX(${hl1.toFixed(4)})` }}
                  />
                  <span className="relative font-mono text-2xl md:text-3xl font-black tracking-tight text-[#1c1917]">
                    {highlights[0]}
                  </span>
                </div>
                {dateSpan && (
                  <p className="mt-1.5 text-[10px] leading-snug text-[#44403c] font-medium">
                    Simulation window: {dateSpan}
                    {durationYrs ? ` (${durationYrs} years)` : ''}.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Sheet 2: Horizon Span Card (Top-Right) */}
          <div
            className="absolute right-[5%] top-[10%] w-[min(350px,41vw)] rounded-sm border border-[#c4b795] bg-[#eee4ca] p-4 text-[#1c1917] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
            style={{
              opacity: p2In,
              transform: `translate3d(${lerp(90, 0, p2In).toFixed(1)}px, ${lerp(-35, 0, p2In).toFixed(1)}px, 0) rotate(${lerp(13, 4.8, p2In).toFixed(2)}deg)`,
            }}
          >
            <div className="border-y-2 border-[#292524] py-1 text-center font-serif text-[10px] font-black uppercase tracking-[0.22em] text-[#292524]">
              {regionLabel} DISPATCH
            </div>
            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <span className="font-mono text-[9px] uppercase text-[#57534e]">
                {dateSpan || 'TIMELINE'}
              </span>
              <span className="font-mono text-[9px] font-bold text-rose-800">
                {tabs.length} FACTIONS
              </span>
            </div>
            <div className="relative inline-block mt-1 px-1">
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0.5 h-[74%] bg-yellow-300/85 origin-left rotate-1"
                style={{ transform: `scaleX(${hl2.toFixed(4)})` }}
              />
              <span className="relative font-[var(--font-display)] text-2xl md:text-3xl font-black tracking-tight text-[#1c1917]">
                {highlights[1]}
              </span>
            </div>
            <p className="mt-1.5 text-[10px] leading-snug text-[#44403c]">
              Independent strategies evaluated against a shared starting baseline.
            </p>
          </div>

          {/* Sheet 3: Baseline Index Memo (Bottom-Left) */}
          <div
            className="absolute left-[7%] bottom-[11%] w-[min(340px,40vw)] rounded-sm border border-[#c7b995] bg-[#f2e8cf] p-3.5 text-[#1c1917] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
            style={{
              opacity: p3In,
              transform: `translate3d(${lerp(-80, 0, p3In).toFixed(1)}px, ${lerp(50, 0, p3In).toFixed(1)}px, 0) rotate(${lerp(6, -3.2, p3In).toFixed(2)}deg)`,
            }}
          >
            <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-wider text-[#57534e] mb-1.5">
              <span>BASELINE TELEMETRY</span>
              {baselineRankStr && <span className="font-bold text-rose-800">RANK {baselineRankStr}</span>}
            </div>
            <div className="relative inline-block px-1">
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0.5 h-[74%] bg-yellow-300/85 origin-left -rotate-1"
                style={{ transform: `scaleX(${hl3.toFixed(4)})` }}
              />
              <span className="relative font-[var(--font-display)] text-xl md:text-2xl font-black tracking-tight text-[#1c1917]">
                {highlights[2]}
              </span>
            </div>
            <p className="mt-1 text-[10px] leading-snug text-[#44403c]">
              Overall {baselineAvgStr}
              {baselineStabStr ? ` · Stability ${baselineStabStr}` : ''}.
            </p>
          </div>

          {/* Sheet 4: Run Ledger (Bottom-Right) */}
          <div
            className="absolute right-[7%] bottom-[10%] w-[min(365px,42vw)] rounded-sm border border-[#c4b795] bg-[#f5edd8] p-3.5 text-[#1c1917] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
            style={{
              opacity: p4In,
              transform: `translate3d(${lerp(85, 0, p4In).toFixed(1)}px, ${lerp(55, 0, p4In).toFixed(1)}px, 0) rotate(${lerp(-9, 3.6, p4In).toFixed(2)}deg)`,
            }}
          >
            <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-wider text-[#57534e] mb-1.5">
              <span>LEDGER · {regionLabel}</span>
              <span className="font-bold text-amber-800">{endStr || 'FINAL'}</span>
            </div>
            <div className="relative inline-block px-1">
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0.5 h-[74%] bg-yellow-300/85 origin-left rotate-1"
                style={{ transform: `scaleX(${hl4.toFixed(4)})` }}
              />
              <span className="relative font-mono text-xl md:text-2xl font-black tracking-tight text-[#1c1917]">
                {highlights[3]}
              </span>
            </div>
            <p className="mt-1 text-[10px] leading-snug text-[#44403c]">
              Tracking diverging policy paths through every era transition.
            </p>
          </div>
        </div>
      )}

      {/* PHASE 2: Live Dark-Mode Browser POV with Simulated Cursor */}
      {browserOpacity > 0.01 && (
        <div
          className="absolute inset-0 flex items-center justify-center p-6"
          style={{ opacity: browserOpacity }}
        >
          <div
            className="relative w-[min(860px,90vw)] rounded-2xl border border-white/14 bg-[#090e18]/96 shadow-[0_32px_90px_rgba(0,0,0,0.88)] overflow-hidden"
            style={{
              transform: `perspective(1200px) rotateX(${lerp(5, 1.5, easeOutCubic(remap(p, 0.2, 0.3))).toFixed(2)}deg) scale(${lerp(0.94, 1, easeOutCubic(remap(p, 0.2, 0.3))).toFixed(4)})`,
            }}
          >
            {/* Browser Tab Strip */}
            <div className="flex items-center bg-[#060a12] border-b border-slate-800/90 px-3 pt-2.5 gap-1.5">
              <div className="flex items-center gap-1.5 mr-3 pb-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
              </div>
              <div className="flex-1 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
                {tabs.map((tab, idx) => {
                  const isActive = idx === activeTabIdx;
                  return (
                    <div
                      key={tab.id}
                      className={`rounded-t-lg px-3 py-2 flex items-center gap-2 border-t-2 transition-none ${
                        isActive
                          ? 'bg-[#0b1120] text-white'
                          : 'bg-[#060a12] text-slate-500 border-t-transparent'
                      }`}
                      style={{
                        borderTopColor: isActive ? tab.color : 'transparent',
                      }}
                    >
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: tab.color, opacity: isActive ? 1 : 0.45 }}
                      />
                      <span className="font-mono text-[11px] font-bold truncate">
                        {tab.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* URL Bar */}
            <div className="flex items-center gap-2.5 px-4 py-2 bg-[#0a101d] border-b border-slate-800/80">
              <div className="flex-1 flex items-center gap-2 rounded-md bg-[#050810] border border-slate-800 px-3 py-1 font-mono text-[11px] text-slate-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span className="truncate">{browserUrl}</span>
                <span
                  className="ml-auto font-bold uppercase text-[9.5px] tracking-wider"
                  style={{ color: activeTab.color }}
                >
                  TAB {activeTabIdx + 1}/{tabs.length} · {activeTab.label.toUpperCase()}
                </span>
              </div>
            </div>

            {/* Active Workspace Body */}
            <div className="p-6 min-h-[260px] flex flex-col justify-between bg-gradient-to-b from-[#0b1120] to-[#080d19]">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
                    style={{ color: activeTab.color }}
                  >
                    SYSTEM PROMPT{dateSpan ? ` · ${dateSpan}` : ''}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    TURN 0 BASELINE: {baselineAvgStr}
                  </span>
                </div>

                {/* Glowing Prompt Input Bar */}
                <div
                  className="rounded-xl border px-4 py-3.5 bg-[#0f172a]/95 flex items-center justify-between gap-3"
                  style={{
                    borderColor: `${activeTab.color}70`,
                    boxShadow: `0 0 28px ${activeTab.color}22`,
                  }}
                >
                  <div className="font-mono text-sm md:text-base font-bold text-white tracking-tight">
                    <span>{typedPrompt}</span>
                    {tabLocal < 0.56 && caretOn && (
                      <span
                        className="inline-block w-2 h-4 ml-1 align-middle"
                        style={{ backgroundColor: activeTab.color }}
                      />
                    )}
                  </div>
                  <span
                    className="shrink-0 rounded-md px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-wider text-slate-950"
                    style={{ backgroundColor: activeTab.color }}
                  >
                    {tabLocal >= 0.5 ? 'RUNNING' : 'READY'}
                  </span>
                </div>
              </div>

              {/* Streaming Response Snippet */}
              <div className="mt-5 rounded-xl border border-slate-800/90 bg-[#070b14]/90 p-4 min-h-[92px]">
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: activeTab.color }}
                  />
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
                    {activeTab.label} OUTPUT STREAM
                  </span>
                </div>
                <p className="font-mono text-xs md:text-sm text-slate-200 leading-relaxed">
                  {streamedResponse ||
                    `Initializing ${regionLabel} simulation parameters...`}
                  {tabLocal >= 0.54 && tabLocal < 0.96 && caretOn && (
                    <span
                      className="inline-block w-1.5 h-3.5 ml-1 align-middle"
                      style={{ backgroundColor: activeTab.color }}
                    />
                  )}
                </p>
              </div>
            </div>

            {clickRippleT > 0 && clickRippleT < 1 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute rounded-full border-2"
                style={{
                  left: `${targetCenterX}%`,
                  top: '10%',
                  width: `${lerp(10, 56, clickRippleT).toFixed(1)}px`,
                  height: `${lerp(10, 56, clickRippleT).toFixed(1)}px`,
                  borderColor: activeTab.color,
                  opacity: 1 - clickRippleT,
                  transform: 'translate(-50%, -50%)',
                }}
              />
            )}

            <svg
              aria-hidden="true"
              viewBox="0 0 28 28"
              className="pointer-events-none absolute z-20 w-7 h-7 drop-shadow-[0_6px_12px_rgba(0,0,0,0.8)]"
              style={{
                left: `${cursorX.toFixed(2)}%`,
                top: `${cursorY.toFixed(2)}%`,
                transform: `translate(-4px, -4px) scale(${
                  tabLocal >= 0.18 && tabLocal <= 0.24 ? '0.84' : '1'
                })`,
              }}
            >
              <path
                d="M 4 3 L 23 13 L 14 15.5 L 18.5 24 L 15 25.5 L 10.5 17 L 4 21 Z"
                fill="#ffffff"
                stroke="#020617"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}

      {/* PHASE 3A: Rapid Split Flash Montage */}
      {collageOpacity > 0.01 && (
        <div
          className="absolute inset-0 flex items-center justify-center px-6"
          style={{ opacity: collageOpacity }}
        >
          <div
            className="grid gap-4 w-[min(920px,92vw)]"
            style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
          >
            {tabs.map((tab, idx) => {
              const pop = easeOutBack(remap(p, 0.715 + idx * 0.018, 0.77 + idx * 0.015));
              return (
                <div
                  key={tab.id}
                  className="rounded-xl border-2 bg-[#0b1120]/96 p-4 shadow-2xl"
                  style={{
                    borderColor: tab.color,
                    transform: `translateY(${lerp(24, 0, pop).toFixed(1)}px) scale(${lerp(0.92, 1, pop).toFixed(4)})`,
                  }}
                >
                  <div
                    className="font-mono text-[10px] font-black uppercase tracking-[0.2em]"
                    style={{ color: tab.color }}
                  >
                    {tab.label}
                  </div>
                  <div className="mt-1 font-[var(--font-display)] text-lg font-extrabold text-white">
                    {tab.prompt.replace(/^[^:]+:\s*/i, '')}
                  </div>
                  <div className="mt-2 font-mono text-[10.5px] text-slate-300 leading-snug">
                    {tab.response.replace(/^POLICY ENGINE READY\s*·\s*/i, '')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PHASE 3B: Slam Title */}
      {slamOpacity > 0.01 && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center bg-[#04070e]/92"
          style={{
            opacity: slamOpacity * (1 - exitDarken * 0.9),
            transform: `scale(${lerp(1, 0.96, exitDarken).toFixed(4)})`,
          }}
        >
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.3em] text-slate-400 mb-4">
            {subtitleText}
          </div>

          <h1 className="font-[var(--font-display)] font-black uppercase tracking-tight leading-[0.94] text-white">
            <span
              className="block text-4xl md:text-6xl lg:text-7xl"
              style={{
                opacity: clamp01(s1),
                transform: `scale(${lerp(1.18, 1, s1).toFixed(4)})`,
              }}
            >
              {line1}
            </span>
            {line2 && (
              <span
                className="block text-4xl md:text-6xl lg:text-7xl mt-1.5"
                style={{
                  opacity: clamp01(s2),
                  transform: `scale(${lerp(1.18, 1, s2).toFixed(4)})`,
                }}
              >
                {line2}
              </span>
            )}
          </h1>

          <div
            className="mt-7 h-0.5 w-32 rounded-full bg-[#facc15]"
            style={{
              opacity: clamp01(s3),
              transform: `scaleX(${clamp01(s3).toFixed(4)})`,
            }}
          />
        </div>
      )}

      {/* Editorial flash cut overlay */}
      {flashAlpha > 0.005 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#f8f4e6]"
          style={{ opacity: flashAlpha }}
        />
      )}
    </div>
  );
}
