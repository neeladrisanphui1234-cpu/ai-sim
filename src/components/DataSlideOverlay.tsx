import { useId } from 'react';
import { X } from 'lucide-react';
import { DataSlideSpec } from '../types/episode';

interface DataSlideOverlayProps {
  slide: DataSlideSpec;
  eraLabel?: string;
  onClose?: () => void;
}

/**
 * Full-screen deep-navy (#0f172a) interstitial data slide styled for effortless
 * readability when alternating between bright 3D world shots and bold data beats.
 * Animations bind strictly to CSS `--shot-progress` & GPU transforms (zero rAF setState).
 */
export function DataSlideOverlay({ slide, eraLabel, onClose }: DataSlideOverlayProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  return (
    <div
      className="cutscene-crossfade fixed inset-0 z-[25] flex flex-col justify-between bg-[#0f172a] text-slate-50 px-8 py-10 md:px-16 md:py-12 overflow-hidden"
      role="region"
      aria-label={`Data Slide: ${slide.title}`}
      style={{
        backgroundImage:
          'linear-gradient(rgba(148, 163, 184, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.06) 1px, transparent 1px)',
        backgroundSize: '48px 48px',
      }}
    >
      {/* Top shot progress hairline driven by --shot-progress */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-slate-800/80">
        <div
          className="h-full w-full origin-left bg-gradient-to-r from-amber-300 via-sky-400 to-emerald-400"
          style={{ transform: 'scaleX(var(--shot-progress, 1))' }}
        />
      </div>

      {/* Header */}
      <div className="max-w-6xl w-full mx-auto flex items-start justify-between gap-6">
        <div className="space-y-2">
          {eraLabel && (
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/90 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300">
              {eraLabel}
            </div>
          )}
          <h2 className="font-[var(--font-display)] text-3xl md:text-5xl font-extrabold tracking-tight text-white leading-[1.08]">
            {slide.title}
          </h2>
          {slide.subtitle && (
            <p className="text-base md:text-lg text-slate-300 max-w-3xl leading-relaxed">
              {slide.subtitle}
            </p>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close data slide"
            className="p-2 rounded-lg border border-slate-700/80 bg-slate-900/80 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Main Template Stage */}
      <div className="max-w-6xl w-full mx-auto flex-1 flex items-center justify-center py-6">
        {slide.template === 'unit_grid' && (() => {
          const total = Math.max(10, Math.min(200, Math.round(slide.totalCount)));
          const active = Math.max(0, Math.min(total, Math.round(slide.highlightedCount)));
          const accent = slide.accentColor || '#f59e0b';
          const pct = Math.round((active / total) * 100);
          const cols = total <= 100 ? 20 : 25;
          const isPerson = slide.shape === 'person';

          return (
            <div className="w-full flex flex-col lg:flex-row items-center gap-10 md:gap-14">
              <div className="shrink-0 text-center lg:text-left space-y-2">
                <div
                  className="font-[var(--font-display)] text-7xl md:text-8xl font-black tracking-tight tabular-nums leading-none"
                  style={{ color: accent }}
                >
                  {pct}%
                </div>
                <div className="font-mono text-sm uppercase tracking-[0.16em] text-slate-300">
                  {active} of {total}
                </div>
              </div>

              <div
                className="grid gap-2 flex-1 max-w-3xl"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                aria-label={`${active} highlighted out of ${total}`}
              >
                {Array.from({ length: total }).map((_, idx) => {
                  const isLit = idx < active;
                  const delayMs = isLit ? Math.min(900, Math.round((idx / Math.max(1, active)) * 650)) : 0;
                  if (isPerson) {
                    return (
                      <svg
                        key={idx}
                        viewBox="0 0 18 22"
                        className="w-full h-auto transition-transform duration-300"
                        style={{
                          opacity: isLit ? 1 : 0.22,
                          transitionDelay: `${delayMs}ms`,
                        }}
                      >
                        <circle cx={9} cy={5} r={3.5} fill={isLit ? accent : '#475569'} />
                        <path
                          d="M3,21 C3,14 5,10 9,10 C13,10 15,14 15,21 Z"
                          fill={isLit ? accent : '#475569'}
                        />
                      </svg>
                    );
                  }
                  return (
                    <div
                      key={idx}
                      className="aspect-square rounded-[4px] transition-opacity duration-300"
                      style={{
                        backgroundColor: isLit ? accent : '#1e293b',
                        border: isLit ? `1px solid ${accent}` : '1px solid #334155',
                        opacity: isLit ? 1 : 0.5,
                        transitionDelay: `${delayMs}ms`,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          );
        })()}

        {slide.template === 'threshold_line' && (() => {
          const pts = slide.points;
          const W = 920;
          const H = 360;
          const padL = 72;
          const padR = 44;
          const padT = 36;
          const padB = 56;
          const plotW = W - padL - padR;
          const plotH = H - padT - padB;
          const ys = pts.map((p) => p.y).concat(slide.dangerY);
          const minY = Math.min(0, Math.floor(Math.min(...ys) * 0.9));
          const maxY = Math.max(10, Math.ceil(Math.max(...ys) * 1.12));
          const rangeY = Math.max(1, maxY - minY);
          const xAt = (i: number) => padL + (i / Math.max(1, pts.length - 1)) * plotW;
          const yAt = (v: number) => padT + plotH - ((v - minY) / rangeY) * plotH;
          const lineD = pts
            .map((p, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(p.y).toFixed(1)}`)
            .join(' ');
          const areaD = `${lineD} L${xAt(pts.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} L${padL},${(padT + plotH).toFixed(1)} Z`;
          const dangerYPos = yAt(slide.dangerY);
          const strokeCol = slide.color || '#38bdf8';
          const unit = slide.unit ?? '';

          return (
            <div className="w-full">
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto max-h-[54vh]">
                <defs>
                  <linearGradient id={`area_${uid}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={strokeCol} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={strokeCol} stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Horizontal subtle grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const val = Math.round(minY + rangeY * t);
                  const gy = yAt(val);
                  return (
                    <g key={t}>
                      <line x1={padL} y1={gy} x2={W - padR} y2={gy} stroke="#334155" strokeOpacity={0.5} strokeWidth={1} />
                      <text x={padL - 12} y={gy + 4} textAnchor="end" fill="#94a3b8" fontSize="13" fontFamily="monospace">
                        {val}{unit}
                      </text>
                    </g>
                  );
                })}

                {/* Dashed red horizontal danger threshold */}
                <line
                  x1={padL}
                  y1={dangerYPos}
                  x2={W - padR}
                  y2={dangerYPos}
                  stroke="#ef4444"
                  strokeWidth={2.5}
                  strokeDasharray="10 7"
                />
                <rect x={W - padR - 210} y={dangerYPos - 28} width={206} height={22} rx={4} fill="#450a0a" stroke="#ef4444" strokeWidth={1} />
                <text x={W - padR - 107} y={dangerYPos - 13} textAnchor="middle" fill="#fecaca" fontSize="11.5" fontFamily="monospace" fontWeight="700">
                  {slide.dangerLabel || `DANGER: ${slide.dangerY}${unit}`}
                </text>

                {/* Area + animated primary line */}
                <path d={areaD} fill={`url(#area_${uid})`} />
                <path
                  d={lineD}
                  fill="none"
                  stroke={strokeCol}
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="fork-svg-draw"
                  style={{ strokeDasharray: 1400 }}
                />

                {/* Data points + X axis labels */}
                {pts.map((p, i) => {
                  const px = xAt(i);
                  const py = yAt(p.y);
                  const isDanger = p.y <= slide.dangerY;
                  return (
                    <g key={`${p.x}-${i}`}>
                      <circle cx={px} cy={py} r={6.5} fill={isDanger ? '#ef4444' : strokeCol} stroke="#0f172a" strokeWidth={2.5} />
                      <text x={px} y={py - 14} textAnchor="middle" fill="#f8fafc" fontSize="13" fontFamily="monospace" fontWeight="700">
                        {p.y}{unit}
                      </text>
                      <text x={px} y={H - 20} textAnchor="middle" fill="#cbd5e1" fontSize="13.5" fontFamily="monospace" fontWeight="600">
                        {p.x}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div className="mt-2 font-mono text-xs uppercase tracking-[0.14em] text-slate-400 text-center">
                {slide.label}
              </div>
            </div>
          );
        })()}

        {slide.template === 'timeline_span' && (() => {
          const allStarts = slide.bars.map((b) => b.start);
          const allEnds = slide.bars.map((b) => b.end);
          if (slide.deadline !== undefined) {
            allStarts.push(slide.deadline);
            allEnds.push(slide.deadline);
          }
          const minY = slide.minYear ?? Math.floor(Math.min(...allStarts) / 5) * 5;
          const maxY = slide.maxYear ?? Math.ceil(Math.max(...allEnds) / 5) * 5;
          const span = Math.max(1, maxY - minY);
          const pctOf = (yr: number) => Math.max(0, Math.min(100, ((yr - minY) / span) * 100));

          return (
            <div className="w-full space-y-5">
              {/* Year axis */}
              <div className="flex items-center justify-between font-mono text-xs text-slate-400 pl-[180px] md:pl-[220px]">
                <span>{minY}</span>
                <span>{Math.round(minY + span * 0.25)}</span>
                <span>{Math.round(minY + span * 0.5)}</span>
                <span>{Math.round(minY + span * 0.75)}</span>
                <span>{maxY}</span>
              </div>

              <div className="relative space-y-4">
                {/* Vertical target deadline line */}
                {slide.deadline !== undefined && (
                  <div
                    className="pointer-events-none absolute top-[-24px] bottom-[-12px] z-10 border-l-2 border-dashed border-rose-400"
                    style={{
                      left: `calc(220px + (100% - 220px) * ${pctOf(slide.deadline) / 100})`,
                    }}
                  >
                    <span className="absolute -top-5 -translate-x-1/2 whitespace-nowrap rounded bg-rose-500/20 border border-rose-400/60 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-200">
                      {slide.deadlineLabel || `TARGET ${slide.deadline}`}
                    </span>
                  </div>
                )}

                {slide.bars.map((bar, i) => {
                  const leftPct = pctOf(Math.min(bar.start, bar.end));
                  const widthPct = Math.max(2, pctOf(Math.max(bar.start, bar.end)) - leftPct);
                  const col = bar.color || '#38bdf8';
                  return (
                    <div key={`${bar.label}-${i}`} className="flex items-center gap-4">
                      <div className="w-[164px] md:w-[204px] shrink-0 text-right pr-2">
                        <div className="font-[var(--font-display)] text-sm md:text-base font-bold text-white leading-tight">
                          {bar.label}
                        </div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {bar.start}–{bar.end}
                        </div>
                      </div>
                      <div className="relative flex-1 h-10 rounded-lg bg-slate-900/90 border border-slate-800 overflow-hidden">
                        <div
                          className="absolute top-1 bottom-1 rounded-md flex items-center justify-end px-3 transition-all duration-700 ease-out"
                          style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                            backgroundColor: col,
                            boxShadow: `0 0 20px ${col}44`,
                          }}
                        >
                          {bar.statusText && (
                            <span className="font-mono text-[11px] font-extrabold text-slate-950 whitespace-nowrap">
                              {bar.statusText}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {slide.template === 'compare_bars' && (
          <div className="w-full max-w-4xl space-y-5">
            {slide.bars.map((bar, i) => {
              const maxVal = bar.max ?? Math.max(100, ...slide.bars.map((b) => b.value));
              const pct = Math.max(2, Math.min(100, (bar.value / Math.max(1, maxVal)) * 100));
              const col = bar.color || '#38bdf8';
              return (
                <div key={`${bar.label}-${i}`} className="space-y-2">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-[var(--font-display)] text-lg md:text-xl font-bold text-white whitespace-nowrap">
                      {bar.label}
                    </span>
                    <span className="font-mono text-base md:text-lg font-extrabold text-slate-100 tabular-nums whitespace-nowrap">
                      {bar.rightLabel || bar.value}
                    </span>
                  </div>
                  <div className="h-7 w-full rounded-lg bg-slate-900/95 border border-slate-800 overflow-hidden p-0.5">
                    <div
                      className="h-full rounded-md origin-left transition-transform duration-700 ease-out"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: col,
                        transform: 'scaleX(var(--shot-progress, 1))',
                        boxShadow: `0 0 24px ${col}44`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Caption */}
      <div className="max-w-6xl w-full mx-auto min-h-[24px]">
        {slide.caption && (
          <p className="text-sm md:text-base font-medium text-slate-300 border-l-2 border-amber-400 pl-3">
            {slide.caption}
          </p>
        )}
      </div>
    </div>
  );
}
