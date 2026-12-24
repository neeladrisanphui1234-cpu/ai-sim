import { AlertTriangle, BookOpen, Coins, Factory, Shield, ShieldAlert, Wheat } from 'lucide-react';
import { CameraFocus, ModelLane } from '../types/episode';
import { useRegion } from '../regions/RegionContext';

interface BottomStatStripsProps {
  models: ModelLane[];
  eraIndex: number;
  isTurnZero?: boolean;
  focus: CameraFocus;
  onSelectFocus: (focus: CameraFocus) => void;
}

const METRIC_ICONS = [
  { key: 'econ', Icon: Coins },
  { key: 'food', Icon: Wheat },
  { key: 'ind', Icon: Factory },
  { key: 'stab', Icon: Shield },
  { key: 'lit', Icon: BookOpen },
] as const;

export function BottomStatStrips({
  models,
  eraIndex,
  isTurnZero = false,
  focus,
  onSelectFocus,
}: BottomStatStripsProps) {
  const { region } = useRegion();
  const METRICS = METRIC_ICONS.map((m) => ({
    ...m,
    label: region.metricLabels[m.key],
  }));

  return (
    <section
      aria-label="Civilization Metrics"
      className={`relative z-20 grid gap-2.5 px-4 py-2.5 bg-[#0c1018]/96 border-t border-slate-800/90 ${
        models.length >= 4 ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-3'
      }`}
    >
      {models.map((model) => {
        const era = isTurnZero
          ? region.startingBaseline
          : (model.eras[eraIndex] ?? model.eras[0]);
        const isReal = model.id === 'real';
        const isCrisis = era.status === 'Crisis';
        const isLowStab = era.stab < 35;
        const isFocused = focus === model.id;

        return (
          <div
            key={model.id}
            onClick={() => onSelectFocus(isFocused ? 'all' : model.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectFocus(isFocused ? 'all' : model.id);
              }
            }}
            className={`group cursor-pointer rounded-xl px-3 py-2 border transition-colors min-w-0 ${
              isCrisis
                ? 'bg-[#1a1116] border-red-500/60 hover:border-red-400'
                : isReal
                  ? isFocused
                    ? 'bg-[#1d1b18] border-stone-400/80'
                    : 'bg-[#151311] border-stone-700/70 border-dashed hover:border-stone-500'
                  : isFocused
                    ? 'bg-[#151c2c] border-slate-500'
                    : 'bg-[#121724] border-slate-800/90 hover:border-slate-700'
            }`}
          >
            {/* Header Row: Model Identity + Status */}
            <div className="flex items-center justify-between gap-1.5 mb-1.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: model.color }}
                />
                <span className="font-[var(--font-display)] text-xs font-bold text-slate-50 truncate">
                  {model.name}
                </span>
                <span className="text-[10px] text-slate-400 truncate hidden xl:inline">
                  · {isReal ? 'Est.' : model.archetype}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {isCrisis ? (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-500/20 border border-red-500/60 text-[10px] font-mono font-semibold text-red-300 uppercase tracking-wider">
                    <AlertTriangle className="w-2.5 h-2.5 text-red-400" />
                    Crisis
                  </span>
                ) : isReal ? (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded border bg-stone-800/80 border-stone-600/80 text-[9px] font-mono font-semibold text-stone-300 uppercase tracking-wider">
                    EST.
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono font-medium ${
                      era.status === 'Autonomous'
                        ? 'bg-slate-800/80 border-slate-600/80 text-slate-200'
                        : 'bg-slate-900/90 border-slate-700/80 text-slate-400'
                    }`}
                  >
                    {era.status}
                  </span>
                )}
              </div>
            </div>

            {/* 5 Sleek Animated Horizontal Bars with Full Icons & Readable Labels */}
            <div className="grid grid-cols-5 gap-1.5 mb-1.5">
              {METRICS.map((m) => {
                const value = era[m.key];
                const barColor =
                  m.key === 'stab' && isLowStab ? '#ef4444' : model.color;
                const Icon = m.Icon;
                return (
                  <div key={m.key} className="min-w-0">
                    <div className="flex items-center gap-0.5 text-[9px] text-slate-300 font-medium mb-0.5 min-w-0">
                      <Icon
                        className={`w-2.5 h-2.5 shrink-0 ${
                          m.key === 'stab' && isLowStab ? 'text-red-400' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{m.label}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="h-1.5 flex-1 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500 ease-out"
                          style={{
                            width: `${Math.min(100, Math.max(0, value))}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </div>
                      <span
                        className={`font-mono text-[10px] font-semibold tabular-nums shrink-0 ${
                          m.key === 'stab' && isLowStab
                            ? 'text-red-400'
                            : 'text-slate-100'
                        }`}
                      >
                        {value}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Era Decision Title */}
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800/70">
              <p className="text-xs font-semibold text-slate-200 truncate">
                {era.decision}
              </p>
              {era.wall && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-300/90 shrink-0">
                  <ShieldAlert className="w-3 h-3" />
                  WALL
                </span>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
