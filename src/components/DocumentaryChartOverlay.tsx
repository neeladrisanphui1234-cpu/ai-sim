import {
  BarChart3,
  BookOpen,
  Coins,
  Factory,
  GitCompareArrows,
  Shield,
  TrendingUp,
  Wheat,
  X,
} from 'lucide-react';
import { DocumentaryChartType, ModelLane } from '../types/episode';
import { useRegion } from '../regions/RegionContext';

interface DocumentaryChartOverlayProps {
  chartType: DocumentaryChartType;
  models: ModelLane[];
  eras: string[];
  eraIndex: number;
  contextCaption?: string | null;
  onSelectChartType: (type: DocumentaryChartType) => void;
  onClose: () => void;
}

interface BudgetSegment {
  label: string;
  pct: number;
  color: string;
}

const BUDGET_PALETTE: Record<string, string> = {
  food: '#22c55e',
  agri: '#22c55e',
  grain: '#22c55e',
  ind: '#f59e0b',
  industry: '#f59e0b',
  steel: '#f59e0b',
  infra: '#38bdf8',
  tech: '#38bdf8',
  edu: '#a78bfa',
  health: '#2dd4bf',
  sec: '#ef4444',
  security: '#ef4444',
  defense: '#ef4444',
  border: '#ef4444',
};

function expandBudgetLabel(raw: string): string {
  const trimmed = raw.trim();
  const key = trimmed.toLowerCase();
  if (key === 'econ') return 'Economy';
  if (key === 'ind') return 'Industry';
  if (key === 'stab') return 'Stability';
  if (key === 'lit') return 'Literacy';
  if (key === 'edu') return 'Education';
  if (key === 'sec') return 'Security';
  if (key === 'agri') return 'Agriculture';
  return trimmed;
}

function getSegmentColor(label: string, idx: number): string {
  const lower = label.toLowerCase();
  for (const [key, hex] of Object.entries(BUDGET_PALETTE)) {
    if (lower.includes(key)) return hex;
  }
  const fallback = ['#38bdf8', '#22c55e', '#f59e0b', '#ef4444', '#a78bfa'];
  return fallback[idx % fallback.length];
}

function parseBudgetSegments(budgetStr: string): BudgetSegment[] {
  const parts = budgetStr
    .split(/[|,;/]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const parsed: BudgetSegment[] = [];
  parts.forEach((part, idx) => {
    const match = part.match(/^(.*?)\s*(\d+(?:\.\d+)?)%?$/);
    if (match) {
      const rawLabel = match[1].replace(/[:\-]+$/, '').trim() || `Item ${idx + 1}`;
      const label = expandBudgetLabel(rawLabel);
      const pct = Math.max(0, Math.min(100, Number(match[2])));
      parsed.push({
        label,
        pct,
        color: getSegmentColor(label, idx),
      });
    }
  });

  if (parsed.length === 0) {
    return [{ label: budgetStr || 'Balanced', pct: 100, color: '#64748b' }];
  }

  const total = parsed.reduce((s, p) => s + p.pct, 0) || 1;
  return parsed.map((p) => ({
    ...p,
    pct: Math.round((p.pct / total) * 100),
  }));
}

const COMPARE_METRICS = [
  { key: 'econ', label: 'Economy', Icon: Coins },
  { key: 'food', label: 'Food', Icon: Wheat },
  { key: 'ind', label: 'Industry', Icon: Factory },
  { key: 'stab', label: 'Stability', Icon: Shield },
  { key: 'lit', label: 'Literacy', Icon: BookOpen },
] as const;

function buildActiveEraSummary(models: ModelLane[], eraIndex: number, eraLabel: string): string {
  const crisisModel = models.find((m) => (m.eras[eraIndex] ?? m.eras[0])?.status === 'Crisis');
  if (crisisModel) {
    const e = crisisModel.eras[eraIndex] ?? crisisModel.eras[0];
    return `${eraLabel}: ${crisisModel.name} hits Crisis (${e.decision}) — ${e.crisis}`;
  }
  const scored = models
    .map((m) => {
      const e = m.eras[eraIndex] ?? m.eras[0];
      const avg = (e.econ + e.food + e.ind + e.stab + e.lit) / 5;
      return { name: m.name, decision: e.decision, avg };
    })
    .sort((a, b) => b.avg - a.avg);
  const leader = scored[0];
  if (!leader) return eraLabel;
  return `${eraLabel}: ${leader.name} leads (${leader.avg.toFixed(1)}) with "${leader.decision}".`;
}

export function DocumentaryChartOverlay({
  chartType,
  models,
  eras,
  eraIndex,
  contextCaption,
  onSelectChartType,
  onClose,
}: DocumentaryChartOverlayProps) {
  const { region } = useRegion();
  const baselineLabel = region.startingBaseline.label;
  const baselineAvg = region.startingBaseline.avg;
  const eraLabel = eras[eraIndex] ?? '';
  const prevEraIndex = Math.max(0, eraIndex - 1);
  const oneLineContext =
    contextCaption?.trim() || buildActiveEraSummary(models, eraIndex, eraLabel);

  return (
    <div
      className="cutscene-crossfade pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 z-25 w-[min(940px,94vw)] rounded-xl border border-slate-700/90 bg-[#0b101c]/95 shadow-2xl px-4 py-3"
      role="region"
      aria-label="Documentary Data Chart"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-800/90">
        <div className="min-w-0">
          <h3 className="font-[var(--font-display)] text-sm font-bold text-white leading-snug">
            {chartType === 'budget'
              ? `Budget Allocation · ${eraLabel}`
              : chartType === 'compare'
                ? `Metrics & Era Delta · ${eraLabel}`
                : `Cumulative Trajectory (${eras[0]?.split('–')[0] ?? 'START'} → ${eraLabel})`}
          </h3>
          <p className="text-xs text-amber-200/90 leading-snug mt-0.5" title={oneLineContext}>
            {oneLineContext}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-[#131a2b] border border-slate-700/70 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => onSelectChartType('budget')}
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                chartType === 'budget'
                  ? 'bg-amber-400/20 text-amber-200 border border-amber-400/50'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BarChart3 className="w-3 h-3" />
              <span>Budget</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectChartType('compare')}
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                chartType === 'compare'
                  ? 'bg-sky-400/20 text-sky-200 border border-sky-400/50'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <GitCompareArrows className="w-3 h-3" />
              <span>Compare</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectChartType('race')}
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                chartType === 'race'
                  ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/50'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <TrendingUp className="w-3 h-3" />
              <span>Race</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close chart"
            className="p-1.5 rounded-lg border border-slate-700/70 bg-[#131a2b] text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 1. Budget Allocation Stacked Bars */}
      {chartType === 'budget' && (
        <div className="space-y-2.5 pt-2.5">
          {models.map((m) => {
            const era = m.eras[eraIndex] ?? m.eras[0];
            const segments = parseBudgetSegments(era.budget);
            return (
              <div key={m.id} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: m.color }}
                    />
                    <span className="font-[var(--font-display)] font-bold text-white">
                      {m.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 flex-wrap justify-end font-mono text-[11px]">
                    {segments.map((seg, i) => (
                      <span
                        key={`${seg.label}-${i}`}
                        className="inline-flex items-center gap-1 text-slate-200"
                      >
                        <span
                          className="w-2 h-2 rounded-xs shrink-0"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span>
                          {seg.label} {seg.pct}%
                        </span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="h-3.5 w-full rounded-md overflow-hidden bg-slate-900 border border-slate-800 flex">
                  {segments.map((seg, i) => (
                    <div
                      key={`${seg.label}-bar-${i}`}
                      className="h-full transition-all duration-700 ease-out"
                      style={{
                        width: `${seg.pct}%`,
                        backgroundColor: seg.color,
                      }}
                      title={`${seg.label}: ${seg.pct}%`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. Head-to-Head Compare + Era Delta */}
      {chartType === 'compare' && (
        <div className="grid grid-cols-5 gap-3 pt-2.5">
          {COMPARE_METRICS.map((metric) => {
            const Icon = metric.Icon;
            return (
              <div
                key={metric.key}
                className="rounded-lg bg-[#111829] border border-slate-800/90 px-2.5 py-2 space-y-1.5"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
                  <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="whitespace-nowrap">{metric.label}</span>
                </div>
                {models.map((m) => {
                  const cur = m.eras[eraIndex]?.[metric.key] ?? 0;
                  const prev = m.eras[prevEraIndex]?.[metric.key] ?? cur;
                  const delta = eraIndex > 0 ? cur - prev : 0;
                  return (
                    <div key={m.id} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="font-semibold text-slate-300 whitespace-nowrap">
                          {m.name}
                        </span>
                        <span className="flex items-center gap-1 tabular-nums">
                          <span className="font-bold text-white">{cur}</span>
                          {eraIndex > 0 && delta !== 0 && (
                            <span
                              className={`text-[10px] ${
                                delta > 0 ? 'text-emerald-400' : 'text-red-400'
                              }`}
                            >
                              {delta > 0 ? `+${delta}` : delta}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700 ease-out"
                          style={{
                            width: `${Math.max(4, Math.min(100, cur))}%`,
                            backgroundColor: m.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* 3. Wide 16:9 Race Trajectory SVG */}
      {chartType === 'race' && (
        <div className="space-y-1.5 pt-2.5">
          <div className="w-full h-32 rounded-lg bg-[#090e1a] border border-slate-800/90 px-3 py-2">
            <svg viewBox="0 0 800 120" className="w-full h-full overflow-visible">
              {[50, 100].map((v) => {
                const y = 108 - (v / 100) * 96;
                return (
                  <g key={v}>
                    <line
                      x1={28}
                      y1={y}
                      x2={748}
                      y2={y}
                      stroke="rgba(148,163,184,0.14)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={4}
                      y={y + 3}
                      fill="#64748b"
                      fontSize="9"
                      fontFamily="monospace"
                    >
                      {v}
                    </text>
                  </g>
                );
              })}

              {models.map((m) => {
                const totalPts = eras.length + 1;
                const xFor = (i: number) =>
                  totalPts <= 1 ? 380 : 36 + (i / (totalPts - 1)) * 704;
                const pts = [
                  { x: xFor(0), y: 108 - (baselineAvg / 100) * 96, avg: baselineAvg },
                  ...m.eras.slice(0, eraIndex + 1).map((e, i) => {
                    const avg = (e.econ + e.food + e.ind + e.stab + e.lit) / 5;
                    return { x: xFor(i + 1), y: 108 - (avg / 100) * 96, avg };
                  }),
                ];
                const d = pts
                  .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                  .join(' ');
                const last = pts[pts.length - 1];
                const isReal = m.id === 'real';
                return (
                  <g key={m.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={m.color}
                      strokeWidth={isReal ? '2.2' : '2.6'}
                      strokeDasharray={isReal ? '6 4' : undefined}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {last && (
                      <>
                        <circle
                          cx={last.x}
                          cy={last.y}
                          r={isReal ? '3.8' : '4.5'}
                          fill={m.color}
                          stroke="#0b101c"
                          strokeWidth="1.5"
                        />
                        <text
                          x={Math.min(732, last.x + 8)}
                          y={last.y + 3}
                          fill={m.color}
                          fontSize="10"
                          fontWeight="bold"
                          fontFamily="monospace"
                        >
                          {isReal ? 'Real History (Est.)' : m.name} {last.avg.toFixed(1)}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}

              {/* Shared Turn 0 baseline dot */}
              <circle
                cx={36}
                cy={108 - (baselineAvg / 100) * 96}
                r="4.5"
                fill="#f8fafc"
                stroke="#0b101c"
                strokeWidth="1.5"
              />
            </svg>
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 px-1">
            <span className="text-slate-200 font-bold">{baselineLabel} (T0)</span>
            {eras.map((e, i) => (
              <span
                key={e}
                className={i === eraIndex ? 'text-amber-300 font-bold' : ''}
              >
                {e}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
