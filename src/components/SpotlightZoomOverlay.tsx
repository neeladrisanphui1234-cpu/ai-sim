import { RefObject } from 'react';
import { BookOpen, Coins, Factory, Shield, TrendingUp, Wheat, X } from 'lucide-react';
import { computeFinalAverage, ModelLane, SpotlightMetric } from '../types/episode';
import { useRegion } from '../regions/RegionContext';

interface SpotlightZoomOverlayProps {
  metric: SpotlightMetric;
  models: ModelLane[];
  eras: string[];
  eraIndex: number;
  isTurnZero?: boolean;
  progress?: number;
  progressBarRef?: RefObject<HTMLDivElement | null>;
  onClose?: () => void;
}

const METRIC_META = {
  economy: { key: 'econ', Icon: Coins },
  food: { key: 'food', Icon: Wheat },
  industry: { key: 'ind', Icon: Factory },
  stability: { key: 'stab', Icon: Shield },
  literacy: { key: 'lit', Icon: BookOpen },
} as const;

export function SpotlightZoomOverlay({
  metric,
  models,
  eras,
  eraIndex,
  isTurnZero = false,
  progress,
  progressBarRef,
  onClose,
}: SpotlightZoomOverlayProps) {
  const { region } = useRegion();
  const isSparkline = metric === 'sparkline';
  const meta = !isSparkline ? METRIC_META[metric] : null;
  const label = isSparkline
    ? 'Race Trajectory'
    : region.metricLabels[meta!.key];
  const Icon = isSparkline ? TrendingUp : meta!.Icon;

  const realModel = models.find((m) => m.id === 'real');
  const realEra = isTurnZero
    ? region.startingBaseline
    : realModel
      ? (realModel.eras[eraIndex] ?? realModel.eras[0])
      : null;

  const baselineAvg = region.startingBaseline.avg;
  const totalPts = eras.length + 1;
  const activePointIdx = isTurnZero ? 0 : eraIndex + 1;
  const fallbackPct =
    typeof progress === 'number' && Number.isFinite(progress)
      ? Math.max(0, Math.min(1, progress))
      : 1;

  return (
    <div
      className="fixed inset-0 z-35 flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px] transition-opacity duration-300 pointer-events-none"
      role="region"
      aria-label={`Spotlight Focus: ${label}`}
    >
      <div className="spotlight-pop pointer-events-auto relative w-[min(760px,92vw)] overflow-hidden rounded-2xl border border-amber-400/55 bg-[#0b101d]/92 px-7 py-6 shadow-[0_0_60px_rgba(251,191,36,0.18)]">
        {/* Thin shot progress bar synced to audio.currentTime via DOM ref */}
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-white/10">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-gradient-to-r from-amber-300 via-amber-400 to-sky-400"
            style={{
              transform: progressBarRef
                ? 'scaleX(var(--shot-progress, 0))'
                : `scaleX(${fallbackPct})`,
            }}
          />
        </div>
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-amber-400/18 border border-amber-400/50 text-amber-300">
              <Icon className="w-5 h-5" />
            </span>
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300/90">
                Spotlight Focus · {isTurnZero ? `${region.startingBaseline.label} T0` : (eras[eraIndex] ?? '')}
              </div>
              <h3 className="font-[var(--font-display)] text-xl md:text-2xl font-extrabold text-white tracking-tight">
                {label}
              </h3>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Spotlight Zoom"
              className="p-1.5 rounded-lg border border-slate-700/70 bg-slate-900/70 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {isSparkline ? (
          <div className="space-y-3">
            <div className="w-full h-44 rounded-xl bg-[#070b14] border border-slate-800 px-4 py-3">
              <svg viewBox="0 0 680 140" className="w-full h-full overflow-visible">
                {[30, 50, 75, 100].map((v) => {
                  const y = 128 - ((v - 20) / 80) * 116;
                  return (
                    <g key={v}>
                      <line
                        x1={24}
                        y1={y}
                        x2={644}
                        y2={y}
                        stroke="rgba(148,163,184,0.14)"
                        strokeDasharray="3 4"
                      />
                      <text x={0} y={y + 3} fill="#64748b" fontSize="9" fontFamily="monospace">
                        {v}
                      </text>
                    </g>
                  );
                })}
                {models.map((m) => {
                  const isReal = m.id === 'real';
                  const pts = [
                    baselineAvg,
                    ...eras.map((_, i) => computeFinalAverage(m.eras[i] ?? m.eras[0])),
                  ].slice(0, activePointIdx + 1);
                  const xFor = (i: number) => 30 + (i / Math.max(1, totalPts - 1)) * 610;
                  const yFor = (val: number) =>
                    128 - ((Math.max(20, Math.min(100, val)) - 20) / 80) * 116;
                  const d = pts
                    .map((val, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)},${yFor(val).toFixed(1)}`)
                    .join(' ');
                  const lastVal = pts[pts.length - 1] ?? baselineAvg;
                  const lx = xFor(activePointIdx);
                  const ly = yFor(lastVal);
                  return (
                    <g key={m.id}>
                      {pts.length > 1 && (
                        <path
                          d={d}
                          fill="none"
                          stroke={m.color}
                          strokeWidth={isReal ? 2.6 : 3.4}
                          strokeDasharray={isReal ? '7 5' : undefined}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}
                      <circle cx={lx} cy={ly} r={isReal ? 4.5 : 5.5} fill={m.color} stroke="#070b14" strokeWidth="1.5" />
                      <text
                        x={Math.min(620, lx + 9)}
                        y={ly + 3}
                        fill={m.color}
                        fontSize="10"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {isReal ? 'Real (Est.)' : m.name} {lastVal.toFixed(1)}
                      </text>
                    </g>
                  );
                })}
                <circle
                  cx={30}
                  cy={128 - ((baselineAvg - 20) / 80) * 116}
                  r="4.5"
                  fill="#f8fafc"
                  stroke="#070b14"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1">
              <span className="text-slate-200 font-bold">{region.startingBaseline.label} (T0)</span>
              {eras.map((e, i) => (
                <span key={e} className={i === eraIndex && !isTurnZero ? 'text-amber-300 font-bold' : ''}>
                  {e.split('–')[1] ?? e}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {models.map((m) => {
              const e = isTurnZero
                ? region.startingBaseline
                : (m.eras[eraIndex] ?? m.eras[0]);
              const val = e[meta!.key];
              const refVal = realEra ? realEra[meta!.key] : null;
              const diff = refVal !== null && m.id !== 'real' ? val - refVal : null;
              const isReal = m.id === 'real';
              return (
                <div key={m.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: m.color }}
                      />
                      <span className="font-[var(--font-display)] font-bold text-slate-100">
                        {isReal ? 'Real History (Est.)' : m.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      {diff !== null && (
                        <span
                          className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                            diff > 0
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : diff < 0
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-slate-700/60 text-slate-300'
                          }`}
                        >
                          {diff > 0 ? '+' : ''}
                          {diff} vs Real
                        </span>
                      )}
                      <span className="text-lg font-extrabold text-white">{val}</span>
                    </div>
                  </div>
                  <div className="h-4 w-full rounded-full bg-slate-800/90 overflow-hidden border border-slate-700/60">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${Math.min(100, Math.max(0, val))}%`,
                        backgroundColor: m.color,
                        boxShadow: isReal ? undefined : `0 0 14px ${m.color}88`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
