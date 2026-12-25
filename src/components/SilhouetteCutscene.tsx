import { useId } from 'react';
import { CutsceneOutcome, CutsceneSceneType } from '../types/episode';

export type SilhouetteSceneType = CutsceneSceneType;
export type SilhouetteOutcome = CutsceneOutcome;

export interface SilhouetteCutsceneProps {
  sceneType: SilhouetteSceneType;
  leftCount?: number;
  rightCount?: number;
  outcome?: SilhouetteOutcome;
  /** Optional family id for rich family-specific animated scenes */
  familyId?: string;
  label?: string;
  sublabel?: string;
  era?: string;
  accentColor?: string;
  /** 0 -> 1 animation progress driven by audio.currentTime / virtual clock */
  progress?: number;
  /** Visual variant for compact embedded header */
  compact?: boolean;
  /** Optional explicit SVG height class (e.g. 'h-44' for 65% stage cards) */
  stageHeightClass?: string;
  /** Archival sepia treatment for REAL HISTORY (Est.) column */
  isArchival?: boolean;
  /** Optional class override */
  className?: string;
}

/**
 * Sculpted editorial human silhouette (coat/sari/youth/security variants — NO stickmen).
 * Origin sits cleanly at bottom-center feet (0, 0), height ~42px at scale=1.
 */
function EditorialPerson({
  variant = 0,
  x,
  y,
  scale = 1,
  fill = '#0c1220',
  rim = '#94a3b8',
  hollow = false,
  withBundle = false,
  withShield = false,
  className = '',
  style,
}: {
  variant?: 0 | 1 | 2 | 3;
  x: number;
  y: number;
  scale?: number;
  fill?: string;
  rim?: string;
  hollow?: boolean;
  withBundle?: boolean;
  withShield?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const bodyPath =
    variant === 1
      ? 'M-6,-28 C-7,-24 -8,-14 -10,0 L10,0 C8,-14 7,-24 6,-28 Z'
      : variant === 2
        ? 'M-5,-24 C-6,-18 -6,-10 -5,0 L-1,0 L0,-11 L1,0 L5,0 C6,-10 6,-18 5,-24 Z'
        : variant === 3
          ? 'M-7,-30 C-8,-23 -7,-14 -6,0 L-1,0 L0,-12 L1,0 L6,0 C7,-14 8,-23 7,-30 Z'
          : 'M-6.5,-29 C-8,-21 -7,-12 -6,0 L-1,0 L0,-12 L1,0 L6,0 C7,-12 8,-21 6.5,-29 Z';

  const headY = variant === 2 ? -29 : -35;
  const headR = variant === 2 ? 4.4 : 4.8;

  const paintProps = hollow
    ? {
        fill: 'none',
        stroke: rim,
        strokeWidth: 1.35,
        strokeDasharray: '2.5 2',
        opacity: 0.72,
      }
    : {
        fill,
        stroke: rim,
        strokeWidth: 0.65,
        strokeOpacity: 0.45,
      };

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={className} style={style}>
        {withBundle && (
          <ellipse
            cx={0}
            cy={headY - 7}
            rx={6.5}
            ry={3.8}
            fill={hollow ? 'none' : '#1e293b'}
            stroke={rim}
            strokeWidth={0.75}
            strokeOpacity={0.6}
          />
        )}
        {variant === 3 && !hollow && (
          <path
            d={`M-5.5,${headY - 1} Q0,${headY - 8.5} 5.5,${headY - 1} L6.8,${headY} L-6.8,${headY} Z`}
            fill={fill}
            stroke={rim}
            strokeWidth={0.7}
            strokeOpacity={0.55}
          />
        )}
        <circle cx={0} cy={headY} r={headR} {...paintProps} />
        <path d={bodyPath} {...paintProps} />
        {withShield && !hollow && (
          <rect
            x={-11.5}
            y={-27}
            width={5.5}
            height={22}
            rx={1.5}
            fill="#172033"
            stroke={rim}
            strokeWidth={0.9}
            strokeOpacity={0.65}
          />
        )}
      </g>
    </g>
  );
}

function clamp01(v: number | undefined): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0.65;
  return Math.max(0, Math.min(1, v));
}

interface Palette {
  skyTop: string;
  skyMid: string;
  skyLow: string;
  hillBack: string;
  hillFront: string;
  ground: string;
  rim: string;
  fg: string;
}

function pickPalette(
  sceneType: SilhouetteSceneType,
  outcome: SilhouetteOutcome,
  accentColor: string,
  isArchival: boolean,
): Palette {
  if (isArchival) {
    return {
      skyTop: '#1f1812',
      skyMid: '#3c2e21',
      skyLow: '#70553c',
      hillBack: '#2d2319',
      hillFront: '#221a13',
      ground: '#16110c',
      rim: '#e7e5e4',
      fg: '#17120d',
    };
  }

  if (sceneType === 'green_revolution' || outcome === 'grow' || outcome === 'field') {
    return {
      skyTop: '#0b2545',
      skyMid: '#184e77',
      skyLow: '#d97706',
      hillBack: '#14532d',
      hillFront: '#0f3f24',
      ground: '#132a13',
      rim: accentColor,
      fg: '#081410',
    };
  }

  if (outcome === 'drought') {
    return {
      skyTop: '#2a120b',
      skyMid: '#6b2714',
      skyLow: '#b45309',
      hillBack: '#451a03',
      hillFront: '#331505',
      ground: '#2b1408',
      rim: '#fbbf24',
      fg: '#180c05',
    };
  }

  if (outcome === 'prosper' || outcome === 'modern' || outcome === 'it_boom' || sceneType === 'it_boom_2000s') {
    return {
      skyTop: '#091936',
      skyMid: '#133a63',
      skyLow: '#0d7490',
      hillBack: '#0f294a',
      hillFront: '#0b1e38',
      ground: '#091324',
      rim: accentColor,
      fg: '#060c18',
    };
  }

  if (outcome === 'trade' || sceneType === 'imf_1991') {
    return {
      skyTop: '#0a1e33',
      skyMid: '#154463',
      skyLow: '#2b6b84',
      hillBack: '#0e2942',
      hillFront: '#0a1f33',
      ground: '#081523',
      rim: accentColor,
      fg: '#070f1a',
    };
  }

  if (outcome === 'study' || outcome === 'return') {
    return {
      skyTop: '#101836',
      skyMid: '#1f2d59',
      skyLow: '#8a552c',
      hillBack: '#151e3d',
      hillFront: '#0f162e',
      ground: '#0c1122',
      rim: accentColor,
      fg: '#080c18',
    };
  }

  if (outcome === 'unrest' || sceneType === 'emergency_1975' || sceneType === 'border_war') {
    return {
      skyTop: '#170f1e',
      skyMid: '#381828',
      skyLow: '#7c2d12',
      hillBack: '#21121d',
      hillFront: '#170d16',
      ground: '#0f0912',
      rim: accentColor,
      fg: '#09060c',
    };
  }

  if (outcome === 'factory_gate') {
    return {
      skyTop: '#14192b',
      skyMid: '#2a3047',
      skyLow: '#663c32',
      hillBack: '#1a2033',
      hillFront: '#131726',
      ground: '#0c101b',
      rim: accentColor,
      fg: '#080b12',
    };
  }

  // Crisp slate-twilight fallback (loss, migration, generic)
  return {
    skyTop: '#0c1528',
    skyMid: '#1a2b47',
    skyLow: '#334e6e',
    hillBack: '#122036',
    hillFront: '#0d1729',
    ground: '#09101d',
    rim: accentColor,
    fg: '#070c16',
  };
}

export function SilhouetteCutscene({
  sceneType,
  leftCount = 8,
  rightCount = 3,
  outcome = 'standoff',
  familyId,
  label,
  sublabel,
  era,
  accentColor = '#f59e0b',
  progress,
  compact = false,
  stageHeightClass,
  isArchival = false,
  className = '',
}: SilhouetteCutsceneProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const p = clamp01(progress);

  const isFamilyCard = sceneType === 'family_fate';
  const W = isFamilyCard ? 320 : 460;
  const H = isFamilyCard ? 200 : compact ? 116 : 156;
  const groundY = isFamilyCard ? 166 : compact ? 96 : 128;

  const pal = pickPalette(sceneType, outcome, accentColor, isArchival);
  const rimColor = pal.rim;
  const fgColor = pal.fg;

  const phase = (i: number) => ((i * 37) % 10) / 10;

  const resolvedHeightClass =
    stageHeightClass ?? (compact ? 'h-[92px]' : isFamilyCard ? 'h-44' : 'h-[176px]');

  const renderFamilyScene = () => {
    const fId = (familyId ?? '').toLowerCase();
    const isFarmer =
      fId.includes('farmer') ||
      fId.includes('farming') ||
      outcome === 'grow' ||
      outcome === 'drought' ||
      outcome === 'prosper';
    const isMillOrUrban =
      fId.includes('mill') ||
      outcome === 'trade' ||
      outcome === 'modern' ||
      outcome === 'unrest';
    const isEngineerOrStudent =
      fId.includes('engineer') ||
      fId.includes('student') ||
      outcome === 'study' ||
      outcome === 'it_boom' ||
      outcome === 'migration' ||
      outcome === 'return';

    // 1. PUNJAB / HOOGHLY FARMER STATES
    if (isFarmer && !isMillOrUrban && !isEngineerOrStudent) {
      if (outcome === 'drought') {
        return (
          <g>
            {/* Blazing dry sun */}
            <circle cx={256} cy={46} r={34} fill="#f59e0b" opacity={0.18} />
            <circle cx={256} cy={46} r={16} fill="#fde68a" opacity={0.75} />
            {/* Cracked dry soil & empty bed */}
            <rect x={0} y={groundY} width={W} height={H - groundY} fill="#451a03" />
            {[
              'M24,174 L46,184 L62,172 M52,184 L66,196',
              'M128,170 L146,186 L172,178 M146,186 L138,197',
              'M214,174 L236,185 L268,172 M236,185 L250,197',
            ].map((d, idx) => (
              <path key={idx} d={d} fill="none" stroke="#1c0d02" strokeWidth={2} strokeLinecap="round" />
            ))}
            {/* Sparse wilted stalks */}
            {[42, 76, 224, 268, 294].map((rx, i) => (
              <path
                key={rx}
                d={`M${rx},${groundY} Q${rx + 6},${groundY - 14} ${rx + 14},${groundY - 6}`}
                fill="none"
                stroke="#a16207"
                strokeWidth={2}
                strokeLinecap="round"
                opacity={0.75}
                style={{ animationDelay: `${i * 0.2}s` }}
              />
            ))}
            {/* Empty dry irrigation trench */}
            <polygon points={`108,${groundY} 196,${groundY} 214,${H} 86,${H}`} fill="#291205" />
            <EditorialPerson variant={0} x={142} y={groundY} scale={0.96} fill={fgColor} rim={rimColor} className="sil-breathe" />
            <EditorialPerson variant={1} x={174} y={groundY} scale={0.9} fill={fgColor} rim={rimColor} className="sil-breathe" style={{ animationDelay: '0.45s' }} />
          </g>
        );
      }

      if (outcome === 'prosper') {
        return (
          <g>
            {/* Bright sun & lush horizon */}
            <circle cx={68} cy={46} r={28} fill="#fde047" opacity={0.22} />
            <circle cx={68} cy={46} r={12} fill="#fef08a" opacity={0.8} />
            {/* Twin silver-gold grain silos */}
            {[204, 240].map((sx, idx) => (
              <g key={sx}>
                <rect x={sx} y={groundY - 64} width={28} height={64} rx={2} fill={isArchival ? '#78716c' : '#cbd5e1'} stroke={rimColor} strokeWidth={1} />
                <path d={`M${sx},${groundY - 64} Q${sx + 14},${groundY - 78} ${sx + 28},${groundY - 64} Z`} fill={isArchival ? '#a8a29e' : '#f59e0b'} />
                <line x1={sx + 4} y1={groundY - 42} x2={sx + 24} y2={groundY - 42} stroke="#334155" strokeWidth={1.2} />
                <line x1={sx + 4} y1={groundY - 22} x2={sx + 24} y2={groundY - 22} stroke="#334155" strokeWidth={1.2} />
                {idx === 1 && (
                  <rect x={sx + 28} y={groundY - 36} width={38} height={36} fill="#1e293b" stroke={rimColor} strokeOpacity={0.6} />
                )}
              </g>
            ))}
            {/* Solar roof & export crates */}
            <polygon points={`268,${groundY - 36} 308,${groundY - 46} 308,${groundY - 36}`} fill="#38bdf8" opacity={0.85} />
            <rect x={164} y={groundY - 18} width={18} height={18} rx={1.5} fill="#10b981" stroke="#064e3b" />
            <rect x={184} y={groundY - 14} width={15} height={14} rx={1.5} fill="#f59e0b" stroke="#78350f" />
            {/* Foreground flourishing wheat */}
            {Array.from({ length: 12 }).map((_, i) => {
              const rx = 18 + i * 12;
              const h = 24 + (i % 3) * 6;
              return (
                <g key={i} className="sil-crop-sway" style={{ animationDelay: `${i * 0.12}s` }}>
                  <path
                    d={`M${rx},${groundY} Q${rx - 3},${groundY - h * 0.6} ${rx + 2},${groundY - h}`}
                    fill="none"
                    stroke={isArchival ? '#d6d3d1' : '#facc15'}
                    strokeWidth={2.3}
                    strokeLinecap="round"
                  />
                  <ellipse cx={rx + 2} cy={groundY - h} rx={2.2} ry={4.5} fill={isArchival ? '#e7e5e4' : '#fde047'} />
                </g>
              );
            })}
            <EditorialPerson variant={0} x={98} y={groundY} scale={0.96} fill={fgColor} rim={rimColor} className="sil-breathe" />
            <EditorialPerson variant={1} x={128} y={groundY} scale={0.92} fill={fgColor} rim={rimColor} className="sil-breathe" style={{ animationDelay: '0.4s' }} />
            <EditorialPerson variant={2} x={152} y={groundY} scale={0.86} fill={fgColor} rim={rimColor} className="sil-breathe" style={{ animationDelay: '0.8s' }} />
          </g>
        );
      }

      if (outcome === 'loss') {
        return (
          <g>
            {/* Empty fenced plot */}
            {[36, 94, 152, 210, 268].map((fx) => (
              <rect key={fx} x={fx} y={groundY - 22} width={4} height={22} fill="#475569" />
            ))}
            <line x1={20} y1={groundY - 16} x2={300} y2={groundY - 16} stroke="#64748b" strokeWidth={1.5} />
            <line x1={20} y1={groundY - 8} x2={300} y2={groundY - 8} stroke="#64748b" strokeWidth={1.5} />
            <EditorialPerson variant={0} x={136} y={groundY} scale={0.94} fill={fgColor} rim={rimColor} hollow className="sil-breathe" />
            <EditorialPerson variant={2} x={174} y={groundY} scale={0.86} fill={fgColor} rim={rimColor} className="sil-breathe" style={{ animationDelay: '0.5s' }} />
          </g>
        );
      }

      // Default Farmer Grow / Field: flowing canal + swaying golden wheat + rolling tractor
      return (
        <g>
          <circle cx={262} cy={42} r={26} fill="#fde047" opacity={0.2} />
          <circle cx={262} cy={42} r={11} fill="#fef08a" opacity={0.78} />
          {/* Flowing blue irrigation canal */}
          <polygon points={`0,${groundY + 4} ${W},${groundY + 4} ${W},${groundY + 22} 0,${groundY + 22}`} fill={isArchival ? '#57534e' : '#0284c7'} opacity={0.88} />
          <line
            x1={0}
            y1={groundY + 13}
            x2={W}
            y2={groundY + 13}
            stroke={isArchival ? '#d6d3d1' : '#7dd3fc'}
            strokeWidth={2}
            strokeDasharray="14 10"
            className="sil-water-flow"
          />
          {/* Rolling flat-vector tractor */}
          <g className="sil-tractor-roll">
            <rect x={188} y={groundY - 26} width={36} height={16} rx={2} fill={isArchival ? '#78716c' : rimColor} />
            <rect x={192} y={groundY - 40} width={18} height={14} rx={2} fill={isArchival ? '#57534e' : '#1e293b'} stroke={rimColor} strokeWidth={1.2} />
            <rect x={216} y={groundY - 35} width={4} height={9} fill="#334155" />
            {/* Rear big wheel & front small wheel */}
            <g transform={`translate(196 ${groundY - 8})`}>
              <circle r={9} fill="#0f172a" stroke="#e2e8f0" strokeWidth={2} />
              <line x1={-6} y1={0} x2={6} y2={0} stroke="#94a3b8" strokeWidth={1.4} className="sil-spin-slow" />
            </g>
            <g transform={`translate(222 ${groundY - 5})`}>
              <circle r={5.5} fill="#0f172a" stroke="#e2e8f0" strokeWidth={1.5} />
            </g>
          </g>
          {/* Swaying golden wheat field */}
          {Array.from({ length: 14 }).map((_, i) => {
            const rx = 18 + i * 11;
            const h = 22 + (phase(i) * 14);
            return (
              <g key={i} className="sil-crop-sway" style={{ animationDelay: `${(phase(i) * 1.1).toFixed(2)}s` }}>
                <path
                  d={`M${rx},${groundY} Q${rx - 4},${groundY - h * 0.6} ${rx + 2},${groundY - h}`}
                  fill="none"
                  stroke={isArchival ? '#d6d3d1' : '#facc15'}
                  strokeWidth={2.2}
                  strokeLinecap="round"
                />
                <ellipse cx={rx + 2} cy={groundY - h} rx={2} ry={4.2} fill={isArchival ? '#e7e5e4' : '#fde047'} />
              </g>
            );
          })}
          <EditorialPerson variant={0} x={264} y={groundY} scale={0.94} fill={fgColor} rim={rimColor} className="sil-breathe" />
        </g>
      );
    }

    // 2. MUMBAI MILL WORKER STATES
    if (isMillOrUrban && !isEngineerOrStudent) {
      if (outcome === 'unrest') {
        return (
          <g>
            {/* Closed factory gates behind picket line */}
            <rect x={188} y={groundY - 66} width={114} height={66} fill="#111827" stroke="#475569" strokeWidth={1.2} />
            {Array.from({ length: 5 }).map((_, i) => (
              <line key={i} x1={204} y1={groundY - 46 + i * 9} x2={286} y2={groundY - 46 + i * 9} stroke="#64748b" strokeWidth={1.5} />
            ))}
            {/* Picket signs & worker line */}
            {[42, 76, 110, 144].map((px, i) => (
              <g key={px}>
                <line x1={px + 6} y1={groundY - 22} x2={px + 6} y2={groundY - 56 - (i % 2) * 6} stroke="#e2e8f0" strokeWidth={1.8} />
                <rect
                  x={px - 6}
                  y={groundY - 68 - (i % 2) * 6}
                  width={24}
                  height={13}
                  rx={2}
                  fill={isArchival ? '#a8a29e' : '#ef4444'}
                  stroke="#0f172a"
                  strokeWidth={0.8}
                />
                <EditorialPerson
                  variant={(i % 2) as 0 | 1}
                  x={px}
                  y={groundY}
                  scale={0.94}
                  fill={fgColor}
                  rim={rimColor}
                  className="sil-walk-bob"
                  style={{ animationDelay: `${i * 0.2}s` }}
                />
              </g>
            ))}
            {/* Standoff flash line */}
            <line x1={174} y1={28} x2={174} y2={groundY} stroke="#ef4444" strokeWidth={2} strokeDasharray="5 4" className="fork-break-pulse" />
          </g>
        );
      }

      if (outcome === 'trade') {
        return (
          <g>
            {/* Harbor water strip */}
            <rect x={0} y={groundY - 6} width={W} height={18} fill={isArchival ? '#44403c' : '#0369a1'} opacity={0.8} />
            {/* Stacked shipping containers */}
            <rect x={28} y={groundY - 24} width={44} height={18} rx={1.5} fill="#0284c7" stroke="#0f172a" />
            <rect x={76} y={groundY - 24} width={44} height={18} rx={1.5} fill="#f59e0b" stroke="#0f172a" />
            <rect x={50} y={groundY - 42} width={44} height={18} rx={1.5} fill="#ef4444" stroke="#0f172a" />
            {/* Port gantry crane */}
            <rect x={176} y={groundY - 102} width={12} height={96} fill="#334155" />
            <rect x={244} y={groundY - 102} width={12} height={96} fill="#334155" />
            <rect x={142} y={groundY - 106} width={148} height={10} rx={2} fill={isArchival ? '#a8a29e' : '#fb923c'} />
            {/* Hoisting container */}
            <g className="sil-crane-hoist">
              <line x1={214} y1={groundY - 96} x2={214} y2={groundY - 58} stroke="#cbd5e1" strokeWidth={1.6} />
              <rect x={192} y={groundY - 58} width={44} height={18} rx={2} fill={isArchival ? '#d6d3d1' : '#22c55e'} stroke="#0f172a" strokeWidth={1.2} />
            </g>
            <EditorialPerson variant={0} x={146} y={groundY - 4} scale={0.92} fill={fgColor} rim={rimColor} className="sil-breathe" />
          </g>
        );
      }

      if (outcome === 'modern') {
        return (
          <g>
            {/* Mumbai financial towers */}
            {[
              { x: 24, w: 36, h: 96 },
              { x: 68, w: 28, h: 72 },
              { x: 184, w: 42, h: 112 },
              { x: 236, w: 34, h: 86 },
              { x: 278, w: 28, h: 68 },
            ].map((b, bi) => (
              <g key={b.x}>
                <rect x={b.x} y={groundY - b.h} width={b.w} height={b.h} fill="#0f172a" stroke={rimColor} strokeOpacity={0.3} />
                {[0, 1].map((wi) => (
                  <rect
                    key={wi}
                    x={b.x + 6 + wi * 12}
                    y={groundY - b.h + 14}
                    width={5}
                    height={7}
                    fill={rimColor}
                    className="sil-window-blink"
                    style={{ animationDelay: `${bi * 0.4 + wi * 0.3}s` }}
                  />
                ))}
              </g>
            ))}
            {/* Elevated Metro Viaduct */}
            <rect x={0} y={groundY - 52} width={W} height={7} fill="#334155" />
            <rect x={64} y={groundY - 45} width={10} height={45} fill="#1e293b" />
            <rect x={228} y={groundY - 45} width={10} height={45} fill="#1e293b" />
            {/* Gliding illuminated Metro train */}
            <g className="sil-metro-glide">
              <rect x={60} y={groundY - 68} width={122} height={16} rx={5} fill="#e2e8f0" stroke={rimColor} strokeWidth={1.2} />
              <rect x={60} y={groundY - 57} width={122} height={3} fill={isArchival ? '#a8a29e' : '#38bdf8'} />
              {[72, 92, 112, 132, 152].map((wx) => (
                <rect key={wx} x={wx} y={groundY - 64} width={13} height={5} rx={1} fill="#0f172a" />
              ))}
            </g>
            <EditorialPerson variant={0} x={118} y={groundY} scale={0.94} fill={fgColor} rim={rimColor} className="sil-breathe" />
            <EditorialPerson variant={2} x={148} y={groundY} scale={0.9} fill={fgColor} rim={rimColor} className="sil-breathe" style={{ animationDelay: '0.5s' }} />
          </g>
        );
      }

      // Default Mill Worker factory_gate: saw-tooth mill + spinning textile loom + smoke puffs
      return (
        <g>
          <rect x={164} y={groundY - 64} width={128} height={64} fill="#111827" stroke="#475569" strokeWidth={1} />
          <polygon points={`164,${groundY - 64} 196,${groundY - 82} 196,${groundY - 64} 228,${groundY - 82} 228,${groundY - 64} 260,${groundY - 82} 260,${groundY - 64}`} fill="#1e293b" stroke={rimColor} strokeOpacity={0.35} />
          <rect x={268} y={groundY - 98} width={14} height={34} fill="#111827" stroke="#475569" />
          {[0, 1.1, 2.2].map((d) => (
            <circle key={d} cx={275} cy={groundY - 104} r={6} fill="#94a3b8" className="sil-smoke-drift" style={{ animationDelay: `${d}s` }} />
          ))}
          {/* Spinning textile loom flywheel */}
          <g transform={`translate(226 ${groundY - 32})`}>
            <circle r={19} fill="#0f172a" stroke={rimColor} strokeWidth={2.2} />
            <g className="sil-spin-slow">
              <line x1={-17} y1={0} x2={17} y2={0} stroke={rimColor} strokeWidth={2} />
              <line x1={0} y1={-17} x2={0} y2={17} stroke={rimColor} strokeWidth={2} />
              <line x1={-12} y1={-12} x2={12} y2={12} stroke="#94a3b8" strokeWidth={1.3} />
              <line x1={-12} y1={12} x2={12} y2={-12} stroke="#94a3b8" strokeWidth={1.3} />
            </g>
            <circle r={4} fill={rimColor} />
          </g>
          <EditorialPerson variant={0} x={82} y={groundY} scale={0.96} fill={fgColor} rim={rimColor} className="sil-breathe" />
          <EditorialPerson variant={1} x={118} y={groundY} scale={0.92} fill={fgColor} rim={rimColor} className="sil-breathe" style={{ animationDelay: '0.5s' }} />
        </g>
      );
    }

    // 3. KANPUR / BENGALURU ENGINEER & KOLKATA STUDENT STATES
    if (outcome === 'study') {
      return (
        <g>
          {/* Warm desk & glowing brass drafting lamp */}
          <polygon points={`182,56 276,${groundY - 18} 96,${groundY - 18}`} fill="#f59e0b" opacity={0.14} />
          <rect x={76} y={groundY - 18} width={174} height={6} rx={2} fill="#334155" />
          {/* Drafting lamp */}
          <path d={`M214,${groundY - 18} L222,74 L194,56`} fill="none" stroke="#94a3b8" strokeWidth={2.5} strokeLinecap="round" />
          <polygon points="184,56 202,48 206,62" fill="#f59e0b" />
          <circle cx={190} cy={60} r={5} fill="#fef08a" />
          {/* Stack of engineering books */}
          <rect x={92} y={groundY - 26} width={34} height={8} rx={1} fill="#3b82f6" />
          <rect x={95} y={groundY - 33} width={28} height={7} rx={1} fill="#ef4444" />
          <rect x={98} y={groundY - 40} width={24} height={7} rx={1} fill="#fbbf24" />
          <EditorialPerson variant={2} x={156} y={groundY} scale={0.98} fill={fgColor} rim={rimColor} className="sil-breathe" />
        </g>
      );
    }

    if (outcome === 'migration' || outcome === 'loss') {
      return (
        <g>
          {/* Airport terminal block */}
          <rect x={28} y={groundY - 36} width={96} height={36} rx={2} fill="#111827" stroke="#475569" />
          <rect x={102} y={groundY - 62} width={14} height={62} fill="#1e293b" />
          <rect x={96} y={groundY - 68} width={26} height={8} rx={2} fill="#38bdf8" opacity={0.8} />
          {/* Flight departure arc */}
          <path
            d={`M112,${groundY - 28} Q196,${groundY - 72} 288,28`}
            fill="none"
            stroke={rimColor}
            strokeWidth={1.8}
            strokeDasharray="5 5"
            opacity={0.7}
          />
          {/* Climbing airliner silhouette */}
          <g transform={`translate(142 ${groundY - 44})`}>
            <g className="sil-plane-climb">
              <path d="M-12,0 L12,0 L18,-3 L8,-3 L-2,-11 L-6,-11 L0,-3 L-10,-3 L-14,-7 L-17,-7 L-12,0 Z" fill="#f8fafc" />
            </g>
          </g>
          <EditorialPerson variant={0} x={154} y={groundY} scale={0.94} fill={fgColor} rim={rimColor} hollow className="sil-breathe" />
          <EditorialPerson variant={1} x={192} y={groundY} scale={0.9} fill={fgColor} rim={rimColor} className="sil-breathe" style={{ animationDelay: '0.5s' }} />
        </g>
      );
    }

    if (outcome === 'return') {
      return (
        <g>
          {/* Warm home balcony & remote laptop */}
          <rect x={44} y={groundY - 76} width={116} height={76} rx={2} fill="#1e293b" stroke={rimColor} strokeOpacity={0.4} />
          <rect x={60} y={groundY - 60} width={38} height={28} rx={2} fill="#f59e0b" opacity={0.28} />
          <rect x={176} y={groundY - 18} width={96} height={5} rx={1.5} fill="#475569" />
          <polygon points={`224,${groundY - 18} 246,${groundY - 18} 254,${groundY - 34} 230,${groundY - 34}`} fill="#38bdf8" />
          {/* Fiber link arching globally */}
          <path d={`M242,${groundY - 34} Q276,42 308,34`} fill="none" stroke="#38bdf8" strokeWidth={2} className="sil-fiber-arc" />
          <circle cx={296} cy={38} r={5} fill="#38bdf8" opacity={0.85} />
          <EditorialPerson variant={2} x={198} y={groundY} scale={0.96} fill={fgColor} rim={rimColor} className="sil-breathe" />
          <EditorialPerson variant={1} x={134} y={groundY} scale={0.92} fill={fgColor} rim={rimColor} className="sil-breathe" style={{ animationDelay: '0.4s' }} />
        </g>
      );
    }

    // Default Engineer / IT Boom / Office
    return (
      <g>
        {[
          { x: 24, w: 40, h: 86 },
          { x: 72, w: 32, h: 66 },
          { x: 214, w: 44, h: 98 },
          { x: 266, w: 34, h: 74 },
        ].map((b, bi) => (
          <g key={b.x}>
            <rect x={b.x} y={groundY - b.h} width={b.w} height={b.h} fill="#0f172a" stroke={rimColor} strokeOpacity={0.35} />
            {[0, 1, 2].map((wi) => (
              <rect
                key={wi}
                x={b.x + 6 + wi * 10}
                y={groundY - b.h + 14}
                width={5}
                height={6}
                fill={isArchival ? '#e7e5e4' : '#38bdf8'}
                className="sil-window-blink"
                style={{ animationDelay: `${bi * 0.45 + wi * 0.25}s` }}
              />
            ))}
          </g>
        ))}
        {/* Pulsing fiber optic arcs between towers */}
        <path d={`M44,${groundY - 86} Q140,22 236,${groundY - 98}`} fill="none" stroke={isArchival ? '#e7e5e4' : '#38bdf8'} strokeWidth={2} className="sil-fiber-arc" />
        <path d={`M88,${groundY - 66} Q170,42 282,${groundY - 74}`} fill="none" stroke={rimColor} strokeWidth={1.5} className="sil-fiber-arc" style={{ animationDelay: '0.35s' }} />
        {/* Glowing desk & laptop */}
        <rect x={118} y={groundY - 18} width={86} height={4} rx={1} fill="#334155" />
        <polygon points={`166,${groundY - 18} 184,${groundY - 18} 190,${groundY - 30} 170,${groundY - 30}`} fill={rimColor} opacity={0.9} />
        <EditorialPerson variant={0} x={136} y={groundY} scale={0.94} fill={fgColor} rim={rimColor} className="sil-breathe" />
        <EditorialPerson variant={2} x={160} y={groundY} scale={0.88} fill={fgColor} rim={rimColor} className="sil-breathe" style={{ animationDelay: '0.4s' }} />
      </g>
    );
  };

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border ${
        isArchival ? 'border-stone-500/75' : 'border-slate-700/80'
      } ${className}`}
      style={{ backgroundColor: pal.skyTop }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={`w-full block ${resolvedHeightClass}`}
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={label ? `${sceneType}: ${label}` : sceneType}
      >
        <defs>
          <linearGradient id={`bg_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pal.skyTop} />
            <stop offset="56%" stopColor={pal.skyMid} />
            <stop offset="100%" stopColor={pal.skyLow} />
          </linearGradient>
          <radialGradient id={`glow_${uid}`} cx="50%" cy="68%" r="58%">
            <stop offset="0%" stopColor={rimColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={rimColor} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`vig_${uid}`} cx="50%" cy="50%" r="76%">
            <stop offset="58%" stopColor="#000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.44" />
          </radialGradient>
          <filter id={`grain_${uid}`} x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.05" />
            </feComponentTransfer>
          </filter>
        </defs>

        {/* Rich flat-vector atmospheric sky + layered hills */}
        <rect x={0} y={0} width={W} height={H} fill={`url(#bg_${uid})`} />
        <rect x={0} y={0} width={W} height={H} fill={`url(#glow_${uid})`} />

        {/* Distant rolling silhouette hills for Vox/Kurzgesagt depth */}
        <path
          d={`M0,${groundY} L0,${groundY - 22} Q${W * 0.28},${groundY - 46} ${W * 0.56},${groundY - 20} Q${W * 0.8},${groundY - 38} ${W},${groundY - 18} L${W},${groundY} Z`}
          fill={pal.hillBack}
          opacity={0.72}
        />
        <path
          d={`M0,${groundY} L0,${groundY - 10} Q${W * 0.22},${groundY - 24} ${W * 0.48},${groundY - 8} Q${W * 0.78},${groundY - 22} ${W},${groundY - 9} L${W},${groundY} Z`}
          fill={pal.hillFront}
          opacity={0.88}
        />

        {/* Subtle horizon & foreground ground band */}
        <line x1={0} y1={groundY} x2={W} y2={groundY} stroke={rimColor} strokeOpacity={0.32} strokeWidth={1.1} />
        <rect x={0} y={groundY} width={W} height={H - groundY} fill={pal.ground} />

        {/* Subtle documentary camera drift wrapper */}
        <g className="sil-cam-drift">
          {/* ============ SCENE: FAMILY_FATE ============ */}
          {sceneType === 'family_fate' && renderFamilyScene()}

          {/* ============ SCENE: UNREST ============ */}
          {sceneType === 'unrest' && (() => {
            const nLeft = Math.max(3, Math.min(12, Math.round(leftCount)));
            const nRight = Math.max(1, Math.min(5, Math.round(rightCount)));
            const isBars = outcome === 'bars';
            const isDisperse = outcome === 'disperse';
            const travelPx = isDisperse ? -32 : 26;

            return (
              <g>
                {[68, 230, 392].map((lx, idx) => (
                  <g key={lx} opacity={isDisperse ? 0.95 : outcome === 'standoff' ? 0.42 : 0.7}>
                    <line x1={lx} y1={groundY} x2={lx} y2={26} stroke="#334155" strokeWidth={2.2} />
                    <circle cx={lx} cy={26} r={16} fill={isDisperse ? '#fde68a' : rimColor} opacity={0.16} />
                    <circle cx={lx} cy={26} r={3.5} fill={isDisperse ? '#fef08a' : rimColor} style={{ animationDelay: `${idx * 0.4}s` }} />
                  </g>
                ))}
                <g
                  style={{
                    transform: `translateX(calc(var(--shot-progress, ${p}) * ${travelPx}px))`,
                    opacity: isDisperse ? (`calc(1 - var(--shot-progress, ${p}) * 0.68)` as unknown as number) : 1,
                  }}
                >
                  {Array.from({ length: nLeft }).map((_, i) => {
                    const spread = (W * 0.44) / Math.max(1, nLeft);
                    const px = 38 + i * spread + (phase(i) - 0.5) * 10;
                    const scale = 0.86 + phase(i) * 0.18;
                    const variant = (i % 3) as 0 | 1 | 2;
                    return (
                      <EditorialPerson
                        key={i}
                        variant={variant}
                        x={px}
                        y={groundY}
                        scale={scale}
                        fill={fgColor}
                        rim={rimColor}
                        className={isDisperse ? 'sil-breathe' : 'sil-walk-bob'}
                        style={{ animationDelay: `${(phase(i) * 0.65).toFixed(2)}s` }}
                      />
                    );
                  })}
                </g>
                <g>
                  {Array.from({ length: nRight }).map((_, i) => (
                    <EditorialPerson
                      key={i}
                      variant={3}
                      x={W - 46 - i * 32}
                      y={groundY}
                      scale={1.04}
                      fill="#0f172a"
                      rim="#94a3b8"
                      withShield
                      className="sil-breathe"
                      style={{ animationDelay: `${(i * 0.35).toFixed(2)}s` }}
                    />
                  ))}
                </g>
                {outcome === 'standoff' && (
                  <line x1={296} y1={14} x2={296} y2={groundY} stroke={rimColor} strokeWidth={2.4} strokeDasharray="6 5" className="fork-break-pulse" />
                )}
                {isBars && (
                  <g className="sil-bar-drop">
                    <rect x={18} y={6} width={276} height={6} fill="#0f172a" stroke="#64748b" strokeWidth={0.8} />
                    {Array.from({ length: 12 }).map((_, i) => (
                      <rect key={i} x={26 + i * 24} y={10} width={3.8} height={groundY - 10} rx={1.5} fill="#0b101c" stroke="#64748b" strokeWidth={0.65} />
                    ))}
                  </g>
                )}
              </g>
            );
          })()}

          {/* ============ SCENE: BORDER_CROSSING ============ */}
          {sceneType === 'border_crossing' && (() => {
            const isOpen = outcome === 'field' || outcome === 'office' || outcome === 'disperse' || outcome === 'trade';
            const gateColor = isOpen ? '#22c55e' : '#ef4444';
            return (
              <g>
                <line x1={230} y1={12} x2={230} y2={groundY} stroke={gateColor} strokeWidth={3} strokeDasharray="6 6" className="fork-dash-flow" />
                <circle cx={230} cy={24} r={10} fill={gateColor} opacity={0.25} className="fork-pulse-ring" />
                <text x={230} y={28} textAnchor="middle" fill={gateColor} fontSize="8.5" fontFamily="monospace" fontWeight="800">
                  {isOpen ? 'OPEN' : 'RESTRICTED'}
                </text>
                <g style={{ transform: `translateX(calc(var(--shot-progress, ${p}) * ${isOpen ? 92 : 18}px))` }}>
                  <EditorialPerson variant={0} x={82} y={groundY} scale={1.0} fill={fgColor} rim={rimColor} withBundle className="sil-walk-bob" />
                  <EditorialPerson variant={1} x={118} y={groundY} scale={0.96} fill={fgColor} rim={rimColor} withBundle className="sil-walk-bob" style={{ animationDelay: '0.28s' }} />
                  <EditorialPerson variant={2} x={148} y={groundY} scale={0.86} fill={fgColor} rim={rimColor} className="sil-walk-bob" style={{ animationDelay: '0.52s' }} />
                </g>
                {!isOpen && (
                  <rect x={222} y={groundY - 28} width={58} height={5} rx={2} fill="#ef4444" stroke="#090d16" strokeWidth={1} />
                )}
              </g>
            );
          })()}

          {/* ============ SCENE: FACTORY_EXIT ============ */}
          {sceneType === 'factory_exit' && (
            <g>
              <rect x={76} y={groundY - 58} width={112} height={58} fill="#111827" stroke={rimColor} strokeOpacity={0.45} strokeWidth={1} />
              <polygon points={`76,${groundY - 58} 104,${groundY - 74} 104,${groundY - 58} 132,${groundY - 74} 132,${groundY - 58}`} fill="#111827" stroke={rimColor} strokeOpacity={0.35} />
              <rect x={164} y={groundY - 84} width={14} height={28} fill="#111827" />
              {[0, 1.3].map((d) => (
                <circle key={d} cx={171} cy={groundY - 88} r={6} fill="#94a3b8" className="sil-smoke-drift" style={{ animationDelay: `${d}s` }} />
              ))}
              <line x1={232} y1={18} x2={232} y2={groundY} stroke={rimColor} strokeWidth={2} strokeDasharray="5 5" opacity={0.65} />
              <g className="fork-factory-drift" style={{ animationDirection: 'reverse', animationDuration: '3.2s' }}>
                <path
                  d={`M258,${groundY - 10} L264,${groundY - 20} L288,${groundY - 20} L298,${groundY - 10} L310,${groundY - 9} L310,${groundY - 3} L252,${groundY - 3} Z`}
                  fill={fgColor}
                  stroke={rimColor}
                  strokeWidth={1.1}
                />
                <circle cx={264} cy={groundY - 3} r={4.5} fill="#334155" stroke={rimColor} strokeWidth={1} />
                <circle cx={297} cy={groundY - 3} r={4.5} fill="#334155" stroke={rimColor} strokeWidth={1} />
              </g>
              <text x={132} y={groundY + 15} textAnchor="middle" fill={rimColor} fontSize="8.5" fontFamily="monospace" fontWeight="700">
                SINGUR PLANT
              </text>
              <text x={358} y={groundY + 15} textAnchor="middle" fill="#fda4af" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                WEST → SANAND
              </text>
            </g>
          )}

          {/* ============ SCENE: FREIGHT_EQUALIZATION ============ */}
          {sceneType === 'freight_equalization' && (
            <g>
              <polygon points={`368,${groundY} 404,${groundY - 62} 440,${groundY}`} fill="#111827" stroke="#475569" strokeWidth={1} />
              <rect x={392} y={groundY - 24} width={24} height={24} fill="#070b14" />
              <text x={404} y={groundY + 15} textAnchor="middle" fill="#fcd34d" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                EASTERN MINE
              </text>
              <text x={68} y={groundY + 15} textAnchor="middle" fill="#93c5fd" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                WEST / SOUTH
              </text>
              <line x1={18} y1={groundY - 2} x2={442} y2={groundY - 2} stroke="#475569" strokeWidth={2.5} />
              <g className="sil-train-glide">
                <rect x={286} y={groundY - 24} width={40} height={19} rx={2} fill={fgColor} stroke={rimColor} strokeWidth={1.1} />
                <rect x={292} y={groundY - 32} width={8} height={8} fill={rimColor} />
                <circle cx={294} cy={groundY - 4} r={3.5} fill="#64748b" />
                <circle cx={316} cy={groundY - 4} r={3.5} fill="#64748b" />
                {[334, 378, 422].map((cx) => (
                  <g key={cx}>
                    <rect x={cx} y={groundY - 19} width={36} height={14} rx={1.5} fill="#111827" stroke={rimColor} strokeOpacity={0.75} />
                    <polygon points={`${cx + 4},${groundY - 19} ${cx + 18},${groundY - 29} ${cx + 32},${groundY - 19}`} fill="#334155" />
                    <circle cx={cx + 8} cy={groundY - 4} r={3} fill="#64748b" />
                    <circle cx={cx + 28} cy={groundY - 4} r={3} fill="#64748b" />
                  </g>
                ))}
              </g>
              <g className="fork-factory-drift">
                <rect x={346} y={28} width={22} height={14} rx={1.5} fill={rimColor} opacity={0.85} />
                <rect x={350} y={21} width={5} height={7} fill={rimColor} />
                <rect x={359} y={23} width={4} height={5} fill={rimColor} />
              </g>
            </g>
          )}

          {/* ============ SCENE: JYOTI_BASU_1996 ============ */}
          {sceneType === 'jyoti_basu_1996' && (
            <g>
              <circle cx={292} cy={groundY - 48} r={48} fill="#60a5fa" opacity={0.14} />
              <path d={`M156,${groundY} L156,${groundY - 36} Q230,${groundY - 94} 304,${groundY - 36} L304,${groundY} Z`} fill="#111827" stroke={rimColor} strokeOpacity={0.55} strokeWidth={1.1} />
              {[178, 200, 260, 282].map((px) => (
                <line key={px} x1={px} y1={groundY - 34} x2={px} y2={groundY} stroke="#475569" strokeWidth={2.5} />
              ))}
              <rect
                x={216}
                y={groundY - 38}
                width={28}
                height={38}
                fill="#60a5fa"
                style={{ opacity: `calc(0.35 + (1 - var(--shot-progress, ${p})) * 0.35)` as unknown as number }}
              />
              <rect
                x={216}
                y={groundY - 38}
                width={26}
                height={38}
                fill="#070b14"
                stroke={rimColor}
                strokeWidth={0.9}
                style={{
                  transformOrigin: '216px 0px',
                  transform: `scaleX(calc(0.16 + 0.84 * var(--shot-progress, ${p})))`,
                }}
              />
              <EditorialPerson variant={0} x={118} y={groundY} scale={1.06} fill={fgColor} rim={rimColor} className="sil-breathe" />
              <text x={358} y={36} fill="#93c5fd" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                WHAT IF: PM IN DELHI
              </text>
              <text x={358} y={50} fill="#fca5a5" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                HISTORICAL: REJECTED
              </text>
            </g>
          )}

          {/* ============ SCENE: JANGALMAHAL_RAIL_2010 ============ */}
          {sceneType === 'jangalmahal_rail_2010' && (
            <g>
              {[28, 62, 98, 134, 336, 372, 408, 438].map((tx, i) => {
                const th = 38 + phase(i) * 28;
                return <polygon key={tx} points={`${tx - 16},${groundY} ${tx},${groundY - th} ${tx + 16},${groundY}`} fill="#0b1120" opacity={0.8} />;
              })}
              {[112, 198, 286, 358].map((lx, i) => (
                <g key={lx} className="sil-lamp-out" style={{ animationDelay: `${i * 0.55}s` }}>
                  <line x1={lx} y1={groundY} x2={lx} y2={groundY - 40} stroke="#334155" strokeWidth={1.6} />
                  <circle cx={lx} cy={groundY - 40} r={9} fill="#fde68a" opacity={0.18} />
                  <circle cx={lx} cy={groundY - 40} r={2.5} fill="#fde68a" />
                </g>
              ))}
              <line x1={18} y1={groundY - 2} x2={224} y2={groundY - 2} stroke="#64748b" strokeWidth={3} />
              <line x1={266} y1={groundY - 2} x2={442} y2={groundY - 2} stroke="#475569" strokeWidth={3} opacity={0.5} />
              <circle cx={245} cy={groundY - 2} r={14} fill="none" stroke="#ef4444" strokeWidth={2} className="fork-pulse-ring" />
              <line x1={245} y1={groundY - 24} x2={245} y2={groundY + 6} stroke="#ef4444" strokeWidth={2.6} strokeDasharray="4 4" className="fork-break-pulse" />
              <g style={{ transform: `translateX(calc(var(--shot-progress, ${p}) * 128px))` }}>
                <rect x={44} y={groundY - 24} width={44} height={19} rx={2} fill={fgColor} stroke="#94a3b8" strokeWidth={1} />
                <rect x={76} y={groundY - 30} width={7} height={6} fill="#94a3b8" />
                <circle cx={56} cy={groundY - 4} r={3.5} fill="#475569" />
                <circle cx={78} cy={groundY - 4} r={3.5} fill="#475569" />
              </g>
              <text x={110} y={groundY + 15} textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                KHEMASULI
              </text>
              <text x={358} y={groundY + 15} textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                SARDIHA
              </text>
            </g>
          )}

          {/* ============ INDIA SCENE 1: BORDER_WAR (1962 / 1965 / 1971, NON-GRAPHIC) ============ */}
          {sceneType === 'border_war' && (
            <g>
              {/* Stylized northern Himalayan ridge */}
              <polygon points={`0,${groundY} 72,56 138,${groundY - 24} 214,34 282,${groundY - 34} 348,44 460,${groundY}`} fill="#1e293b" stroke="#64748b" strokeWidth={1.1} />
              {/* Snow-capped ridge highlights */}
              <polygon points="214,34 192,62 214,54 236,64" fill="#e2e8f0" opacity={0.85} />
              <polygon points="348,44 330,68 348,60 366,68" fill="#cbd5e1" opacity={0.78} />
              <polygon points="72,56 56,78 74,72 88,80" fill="#cbd5e1" opacity={0.75} />
              {/* Frontier line + pulsing radar alert */}
              <line x1={230} y1={16} x2={230} y2={groundY} stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 4" className="fork-dash-flow" />
              <circle cx={230} cy={74} r={16} fill="none" stroke="#ef4444" strokeWidth={2.2} className="fork-pulse-ring" />
              <circle cx={230} cy={74} r={5} fill="#ef4444" />
              {/* Opposing tactical arrows */}
              <g className="sil-arrow-left">
                <path d="M58,84 L162,84 L152,76 M162,84 L152,92" fill="none" stroke="#38bdf8" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                <path d="M74,104 L174,104 L166,97 M174,104 L166,111" fill="none" stroke="#38bdf8" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
              </g>
              <g className="sil-arrow-right">
                <path d="M402,84 L298,84 L308,76 M298,84 L308,92" fill="none" stroke="#ef4444" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                <path d="M386,104 L286,104 L294,97 M286,104 L294,111" fill="none" stroke="#ef4444" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
              </g>
              <text x={114} y={groundY + 15} textAnchor="middle" fill="#93c5fd" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                DEFENSE SECTOR
              </text>
              <text x={348} y={groundY + 15} textAnchor="middle" fill="#fca5a5" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                FRONTIER ALERT
              </text>
            </g>
          )}

          {/* ============ INDIA SCENE 2: GREEN_REVOLUTION ============ */}
          {sceneType === 'green_revolution' && (
            <g>
              <circle cx={386} cy={38} r={24} fill="#fde047" opacity={0.22} />
              <circle cx={386} cy={38} r={11} fill="#fef08a" opacity={0.82} />
              {/* Flowing blue irrigation canal */}
              <polygon points={`0,${groundY - 4} ${W},${groundY - 4} ${W},${groundY + 18} 0,${groundY + 18}`} fill="#0284c7" opacity={0.9} />
              <line x1={0} y1={groundY + 7} x2={W} y2={groundY + 7} stroke="#7dd3fc" strokeWidth={2.2} strokeDasharray="16 10" className="sil-water-flow" />
              {/* Multi-row rising golden wheat stalks */}
              {Array.from({ length: 24 }).map((_, i) => {
                const rx = 18 + i * 18;
                const h = 26 + (i % 4) * 8;
                return (
                  <g key={i} className="sil-wheat-grow" style={{ animationDelay: `${(i % 6) * 0.09}s` }}>
                    <g className="sil-crop-sway" style={{ animationDelay: `${(i % 5) * 0.18}s` }}>
                      <path d={`M${rx},${groundY - 4} Q${rx - 4},${groundY - 4 - h * 0.6} ${rx + 2},${groundY - 4 - h}`} fill="none" stroke="#facc15" strokeWidth={2.3} strokeLinecap="round" />
                      <ellipse cx={rx + 2} cy={groundY - 4 - h} rx={2.4} ry={4.6} fill="#fde047" />
                    </g>
                  </g>
                );
              })}
              {/* Background grain silo */}
              <rect x={392} y={groundY - 56} width={34} height={52} rx={2} fill="#cbd5e1" stroke="#0f172a" />
              <path d={`M392,${groundY - 56} Q409,${groundY - 70} 426,${groundY - 56} Z`} fill="#f59e0b" />
            </g>
          )}

          {/* ============ INDIA SCENE 3: EMERGENCY_1975 ============ */}
          {sceneType === 'emergency_1975' && (
            <g>
              {/* Stylized newspaper front page */}
              <rect x={128} y={16} width={204} height={groundY - 12} rx={4} fill="#f5f0e6" stroke="#475569" strokeWidth={1.5} />
              <rect x={142} y={24} width={176} height={14} rx={1.5} fill="#1e293b" />
              <text x={230} y={34} textAnchor="middle" fill="#f8fafc" fontSize="8" fontFamily="monospace" fontWeight="800">
                THE NATIONAL HERALD • 1975
              </text>
              <rect x={142} y={46} width={176} height={10} rx={1} fill="#334155" />
              <rect x={142} y={62} width={82} height={46} rx={1.5} fill="#cbd5e1" />
              <rect x={234} y={62} width={84} height={7} rx={1} fill="#64748b" />
              <rect x={234} y={75} width={76} height={7} rx={1} fill="#94a3b8" />
              <rect x={234} y={88} width={84} height={7} rx={1} fill="#94a3b8" />
              <rect x={234} y={101} width={62} height={7} rx={1} fill="#94a3b8" />
              {/* Red CENSORED stamp slamming onto page */}
              <g className="fork-stamp-slam" style={{ transformOrigin: '230px 76px' }}>
                <rect x={162} y={56} width={136} height={36} rx={3} fill="#dc2626" fillOpacity={0.18} stroke="#dc2626" strokeWidth={3} />
                <text x={230} y={80} textAnchor="middle" fill="#dc2626" fontSize="17" fontFamily="monospace" fontWeight="900" letterSpacing="3">
                  CENSORED
                </text>
              </g>
              {/* Sliding vertical bars */}
              <g className="sil-bar-drop">
                {Array.from({ length: 10 }).map((_, i) => (
                  <rect key={i} x={118 + i * 24} y={10} width={4.2} height={groundY - 10} rx={1.5} fill="#090d16" stroke="#475569" strokeWidth={0.7} opacity={0.85} />
                ))}
              </g>
            </g>
          )}

          {/* ============ INDIA SCENE 4: IMF_1991 ============ */}
          {sceneType === 'imf_1991' && (
            <g>
              {/* Left side: draining gold bullion reserves */}
              <line x1={38} y1={groundY - 22} x2={176} y2={groundY - 22} stroke="#ef4444" strokeWidth={2} strokeDasharray="5 4" />
              <text x={108} y={groundY - 27} textAnchor="middle" fill="#fca5a5" fontSize="7.5" fontFamily="monospace" fontWeight="800">
                2-WK RESERVE FLOOR
              </text>
              {/* Bottom remaining bars */}
              <rect x={54} y={groundY - 14} width={44} height={14} rx={2} fill="#f59e0b" stroke="#78350f" />
              <rect x={104} y={groundY - 14} width={44} height={14} rx={2} fill="#f59e0b" stroke="#78350f" />
              {/* Draining upper gold bars */}
              <g className="sil-gold-drain">
                <rect x={68} y={groundY - 30} width={42} height={14} rx={2} fill="#fbbf24" stroke="#78350f" />
                <rect x={114} y={groundY - 30} width={42} height={14} rx={2} fill="#fbbf24" stroke="#78350f" />
                <rect x={90} y={groundY - 46} width={42} height={14} rx={2} fill="#fde047" stroke="#78350f" />
              </g>
              <text x={106} y={groundY + 15} textAnchor="middle" fill="#fcd34d" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                FOREX CRISIS
              </text>

              {/* Right side: heavy steel gate sliding open to reveal trade */}
              <rect x={242} y={24} width={174} height={groundY - 24} fill="#071929" stroke="#38bdf8" strokeWidth={1.5} />
              {/* Revealed trade arrows + container ship */}
              <path d={`M264,${groundY - 44} L394,${groundY - 44} L380,${groundY - 56} M394,${groundY - 44} L380,${groundY - 32}`} fill="none" stroke="#38bdf8" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
              <polygon points={`284,${groundY - 10} 372,${groundY - 10} 384,${groundY - 24} 274,${groundY - 24}`} fill="#0ea5e9" />
              <rect x={294} y={groundY - 34} width={24} height={10} fill="#f59e0b" />
              <rect x={322} y={groundY - 34} width={24} height={10} fill="#22c55e" />
              {/* Sliding shutter gate */}
              <g className="sil-gate-open">
                <rect x={244} y={26} width={170} height={groundY - 28} fill="#1e293b" stroke="#64748b" />
                {[0, 1, 2, 3].map((i) => (
                  <line key={i} x1={256} y1={42 + i * 18} x2={402} y2={42 + i * 18} stroke="#475569" strokeWidth={2} />
                ))}
              </g>
              <text x={329} y={groundY + 15} textAnchor="middle" fill="#7dd3fc" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                1991 MARKET OPEN
              </text>
            </g>
          )}

          {/* ============ INDIA SCENE 5: IT_BOOM_2000S ============ */}
          {sceneType === 'it_boom_2000s' && (
            <g>
              {/* Rising Bengaluru / Hyderabad glass skyline */}
              {[
                { x: 46, w: 38, h: 72 },
                { x: 92, w: 46, h: 98 },
                { x: 146, w: 34, h: 64 },
                { x: 264, w: 42, h: 88 },
                { x: 314, w: 50, h: 104 },
                { x: 372, w: 38, h: 78 },
              ].map((b, bi) => (
                <g key={b.x} className="sil-wheat-grow" style={{ animationDelay: `${bi * 0.08}s` }}>
                  <rect x={b.x} y={groundY - b.h} width={b.w} height={b.h} fill="#0f172a" stroke="#38bdf8" strokeOpacity={0.45} />
                  {[0, 1, 2].map((wi) => (
                    <rect
                      key={wi}
                      x={b.x + 6 + wi * 10}
                      y={groundY - b.h + 14}
                      width={5}
                      height={7}
                      fill={wi % 2 === 0 ? '#38bdf8' : '#fbbf24'}
                      className="sil-window-blink"
                      style={{ animationDelay: `${bi * 0.35 + wi * 0.25}s` }}
                    />
                  ))}
                </g>
              ))}
              {/* Fiber-optic network arcs pulsing across the sky */}
              <path d={`M114,${groundY - 98} Q230,10 338,${groundY - 104}`} fill="none" stroke="#38bdf8" strokeWidth={2.4} className="sil-fiber-arc" />
              <path d={`M64,${groundY - 72} Q230,28 390,${groundY - 78}`} fill="none" stroke="#22d3ee" strokeWidth={1.8} className="sil-fiber-arc" style={{ animationDelay: '0.25s' }} />
              <circle cx={230} cy={22} r={7} fill="#38bdf8" opacity={0.3} className="fork-pulse-ring" />
              <circle cx={230} cy={22} r={3.5} fill="#7dd3fc" />
              <text x={120} y={groundY + 15} textAnchor="middle" fill="#7dd3fc" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                BENGALURU / HYDERABAD
              </text>
              <text x={338} y={groundY + 15} textAnchor="middle" fill="#fde68a" fontSize="8.5" fontFamily="monospace" fontWeight="700">
                GLOBAL FIBER HUB
              </text>
            </g>
          )}
        </g>

        {/* Film grain + subtle vignette overlay */}
        <rect className="cutscene-film-grain" x={0} y={0} width={W} height={H} filter={`url(#grain_${uid})`} pointerEvents="none" />
        <rect x={0} y={0} width={W} height={H} fill={`url(#vig_${uid})`} pointerEvents="none" />
      </svg>

      {/* Crisp optional archival stamp / label overlay */}
      {(label || sublabel) && (
        <div className="pointer-events-none absolute top-2 left-2.5 right-2.5 flex items-start justify-between gap-2">
          {label && (
            <span
              className="fork-stamp-slam inline-block rounded border px-2 py-0.5 font-mono text-[8.5px] font-extrabold uppercase tracking-[0.14em] bg-[#06090f]/80"
              style={{
                borderColor: `${rimColor}cc`,
                color: isArchival ? '#e7e5e4' : rimColor,
              }}
            >
              {label}
            </span>
          )}
          {sublabel && (
            <span className="font-mono text-[8.5px] text-slate-300 bg-[#06090f]/75 rounded px-1.5 py-0.5 border border-slate-700/60">
              {sublabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
