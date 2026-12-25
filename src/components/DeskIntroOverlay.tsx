import { DeskIntroSpec, DeskIntroTabSpec } from '../types/episode';
import { clamp01, easeInOutCubic, easeOutBack, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface DeskIntroOverlayProps {
  spec: DeskIntroSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
}

const DEFAULT_HIGHLIGHTS = ['1950', 'FAMINE', 'EMERGENCY', '3 WEEKS OF FOREX'] as const;

const DEFAULT_TABS: DeskIntroTabSpec[] = [
  {
    id: 'chatgpt',
    label: 'ChatGPT',
    color: '#3b82f6',
    prompt: 'Run India 1950–2026: Technocracy',
    response:
      'POLICY ENGINE READY · Priority: Bhakra–Eastern steel grids, IIT research spines, & automated freight corridors.',
  },
  {
    id: 'claude',
    label: 'Claude',
    color: '#f59e0b',
    prompt: 'Run India 1950–2026: Socialism',
    response:
      'POLICY ENGINE READY · Priority: Land ceilings, MSP grain buffer, district clinics, & universal public grids.',
  },
  {
    id: 'grok',
    label: 'Grok',
    color: '#ef4444',
    prompt: 'Run India 1950–2026: Capitalism',
    response:
      'POLICY ENGINE READY · Priority: Early delicensing, private western ports, competitive markets, & SEZ boom.',
  },
];

function getIndiaOutlinePath(): string {
  // Stylized crisp archival map outline centered inside a 140x160 SVG viewBox
  return 'M 64 10 L 78 16 L 80 28 L 72 34 L 84 44 L 98 48 L 118 42 L 128 50 L 120 62 L 108 60 L 102 72 L 90 78 L 88 94 L 78 112 L 68 134 L 62 148 L 56 132 L 46 106 L 38 86 L 24 78 L 18 64 L 30 52 L 36 38 L 48 26 L 54 14 Z';
}

export function DeskIntroOverlay({ spec, shotProgress }: DeskIntroOverlayProps) {
  const p = clamp01(shotProgress ?? 0.5);

  const highlights = [
    spec.highlights?.[0] ?? DEFAULT_HIGHLIGHTS[0],
    spec.highlights?.[1] ?? DEFAULT_HIGHLIGHTS[1],
    spec.highlights?.[2] ?? DEFAULT_HIGHLIGHTS[2],
    spec.highlights?.[3] ?? DEFAULT_HIGHLIGHTS[3],
  ];
  const tabs = spec.tabs && spec.tabs.length >= 3 ? spec.tabs.slice(0, 3) : DEFAULT_TABS;
  const browserUrl = spec.url || 'sim://republic-engine/india-1950-2026';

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

  // Clean tail tighten into the 1950 YearDialWipe on shot exit
  const exitDarken = easeInOutCubic(remap(p, 0.945, 1.0));

  // Browser 3-tab sub-beats (0.22..0.39 ChatGPT, 0.39..0.56 Claude, 0.56..0.72 Grok)
  const activeTabIdx = p < 0.39 ? 0 : p < 0.56 ? 1 : 2;
  const tabStart = activeTabIdx === 0 ? 0.22 : activeTabIdx === 1 ? 0.39 : 0.56;
  const tabEnd = activeTabIdx === 0 ? 0.39 : activeTabIdx === 1 ? 0.56 : 0.72;
  const tabLocal = clamp01((p - tabStart) / (tabEnd - tabStart));
  const activeTab = tabs[activeTabIdx] ?? tabs[0];

  // Tab center percentages across the 3-tab header strip
  const tabCenterX = [19, 50, 81];
  const prevCenterX = activeTabIdx === 0 ? 50 : tabCenterX[activeTabIdx - 1];
  const targetCenterX = tabCenterX[activeTabIdx];
  const prevCenterY = activeTabIdx === 0 ? 72 : 12;

  // Cursor glides to active tab (0..0.18), clicks tab (0.18..0.28), moves to prompt box (0.28..0.55)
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
  const pasteT = easeOutCubic(remap(tabLocal, 0.26, 0.52));
  const streamT = remap(tabLocal, 0.54, 0.96);
  const typedPrompt = activeTab.prompt.slice(
    0,
    Math.max(1, Math.round(activeTab.prompt.length * pasteT)),
  );
  const streamedResponse = activeTab.response.slice(
    0,
    Math.round(activeTab.response.length * streamT),
  );
  const caretOn = Math.floor(p * 36) % 2 === 0;

  // Subtle camera push-in on the browser POV
  const browserScale =
    p < 0.26
      ? lerp(0.92, 0.97, easeOutCubic(remap(p, 0.2, 0.26)))
      : lerp(0.97, 1.045, clamp01((p - 0.26) / 0.46));

  // Paper slide & highlight progress values
  const p1In = easeOutCubic(remap(p, 0.0, 0.08));
  const p2In = easeOutCubic(remap(p, 0.03, 0.11));
  const p3In = easeOutCubic(remap(p, 0.06, 0.14));
  const p4In = easeOutCubic(remap(p, 0.09, 0.17));

  const hl1 = easeOutCubic(remap(p, 0.06, 0.13));
  const hl2 = easeOutCubic(remap(p, 0.1, 0.165));
  const hl3 = easeOutCubic(remap(p, 0.13, 0.195));
  const hl4 = easeOutCubic(remap(p, 0.155, 0.215));

  // Slam text phrases (0.81..1.00)
  const rawTitle = spec.slamTitle || 'THREE AIs. ONE INDIA. WHO SURVIVES?';
  const titleParts = rawTitle.split('.').map((s) => s.trim()).filter(Boolean);
  const line1 = titleParts[0] ? `${titleParts[0]}${rawTitle.includes('.') ? '.' : ''}` : 'THREE AIs.';
  const line2 = titleParts[1] ? `${titleParts[1]}${titleParts.length > 2 ? '.' : ''}` : 'ONE INDIA.';
  const line3 = titleParts.slice(2).join('. ') || 'WHO SURVIVES?';

  const s1 = easeOutBack(remap(p, 0.81, 0.855));
  const s2 = easeOutBack(remap(p, 0.85, 0.895));
  const s3 = easeOutBack(remap(p, 0.89, 0.935));

  return (
    <div
      role="region"
      aria-label="Dark-Room Desk Simulation Intro"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden select-none bg-[#05080f]"
    >
      {/* Overhead warm tungsten desk cone + deep vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 42%, rgba(245, 194, 102, 0.12) 0%, rgba(15, 23, 42, 0.35) 48%, rgba(5, 8, 15, 0.96) 86%)',
        }}
      />
      {/* Subtle architectural desk drafting grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* PHASE 1: Archival Scramble — Cream Papers, Vintage 1950 Map & Yellow Highlighter Strokes */}
      {papersOpacity > 0.01 && (
        <div
          className="absolute inset-0"
          style={{
            opacity: papersOpacity,
            transform: `scale(${lerp(1.03, 0.98, clamp01(p / 0.25)).toFixed(4)})`,
          }}
        >
          {/* Sheet 1: Vintage 1950 India Map Dossier (Top-Left) */}
          <div
            className="absolute left-[5%] top-[9%] w-[min(360px,42vw)] rounded-sm border border-[#cbbd98] bg-[#f4ebd4] p-4 text-[#1c1917] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
            style={{
              opacity: p1In,
              transform: `translate3d(${lerp(-90, 0, p1In).toFixed(1)}px, ${lerp(-40, 0, p1In).toFixed(1)}px, 0) rotate(${lerp(-14, -5.5, p1In).toFixed(2)}deg)`,
            }}
          >
            <div className="flex items-center justify-between border-b border-[#b9aa86] pb-1.5 mb-2">
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#57534e]">
                SURVEY OF INDIA · FOLIO I
              </span>
              <span className="border border-rose-700/75 px-1.5 py-0.5 font-mono text-[8.5px] font-black uppercase text-rose-800">
                26 JAN
              </span>
            </div>
            <div className="flex items-center gap-3">
              <svg viewBox="0 0 140 160" className="w-24 h-28 shrink-0">
                <rect x="2" y="2" width="136" height="156" fill="#ebe0c3" stroke="#b9aa86" strokeWidth="1" />
                <path
                  d={getIndiaOutlinePath()}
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
                  REPUBLIC CONSTITUTION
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
                <p className="mt-1.5 text-[10px] leading-snug text-[#44403c] font-medium">
                  350M citizens · Partition recovery &amp; initial 5-Year Capital Allocation.
                </p>
              </div>
            </div>
          </div>

          {/* Sheet 2: Archival Newspaper Dispatch (Top-Right) */}
          <div
            className="absolute right-[5%] top-[10%] w-[min(350px,41vw)] rounded-sm border border-[#c4b795] bg-[#eee4ca] p-4 text-[#1c1917] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
            style={{
              opacity: p2In,
              transform: `translate3d(${lerp(90, 0, p2In).toFixed(1)}px, ${lerp(-35, 0, p2In).toFixed(1)}px, 0) rotate(${lerp(13, 4.8, p2In).toFixed(2)}deg)`,
            }}
          >
            <div className="border-y-2 border-[#292524] py-1 text-center font-serif text-[10px] font-black uppercase tracking-[0.22em] text-[#292524]">
              ALL-INDIA GAZETTE DISPATCH
            </div>
            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <span className="font-mono text-[9px] uppercase text-[#57534e]">ALERT 1965–67</span>
              <span className="font-mono text-[9px] font-bold text-rose-800">PL-480 SHIPS</span>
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
              Two failed monsoons collide with Himalayan mobilization. Grain reserves drop below critical threshold.
            </p>
          </div>

          {/* Sheet 3: Cabinet Teleprint Memo (Bottom-Left) */}
          <div
            className="absolute left-[7%] bottom-[11%] w-[min(340px,40vw)] rounded-sm border border-[#c7b995] bg-[#f2e8cf] p-3.5 text-[#1c1917] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
            style={{
              opacity: p3In,
              transform: `translate3d(${lerp(-80, 0, p3In).toFixed(1)}px, ${lerp(50, 0, p3In).toFixed(1)}px, 0) rotate(${lerp(6, -3.2, p3In).toFixed(2)}deg)`,
            }}
          >
            <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-wider text-[#57534e] mb-1.5">
              <span>HOME MINISTRY · TELEPRINT 075</span>
              <span className="font-bold text-rose-800">CLASSIFIED</span>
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
              1975–77: Press decrees, industrial licensing freezes, &amp; central command strain.
            </p>
          </div>

          {/* Sheet 4: Reserve Bank Forex Ledger (Bottom-Right) */}
          <div
            className="absolute right-[7%] bottom-[10%] w-[min(365px,42vw)] rounded-sm border border-[#c4b795] bg-[#f5edd8] p-3.5 text-[#1c1917] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
            style={{
              opacity: p4In,
              transform: `translate3d(${lerp(85, 0, p4In).toFixed(1)}px, ${lerp(55, 0, p4In).toFixed(1)}px, 0) rotate(${lerp(-9, 3.6, p4In).toFixed(2)}deg)`,
            }}
          >
            <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-wider text-[#57534e] mb-1.5">
              <span>RESERVE BANK LEDGER · 1991</span>
              <span className="font-bold text-amber-800">GOLD PLEDGE</span>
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
              Import cover collapses. License Raj dismantles as private capital floods coastal corridors.
            </p>
          </div>
        </div>
      )}

      {/* PHASE 2: Live Dark-Mode 3-Tab Browser POV with Simulated Cursor */}
      {browserOpacity > 0.01 && (
        <div
          className="absolute inset-0 flex items-center justify-center p-6"
          style={{ opacity: browserOpacity }}
        >
          <div
            className="relative w-[min(860px,90vw)] rounded-2xl border bg-[#0b1120]/96 overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
            style={{
              borderColor: `${activeTab.color}70`,
              boxShadow: `0 30px 90px rgba(0,0,0,0.88), 0 0 60px ${activeTab.color}2e`,
              transform: `scale(${browserScale.toFixed(4)})`,
            }}
          >
            {/* Browser Top Chrome + 3 AI Tabs */}
            <div className="bg-[#070b14] border-b border-slate-800 px-3 pt-2.5">
              <div className="flex items-center gap-3 mb-2">
                <div className="flex items-center gap-1.5 shrink-0 pl-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/75" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/75" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/75" />
                </div>

                {/* 3 Tabs Grid matching cursor coordinate checkpoints (19% / 50% / 81%) */}
                <div className="flex-1 grid grid-cols-3 gap-2">
                  {tabs.map((tab, idx) => {
                    const isActive = idx === activeTabIdx;
                    return (
                      <div
                        key={tab.id}
                        className="relative flex items-center justify-between gap-2 rounded-t-lg border border-b-0 px-3 py-1.5 text-xs font-mono transition-none"
                        style={{
                          backgroundColor: isActive ? '#0f172a' : '#090e1a',
                          borderColor: isActive ? `${tab.color}88` : 'rgba(51,65,85,0.45)',
                          color: isActive ? '#f8fafc' : '#64748b',
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{
                              backgroundColor: tab.color,
                              opacity: isActive ? 1 : 0.45,
                            }}
                          />
                          <span className="font-bold truncate">{tab.label}</span>
                        </div>
                        <span className="text-[9px] uppercase tracking-wider opacity-70">
                          {isActive ? 'LIVE' : 'WAIT'}
                        </span>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-x-0 bottom-0 h-[2px]"
                            style={{ backgroundColor: tab.color }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Omnibox URL strip */}
              <div className="mb-2.5 flex items-center gap-2 rounded-lg border border-slate-800/90 bg-[#0d1424] px-3 py-1 text-[11px] font-mono text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                <span className="truncate">{browserUrl}</span>
                <span
                  className="ml-auto font-bold uppercase text-[9.5px] tracking-wider"
                  style={{ color: activeTab.color }}
                >
                  TAB {activeTabIdx + 1}/3 · {activeTab.label.toUpperCase()}
                </span>
              </div>
            </div>

            {/* Active AI Workspace Body */}
            <div className="p-6 min-h-[260px] flex flex-col justify-between bg-gradient-to-b from-[#0b1120] to-[#080d19]">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
                    style={{ color: activeTab.color }}
                  >
                    SYSTEM PROMPT · ERA 1950 → 2026
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    TURN 0 BASELINE: 35.0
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
                    {tabLocal >= 0.5 ? 'RUNNING' : 'PASTE'}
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
                  {streamedResponse || 'Initializing 76-year India simulation weights...'}
                  {tabLocal >= 0.54 && tabLocal < 0.96 && caretOn && (
                    <span
                      className="inline-block w-1.5 h-3.5 ml-1 align-middle"
                      style={{ backgroundColor: activeTab.color }}
                    />
                  )}
                </p>
              </div>
            </div>

            {/* Simulated Click Ripple on Tab Click (0.18..0.36 of each tab sub-beat) */}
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

            {/* Simulated Crisp Pointer Arrow Cursor */}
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

      {/* PHASE 3A: 0.72–0.81 Rapid 3-AI Split Flash Montage */}
      {collageOpacity > 0.01 && (
        <div
          className="absolute inset-0 flex items-center justify-center px-6"
          style={{ opacity: collageOpacity }}
        >
          <div className="grid grid-cols-3 gap-4 w-[min(920px,92vw)]">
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
                    {tab.prompt.replace(/^Run India 1950–2026:\s*/i, '')}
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

      {/* PHASE 3B: 0.81–1.00 Snap Tension Build Slam Title */}
      {slamOpacity > 0.01 && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center bg-[#04070e]/92"
          style={{
            opacity: slamOpacity * (1 - exitDarken * 0.9),
            transform: `scale(${lerp(1, 0.96, exitDarken).toFixed(4)})`,
          }}
        >
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.3em] text-slate-400 mb-4">
            {spec.slamSubtitle || 'REPUBLIC OF INDIA · 1950–2026 SIMULATION'}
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
            <span
              className="block text-4xl md:text-6xl lg:text-7xl mt-1.5"
              style={{
                opacity: clamp01(s2),
                transform: `scale(${lerp(1.18, 1, s2).toFixed(4)})`,
              }}
            >
              {line2}
            </span>
            <span
              className="block text-5xl md:text-7xl lg:text-8xl mt-2.5 text-amber-400 drop-shadow-[0_0_32px_rgba(251,191,36,0.4)]"
              style={{
                opacity: clamp01(s3),
                transform: `scale(${lerp(1.24, 1, s3).toFixed(4)})`,
              }}
            >
              {line3}
            </span>
          </h1>

          {/* 3-AI Doctrine Color Rule Bar */}
          <div
            className="mt-7 grid grid-cols-3 w-[min(360px,70vw)] h-1.5 rounded-full overflow-hidden gap-1"
            style={{ opacity: clamp01(s3) }}
          >
            <span className="bg-blue-500" />
            <span className="bg-amber-400" />
            <span className="bg-red-500" />
          </div>
        </div>
      )}

      {/* Subtle white editorial snap flash on phase cuts */}
      {flashAlpha > 0.005 && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-white"
          style={{ opacity: flashAlpha }}
        />
      )}
    </div>
  );
}
