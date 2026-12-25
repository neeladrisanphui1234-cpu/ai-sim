import { useId } from 'react';
import { X } from 'lucide-react';
import { DataSlideSpec } from '../types/episode';
import { clamp01, easeOutBack, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface DataSlideOverlayProps {
  slide: DataSlideSpec;
  eraLabel?: string;
  shotProgress?: number;
  shotElapsedSec?: number;
  onClose?: () => void;
}

/**
 * Full-screen deep-navy (#0f172a) interstitial data slide styled for effortless
 * readability when alternating between bright 3D world shots and bold data beats.
 * Every bar width, line draw strokeDashoffset, dot highlight, and timeline pin
 * interpolates deterministically from shotProgress (0..1).
 */
export function DataSlideOverlay({
  slide,
  eraLabel,
  shotProgress,
  onClose,
}: DataSlideOverlayProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const p = clamp01(shotProgress ?? 1);
  const fadeIn = easeOutCubic(remap(p, 0.0, 0.1));

  return (
    <div
      className="fixed inset-0 z-[25] flex flex-col justify-between bg-[#05080f] text-slate-50 px-8 py-10 md:px-16 md:py-12 overflow-hidden"
      role="region"
      aria-label={`Data Slide: ${slide.title}`}
      style={{
        opacity: fadeIn,
        backgroundImage:
          'radial-gradient(ellipse 72% 62% at 50% 42%, rgba(11, 18, 32, 0.92) 0%, rgba(5, 8, 15, 0.98) 80%), linear-gradient(rgba(148, 163, 184, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.05) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 48px 48px, 48px 48px',
      }}
    >
      {/* Top shot progress hairline driven by shotProgress */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-white/10">
        <div
          className="h-full w-full origin-left bg-gradient-to-r from-[#facc15] via-sky-400 to-emerald-400"
          style={{ transform: `scaleX(${p.toFixed(4)})` }}
        />
      </div>

      {/* Header */}
      <div className="max-w-6xl w-full mx-auto flex items-start justify-between gap-6">
        <div className="space-y-2">
          {eraLabel && (
            <div className="inline-flex items-center gap-2 rounded-[4px] border border-[#facc15]/35 bg-[#facc15]/12 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#facc15]">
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
          const gridT = easeOutCubic(remap(p, 0.08, 0.72));
          const shownActive = Math.round(active * gridT);
          const shownPct = Math.round(pct * gridT);

          return (
            <div className="w-full flex flex-col lg:flex-row items-center gap-10 md:gap-14">
              <div className="shrink-0 text-center lg:text-left space-y-2">
                <div
                  className="font-[var(--font-display)] text-7xl md:text-8xl font-black tracking-tight tabular-nums leading-none"
                  style={{ color: accent }}
                >
                  {shownPct}%
                </div>
                <div className="font-mono text-sm uppercase tracking-[0.16em] text-slate-300">
                  {shownActive} of {total}
                </div>
              </div>

              <div
                className="grid gap-2 flex-1 max-w-3xl"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                aria-label={`${active} highlighted out of ${total}`}
              >
                {Array.from({ length: total }).map((_, idx) => {
                  const isTargetLit = idx < active;
                  const cellThreshold = (idx / Math.max(1, active)) * 0.86;
                  const cellLit = isTargetLit
                    ? easeOutCubic(remap(gridT, cellThreshold, cellThreshold + 0.14))
                    : 0;
                  if (isPerson) {
                    return (
                      <svg
                        key={idx}
                        viewBox="0 0 18 22"
                        className="w-full h-auto"
                        style={{
                          opacity: isTargetLit ? lerp(0.22, 1, cellLit) : 0.22,
                          transform: `scale(${lerp(0.92, 1, cellLit).toFixed(4)})`,
                        }}
                      >
                        <circle cx={9} cy={5} r={3.5} fill={cellLit > 0.2 ? accent : '#475569'} />
                        <path
                          d="M3,21 C3,14 5,10 9,10 C13,10 15,14 15,21 Z"
                          fill={cellLit > 0.2 ? accent : '#475569'}
                        />
                      </svg>
                    );
                  }
                  return (
                    <div
                      key={idx}
                      className="aspect-square rounded-[4px]"
                      style={{
                        backgroundColor: cellLit > 0.2 ? accent : '#1e293b',
                        border: cellLit > 0.2 ? `1px solid ${accent}` : '1px solid #334155',
                        opacity: isTargetLit ? lerp(0.5, 1, cellLit) : 0.5,
                        transform: `scale(${lerp(0.9, 1, cellLit).toFixed(4)})`,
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
          const ys = pts.map((pt) => pt.y).concat(slide.dangerY);
          const minY = Math.min(0, Math.floor(Math.min(...ys) * 0.9));
          const maxY = Math.max(10, Math.ceil(Math.max(...ys) * 1.12));
          const rangeY = Math.max(1, maxY - minY);
          const xAt = (i: number) => padL + (i / Math.max(1, pts.length - 1)) * plotW;
          const yAt = (v: number) => padT + plotH - ((v - minY) / rangeY) * plotH;
          const lineD = pts
            .map((pt, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(pt.y).toFixed(1)}`)
            .join(' ');
          const areaD = `${lineD} L${xAt(pts.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} L${padL},${(padT + plotH).toFixed(1)} Z`;

          // Exact cumulative polyline length for deterministic strokeDashoffset draw
          let totalLen = 0;
          const segCumLen: number[] = [0];
          for (let i = 1; i < pts.length; i++) {
            const dx = xAt(i) - xAt(i - 1);
            const dy = yAt(pts[i].y) - yAt(pts[i - 1].y);
            totalLen += Math.hypot(dx, dy);
            segCumLen.push(totalLen);
          }
          const safeLen = Math.max(1, totalLen);

          const lineT = easeOutCubic(remap(p, 0.08, 0.68));
          const areaAlpha = easeOutCubic(remap(p, 0.22, 0.74));
          const dangerAlpha = easeOutCubic(remap(p, 0.04, 0.22));
          const dashOffset = safeLen * (1 - lineT);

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
                <g style={{ opacity: dangerAlpha }}>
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
                </g>

                {/* Area + clock-locked strokeDashoffset line draw */}
                <path d={areaD} fill={`url(#area_${uid})`} style={{ opacity: areaAlpha }} />
                <path
                  d={lineD}
                  fill="none"
                  stroke={strokeCol}
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={safeLen.toFixed(2)}
                  strokeDashoffset={dashOffset.toFixed(2)}
                />

                {/* Data points + X axis labels (dot highlights synchronized to stroke progress) */}
                {pts.map((pt, i) => {
                  const px = xAt(i);
                  const py = yAt(pt.y);
                  const isDanger = pt.y <= slide.dangerY;
                  const ptFrac = segCumLen[i] / safeLen;
                  const dotIn = easeOutBack(remap(lineT, ptFrac - 0.05, ptFrac + 0.08));
                  const dotAlpha = clamp01(remap(lineT, ptFrac - 0.05, ptFrac + 0.04));
                  const dotR = lerp(0, 6.5, dotIn);
                  const haloR = lerp(6.5, 13, clamp01(remap(lineT, ptFrac, ptFrac + 0.14)));
                  const haloAlpha = 1 - clamp01(remap(lineT, ptFrac + 0.04, ptFrac + 0.22));
                  const dotColor = isDanger ? '#ef4444' : strokeCol;
                  return (
                    <g key={`${pt.x}-${i}`}>
                      {dotAlpha > 0.05 && haloAlpha > 0.02 && (
                        <circle
                          cx={px}
                          cy={py}
                          r={haloR}
                          fill="none"
                          stroke={dotColor}
                          strokeWidth={2}
                          opacity={haloAlpha * 0.85}
                        />
                      )}
                      <circle
                        cx={px}
                        cy={py}
                        r={Math.max(0, dotR)}
                        fill={dotColor}
                        stroke="#0f172a"
                        strokeWidth={2.5}
                        opacity={dotAlpha}
                      />
                      <text
                        x={px}
                        y={py - 14}
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize="13"
                        fontFamily="monospace"
                        fontWeight="700"
                        opacity={dotAlpha}
                      >
                        {pt.y}{unit}
                      </text>
                      <text x={px} y={H - 20} textAnchor="middle" fill="#cbd5e1" fontSize="13.5" fontFamily="monospace" fontWeight="600">
                        {pt.x}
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
          const pinT = easeOutCubic(remap(p, 0.14, 0.38));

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
                {/* Vertical target deadline pin interpolated from shotProgress */}
                {slide.deadline !== undefined && (
                  <div
                    className="pointer-events-none absolute top-[-24px] bottom-[-12px] z-10 border-l-2 border-dashed border-rose-400 origin-top"
                    style={{
                      left: `calc(220px + (100% - 220px) * ${pctOf(slide.deadline) / 100})`,
                      opacity: pinT,
                      transform: `scaleY(${pinT.toFixed(4)})`,
                    }}
                  >
                    <span
                      className="absolute -top-5 -translate-x-1/2 whitespace-nowrap rounded bg-rose-500/20 border border-rose-400/60 px-2 py-0.5 font-mono text-[10px] font-bold text-rose-200"
                      style={{
                        opacity: pinT,
                        transform: `translateY(${lerp(-6, 0, pinT).toFixed(2)}px)`,
                      }}
                    >
                      {slide.deadlineLabel || `TARGET ${slide.deadline}`}
                    </span>
                  </div>
                )}

                {slide.bars.map((bar, i) => {
                  const leftPct = pctOf(Math.min(bar.start, bar.end));
                  const widthPct = Math.max(2, pctOf(Math.max(bar.start, bar.end)) - leftPct);
                  const col = bar.color || '#38bdf8';
                  const barStart = Math.min(0.45, 0.08 + i * 0.07);
                  const barT = easeOutCubic(remap(p, barStart, barStart + 0.44));
                  const curWidthPct = widthPct * barT;
                  const statusAlpha = clamp01(remap(barT, 0.65, 1.0));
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
                          className="absolute top-1 bottom-1 rounded-md flex items-center justify-end px-3"
                          style={{
                            left: `${leftPct}%`,
                            width: `${curWidthPct.toFixed(2)}%`,
                            backgroundColor: col,
                            boxShadow: `0 0 20px ${col}44`,
                          }}
                        >
                          {bar.statusText && (
                            <span
                              className="font-mono text-[11px] font-extrabold text-slate-950 whitespace-nowrap"
                              style={{ opacity: statusAlpha }}
                            >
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
              const barStart = Math.min(0.36, 0.08 + i * 0.06);
              const barT = easeOutCubic(remap(p, barStart, barStart + 0.48));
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
                      className="h-full rounded-md origin-left"
                      style={{
                        width: `${(pct * barT).toFixed(2)}%`,
                        backgroundColor: col,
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
