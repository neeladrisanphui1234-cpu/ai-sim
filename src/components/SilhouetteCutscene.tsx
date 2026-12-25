import { useId } from 'react';

export type SilhouetteSceneType =
  | 'unrest'
  | 'family_fate'
  | 'border_crossing'
  | 'factory_exit'
  | 'freight_equalization'
  | 'jyoti_basu_1996'
  | 'jangalmahal_rail_2010';

export type SilhouetteOutcome =
  | 'bars'
  | 'standoff'
  | 'disperse'
  | 'field'
  | 'office'
  | 'factory_gate'
  | 'loss';

export interface SilhouetteCutsceneProps {
  sceneType: SilhouetteSceneType;
  leftCount?: number;
  rightCount?: number;
  outcome?: SilhouetteOutcome;
  label?: string;
  sublabel?: string;
  era?: string;
  accentColor?: string;
  /** 0 -> 1 animation progress driven by audio.currentTime / virtual clock */
  progress?: number;
  /** Visual variant for compact embedded header (e.g. Families 4-column cards) */
  compact?: boolean;
  /** Archival sepia treatment for REAL HISTORY (Est.) column */
  isArchival?: boolean;
  /** Optional class override */
  className?: string;
}

/**
 * Sculpted editorial human silhouette (coat/sari/youth variants — NO stickmen).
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
  // Variant 0: adult in coat/kurta
  // Variant 1: adult in draped sari silhouette
  // Variant 2: youth / student with slight slim frame
  // Variant 3: security silhouette with peaked cap/helmet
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
        {/* Optional head bundle for border_crossing */}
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
        {/* Optional peaked helmet for security silhouette */}
        {variant === 3 && !hollow && (
          <path
            d={`M-5.5,${headY - 1} Q0,${headY - 8.5} 5.5,${headY - 1} L6.8,${headY} L-6.8,${headY} Z`}
            fill={fill}
            stroke={rim}
            strokeWidth={0.7}
            strokeOpacity={0.55}
          />
        )}
        {/* Head */}
        <circle cx={0} cy={headY} r={headR} {...paintProps} />
        {/* Sculpted torso & legs */}
        <path d={bodyPath} {...paintProps} />
        {/* Minimalist rectangular shield on security right group */}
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

export function SilhouetteCutscene({
  sceneType,
  leftCount = 8,
  rightCount = 3,
  outcome = 'standoff',
  label,
  sublabel,
  era,
  accentColor = '#f59e0b',
  progress,
  compact = false,
  isArchival = false,
  className = '',
}: SilhouetteCutsceneProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const p = clamp01(progress);

  const bgTop = isArchival ? '#201b16' : '#0b1222';
  const bgMid = isArchival ? '#362d24' : '#162138';
  const bgLow = isArchival ? '#4f4031' : '#242c44';
  const rimColor = isArchival ? '#d6d3d1' : accentColor;
  const fgColor = isArchival ? '#16120e' : '#070b14';

  const W = 460;
  const H = compact ? 116 : 138;
  const groundY = compact ? 98 : 114;

  // Deterministic pseudo-random helper for staggered human height/phase offsets
  const phase = (i: number) => ((i * 37) % 10) / 10;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border ${
        isArchival ? 'border-stone-600/70' : 'border-slate-700/80'
      } ${className}`}
      style={{ backgroundColor: bgTop }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={`w-full block ${compact ? 'h-[92px]' : 'h-[138px]'}`}
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={label ? `${sceneType}: ${label}` : sceneType}
      >
        <defs>
          <linearGradient id={`bg_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={bgTop} />
            <stop offset="56%" stopColor={bgMid} />
            <stop offset="100%" stopColor={bgLow} />
          </linearGradient>
          <radialGradient id={`glow_${uid}`} cx="50%" cy="68%" r="55%">
            <stop offset="0%" stopColor={rimColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={rimColor} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`vig_${uid}`} cx="50%" cy="50%" r="72%">
            <stop offset="55%" stopColor="#000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.5" />
          </radialGradient>
          {/* Subtle editorial film grain */}
          <filter id={`grain_${uid}`} x="0%" y="0%" width="100%" height="100%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.85"
              numOctaves="2"
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.06" />
            </feComponentTransfer>
          </filter>
        </defs>

        {/* Backdrop dusk/archival sky gradient + subtle accent halo */}
        <rect x={0} y={0} width={W} height={H} fill={`url(#bg_${uid})`} />
        <rect x={0} y={0} width={W} height={H} fill={`url(#glow_${uid})`} />

        {/* Subtle horizon line */}
        <line
          x1={0}
          y1={groundY}
          x2={W}
          y2={groundY}
          stroke={rimColor}
          strokeOpacity={0.25}
          strokeWidth={1}
        />
        <rect x={0} y={groundY} width={W} height={H - groundY} fill={fgColor} opacity={0.85} />

        {/* ============ SCENE 1: UNREST ============ */}
        {sceneType === 'unrest' && (() => {
          const nLeft = Math.max(3, Math.min(12, Math.round(leftCount)));
          const nRight = Math.max(1, Math.min(5, Math.round(rightCount)));
          const isBars = outcome === 'bars';
          const isDisperse = outcome === 'disperse';
          const advanceX = isDisperse ? -32 * p : 26 * p;

          return (
            <g>
              {/* Soft dusk streetlights (dim during standoff, brighten during disperse) */}
              {[68, 230, 392].map((lx, idx) => (
                <g key={lx} opacity={isDisperse ? 0.95 : outcome === 'standoff' ? 0.35 : 0.6}>
                  <line x1={lx} y1={groundY} x2={lx} y2={26} stroke="#334155" strokeWidth={2.2} />
                  <circle cx={lx} cy={26} r={16} fill={isDisperse ? '#fde68a' : rimColor} opacity={0.14} />
                  <circle cx={lx} cy={26} r={3.5} fill={isDisperse ? '#fef08a' : rimColor} style={{ animationDelay: `${idx * 0.4}s` }} />
                </g>
              ))}

              {/* Advancing left crowd with organic staggered phase offsets */}
              <g
                style={{
                  transform: `translateX(${advanceX}px)`,
                  opacity: isDisperse ? Math.max(0.28, 1 - p * 0.68) : 1,
                  transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1), opacity 700ms ease',
                }}
              >
                {Array.from({ length: nLeft }).map((_, i) => {
                  const spread = (W * 0.44) / Math.max(1, nLeft);
                  const px = 38 + i * spread + (phase(i) - 0.5) * 10;
                  const scale = 0.86 + (phase(i) * 0.18);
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

              {/* Security silhouettes on the right */}
              <g>
                {Array.from({ length: nRight }).map((_, i) => {
                  const px = W - 46 - i * 32;
                  return (
                    <EditorialPerson
                      key={i}
                      variant={3}
                      x={px}
                      y={groundY}
                      scale={1.04}
                      fill="#0f172a"
                      rim="#94a3b8"
                      withShield
                      className="sil-breathe"
                      style={{ animationDelay: `${(i * 0.35).toFixed(2)}s` }}
                    />
                  );
                })}
              </g>

              {/* Outcome: standoff pulsing dusk cordon line */}
              {outcome === 'standoff' && (
                <line
                  x1={296}
                  y1={14}
                  x2={296}
                  y2={groundY}
                  stroke={rimColor}
                  strokeWidth={2.4}
                  strokeDasharray="6 5"
                  className="fork-break-pulse"
                />
              )}

              {/* Outcome: sleek vertical iron bars dropping with weight settle */}
              {isBars && (
                <g className="sil-bar-drop">
                  <rect x={18} y={6} width={276} height={6} fill="#0f172a" stroke="#64748b" strokeWidth={0.8} />
                  {Array.from({ length: 12 }).map((_, i) => (
                    <rect
                      key={i}
                      x={26 + i * 24}
                      y={10}
                      width={3.8}
                      height={groundY - 10}
                      rx={1.5}
                      fill="#0b101c"
                      stroke="#64748b"
                      strokeWidth={0.65}
                    />
                  ))}
                </g>
              )}
            </g>
          );
        })()}

        {/* ============ SCENE 2: FAMILY_FATE (EXACT 3 RECURRING SILHOUETTES) ============ */}
        {sceneType === 'family_fate' && (
          <g>
            {/* Outcome-specific backdrop props */}
            {outcome === 'field' && (
              <g>
                {/* Warm sunrise glow */}
                <circle cx={365} cy={38} r={24} fill={rimColor} opacity={0.22} />
                <circle cx={365} cy={38} r={10} fill={rimColor} opacity={0.55} />
                {/* Gently swaying green rice stalks */}
                {Array.from({ length: 18 }).map((_, i) => {
                  const rx = 20 + i * 24;
                  const h = 18 + (phase(i) * 14);
                  return (
                    <g key={i} className="sil-crop-sway" style={{ animationDelay: `${(phase(i) * 1.4).toFixed(2)}s` }}>
                      <path
                        d={`M${rx},${groundY} Q${rx - 4},${groundY - h * 0.6} ${rx + 2},${groundY - h}`}
                        fill="none"
                        stroke={isArchival ? '#a8a29e' : '#34d399'}
                        strokeWidth={2.2}
                        strokeLinecap="round"
                        opacity={0.7}
                      />
                    </g>
                  );
                })}
              </g>
            )}

            {outcome === 'office' && (
              <g>
                {/* Distant Sector V tower silhouettes with blinking windows */}
                {[
                  { x: 40, w: 46, h: 66 },
                  { x: 96, w: 38, h: 52 },
                  { x: 320, w: 54, h: 74 },
                  { x: 382, w: 42, h: 56 },
                ].map((b, bi) => (
                  <g key={bi}>
                    <rect
                      x={b.x}
                      y={groundY - b.h}
                      width={b.w}
                      height={b.h}
                      fill="#0f172a"
                      stroke={rimColor}
                      strokeOpacity={0.2}
                    />
                    {Array.from({ length: 3 }).map((__, wi) => (
                      <rect
                        key={wi}
                        x={b.x + 8 + wi * 11}
                        y={groundY - b.h + 14}
                        width={5}
                        height={5}
                        fill={rimColor}
                        className="sil-window-blink"
                        style={{ animationDelay: `${(bi * 0.7 + wi * 0.5).toFixed(2)}s` }}
                      />
                    ))}
                  </g>
                ))}
                {/* Glowing desk & laptop */}
                <rect x={160} y={groundY - 18} width={140} height={4} rx={1} fill="#334155" />
                <polygon
                  points={`248,${groundY - 18} 268,${groundY - 18} 274,${groundY - 30} 252,${groundY - 30}`}
                  fill={rimColor}
                  opacity={0.85}
                />
                <ellipse cx={260} cy={groundY - 32} rx={22} ry={12} fill={rimColor} opacity={0.18} />
              </g>
            )}

            {outcome === 'factory_gate' && (
              <g>
                {/* Closed plant shutter & chimney */}
                <rect x={286} y={groundY - 56} width={118} height={56} fill="#111827" stroke="#475569" strokeWidth={1} />
                <rect x={368} y={groundY - 82} width={14} height={28} fill="#111827" stroke="#475569" strokeWidth={0.8} />
                {/* Shutter slats */}
                {Array.from({ length: 5 }).map((_, i) => (
                  <line
                    key={i}
                    x1={302}
                    y1={groundY - 38 + i * 8}
                    x2={388}
                    y2={groundY - 38 + i * 8}
                    stroke="#475569"
                    strokeWidth={1.2}
                  />
                ))}
                {/* Slow drifting chimney smoke */}
                {[0, 1.2, 2.4].map((d) => (
                  <circle
                    key={d}
                    cx={375}
                    cy={groundY - 86}
                    r={6.5}
                    fill="#94a3b8"
                    className="sil-smoke-drift"
                    style={{ animationDelay: `${d}s` }}
                  />
                ))}
              </g>
            )}

            {/* Exact 3 recurring silhouettes: Adult 1, Adult 2, Youth */}
            <EditorialPerson
              variant={0}
              x={outcome === 'factory_gate' ? 148 : 178}
              y={groundY}
              scale={1.06}
              fill={fgColor}
              rim={rimColor}
              className="sil-breathe"
              style={{ animationDelay: '0s' }}
            />
            <EditorialPerson
              variant={1}
              x={outcome === 'factory_gate' ? 186 : 216}
              y={groundY}
              scale={1.0}
              fill={fgColor}
              rim={rimColor}
              hollow={outcome === 'loss'}
              className="sil-breathe"
              style={{ animationDelay: '0.55s' }}
            />
            <EditorialPerson
              variant={2}
              x={outcome === 'factory_gate' ? 222 : 254}
              y={groundY}
              scale={0.95}
              fill={fgColor}
              rim={rimColor}
              className="sil-breathe"
              style={{ animationDelay: '1.1s' }}
            />

            {outcome === 'loss' && era && (
              <g>
                <text
                  x={216}
                  y={groundY - 56}
                  textAnchor="middle"
                  fill={rimColor}
                  fontSize="10"
                  fontFamily="monospace"
                  fontWeight="700"
                  opacity={0.85}
                >
                  {era}
                </text>
              </g>
            )}
          </g>
        )}

        {/* ============ SCENE 3: BORDER_CROSSING ============ */}
        {sceneType === 'border_crossing' && (() => {
          const isOpen = outcome === 'field' || outcome === 'office' || outcome === 'disperse';
          const gateColor = isOpen ? '#22c55e' : '#ef4444';
          return (
            <g>
              {/* Dotted glowing border gate */}
              <line
                x1={230}
                y1={12}
                x2={230}
                y2={groundY}
                stroke={gateColor}
                strokeWidth={3}
                strokeDasharray="6 6"
                className="fork-dash-flow"
              />
              <circle cx={230} cy={24} r={10} fill={gateColor} opacity={0.25} className="fork-pulse-ring" />
              <text x={230} y={28} textAnchor="middle" fill={gateColor} fontSize="8.5" fontFamily="monospace" fontWeight="800">
                {isOpen ? 'OPEN' : 'RESTRICTED'}
              </text>

              {/* Moving families with bundles */}
              <g style={{ transform: `translateX(${(isOpen ? 92 : 18) * p}px)`, transition: 'transform 800ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
                <EditorialPerson variant={0} x={82} y={groundY} scale={1.0} fill={fgColor} rim={rimColor} withBundle className="sil-walk-bob" />
                <EditorialPerson variant={1} x={118} y={groundY} scale={0.96} fill={fgColor} rim={rimColor} withBundle className="sil-walk-bob" style={{ animationDelay: '0.28s' }} />
                <EditorialPerson variant={2} x={148} y={groundY} scale={0.86} fill={fgColor} rim={rimColor} className="sil-walk-bob" style={{ animationDelay: '0.52s' }} />
              </g>

              {/* Restricted barrier arm */}
              {!isOpen && (
                <rect x={222} y={groundY - 28} width={58} height={5} rx={2} fill="#ef4444" stroke="#090d16" strokeWidth={1} />
              )}
            </g>
          );
        })()}

        {/* ============ SCENE 4: FACTORY_EXIT (SINGUR) ============ */}
        {sceneType === 'factory_exit' && (
          <g>
            {/* Factory silhouette */}
            <rect x={76} y={groundY - 58} width={112} height={58} fill="#111827" stroke={rimColor} strokeOpacity={0.45} strokeWidth={1} />
            <polygon points={`76,${groundY - 58} 104,${groundY - 74} 104,${groundY - 58} 132,${groundY - 74} 132,${groundY - 58}`} fill="#111827" stroke={rimColor} strokeOpacity={0.35} />
            <rect x={164} y={groundY - 84} width={14} height={28} fill="#111827" />
            {[0, 1.3].map((d) => (
              <circle key={d} cx={171} cy={groundY - 88} r={6} fill="#94a3b8" className="sil-smoke-drift" style={{ animationDelay: `${d}s` }} />
            ))}
            {/* Banner line */}
            <line x1={232} y1={18} x2={232} y2={groundY} stroke={rimColor} strokeWidth={2} strokeDasharray="5 5" opacity={0.65} />
            {/* Compact car silhouette sliding outward */}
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
            <text x={132} y={groundY + 14} textAnchor="middle" fill={rimColor} fontSize="8.5" fontFamily="monospace" fontWeight="700">
              SINGUR PLANT
            </text>
            <text x={358} y={groundY + 14} textAnchor="middle" fill="#fda4af" fontSize="8.5" fontFamily="monospace" fontWeight="700">
              WEST → SANAND
            </text>
          </g>
        )}

        {/* ============ SCENE 5: FREIGHT_EQUALIZATION ============ */}
        {sceneType === 'freight_equalization' && (
          <g>
            {/* Dimmed eastern mine / shaft on right */}
            <polygon points={`368,${groundY} 404,${groundY - 62} 440,${groundY}`} fill="#111827" stroke="#475569" strokeWidth={1} />
            <rect x={392} y={groundY - 24} width={24} height={24} fill="#070b14" />
            <text x={404} y={groundY + 14} textAnchor="middle" fill="#fcd34d" fontSize="8.5" fontFamily="monospace" fontWeight="700">
              EASTERN MINE
            </text>
            <text x={68} y={groundY + 14} textAnchor="middle" fill="#93c5fd" fontSize="8.5" fontFamily="monospace" fontWeight="700">
              WEST / SOUTH
            </text>
            {/* Rail line */}
            <line x1={18} y1={groundY - 2} x2={442} y2={groundY - 2} stroke="#475569" strokeWidth={2.5} />
            {/* Silhouette freight train hauling coal/steel OUT westward */}
            <g className="sil-train-glide">
              {/* Engine */}
              <rect x={286} y={groundY - 24} width={40} height={19} rx={2} fill={fgColor} stroke={rimColor} strokeWidth={1.1} />
              <rect x={292} y={groundY - 32} width={8} height={8} fill={rimColor} />
              <circle cx={294} cy={groundY - 4} r={3.5} fill="#64748b" />
              <circle cx={316} cy={groundY - 4} r={3.5} fill="#64748b" />
              {/* Coal / steel hopper cars */}
              {[334, 378, 422].map((cx, idx) => (
                <g key={cx}>
                  <rect x={cx} y={groundY - 19} width={36} height={14} rx={1.5} fill="#111827" stroke={rimColor} strokeOpacity={0.75} />
                  <polygon points={`${cx + 4},${groundY - 19} ${cx + 18},${groundY - 29} ${cx + 32},${groundY - 19}`} fill="#334155" />
                  <circle cx={cx + 8} cy={groundY - 4} r={3} fill="#64748b" />
                  <circle cx={cx + 28} cy={groundY - 4} r={3} fill="#64748b" />
                  <circle cx={cx + 18} cy={groundY - 34} r={4} fill={rimColor} opacity={0.18} style={{ animationDelay: `${idx * 0.4}s` }} />
                </g>
              ))}
            </g>
            {/* Tiny drifting factory silhouette */}
            <g className="fork-factory-drift">
              <rect x={346} y={28} width={22} height={14} rx={1.5} fill={rimColor} opacity={0.85} />
              <rect x={350} y={21} width={5} height={7} fill={rimColor} />
              <rect x={359} y={23} width={4} height={5} fill={rimColor} />
            </g>
          </g>
        )}

        {/* ============ SCENE 6: JYOTI_BASU_1996 ============ */}
        {sceneType === 'jyoti_basu_1996' && (
          <g>
            {/* Warm alternate glow pulsing on WHAT IF side */}
            <circle cx={292} cy={groundY - 48} r={48} fill="#60a5fa" opacity={0.14} />
            {/* Minimalist Parliament dome */}
            <path d={`M156,${groundY} L156,${groundY - 36} Q230,${groundY - 94} 304,${groundY - 36} L304,${groundY} Z`} fill="#111827" stroke={rimColor} strokeOpacity={0.55} strokeWidth={1.1} />
            {/* Pillars */}
            {[178, 200, 260, 282].map((px) => (
              <line key={px} x1={px} y1={groundY - 34} x2={px} y2={groundY} stroke="#475569" strokeWidth={2.5} />
            ))}
            {/* Tall door slowly shutting */}
            <rect
              x={216}
              y={groundY - 38}
              width={28}
              height={38}
              fill="#60a5fa"
              opacity={0.35 + (1 - p) * 0.35}
            />
            <rect
              x={216}
              y={groundY - 38}
              width={Math.max(4, 26 * p)}
              height={38}
              fill="#070b14"
              stroke={rimColor}
              strokeWidth={0.9}
              style={{ transition: 'width 900ms cubic-bezier(0.22, 1, 0.36, 1)' }}
            />
            {/* Lone editorial silhouette standing before the dome */}
            <EditorialPerson variant={0} x={118} y={groundY} scale={1.06} fill={fgColor} rim={rimColor} className="sil-breathe" />
            <text x={358} y={36} fill="#93c5fd" fontSize="8.5" fontFamily="monospace" fontWeight="700">
              WHAT IF: PM IN DELHI
            </text>
            <text x={358} y={50} fill="#fca5a5" fontSize="8.5" fontFamily="monospace" fontWeight="700">
              HISTORICAL: REJECTED
            </text>
          </g>
        )}

        {/* ============ SCENE 7: JANGALMAHAL_RAIL_2010 (STRICTLY NON-GRAPHIC) ============ */}
        {sceneType === 'jangalmahal_rail_2010' && (
          <g>
            {/* Moody dusk forest silhouettes */}
            {[28, 62, 98, 134, 336, 372, 408, 438].map((tx, i) => {
              const th = 38 + (phase(i) * 28);
              return (
                <polygon
                  key={tx}
                  points={`${tx - 16},${groundY} ${tx},${groundY - th} ${tx + 16},${groundY}`}
                  fill="#0b1120"
                  opacity={0.8}
                />
              );
            })}
            {/* Station lamps flickering out one by one */}
            {[112, 198, 286, 358].map((lx, i) => (
              <g key={lx} className="sil-lamp-out" style={{ animationDelay: `${i * 0.55}s` }}>
                <line x1={lx} y1={groundY} x2={lx} y2={groundY - 40} stroke="#334155" strokeWidth={1.6} />
                <circle cx={lx} cy={groundY - 40} r={9} fill="#fde68a" opacity={0.18} />
                <circle cx={lx} cy={groundY - 40} r={2.5} fill="#fde68a" />
              </g>
            ))}
            {/* Intact rail corridor + dimmed right section */}
            <line x1={18} y1={groundY - 2} x2={224} y2={groundY - 2} stroke="#64748b" strokeWidth={3} />
            <line x1={266} y1={groundY - 2} x2={442} y2={groundY - 2} stroke="#475569" strokeWidth={3} opacity={0.5} />
            {/* Non-graphic pulsing red break gap */}
            <circle cx={245} cy={groundY - 2} r={14} fill="none" stroke="#ef4444" strokeWidth={2} className="fork-pulse-ring" />
            <line x1={245} y1={groundY - 24} x2={245} y2={groundY + 6} stroke="#ef4444" strokeWidth={2.6} strokeDasharray="4 4" className="fork-break-pulse" />
            {/* Gliding locomotive silhouette slowing before the gap */}
            <g style={{ transform: `translateX(${Math.min(130, 128 * p)}px)`, transition: 'transform 1100ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
              <rect x={44} y={groundY - 24} width={44} height={19} rx={2} fill={fgColor} stroke="#94a3b8" strokeWidth={1} />
              <rect x={76} y={groundY - 30} width={7} height={6} fill="#94a3b8" />
              <circle cx={56} cy={groundY - 4} r={3.5} fill="#475569" />
              <circle cx={78} cy={groundY - 4} r={3.5} fill="#475569" />
            </g>
            <text x={110} y={groundY + 14} textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="monospace" fontWeight="700">
              KHEMASULI
            </text>
            <text x={358} y={groundY + 14} textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace" fontWeight="700">
              SARDIHA
            </text>
          </g>
        )}

        {/* Film grain + subtle vignette overlay */}
        <rect x={0} y={0} width={W} height={H} filter={`url(#grain_${uid})`} pointerEvents="none" />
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
