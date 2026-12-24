import { computeFinalAverage, ModelLane } from '../types/episode';

interface RaceSparklineProps {
  eras: string[];
  models: ModelLane[];
  eraIndex: number;
}

export function RaceSparkline({ eras, models, eraIndex }: RaceSparklineProps) {
  const width = 640;
  const height = 34;
  const padX = 10;
  const padY = 5;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const maxIdx = Math.max(1, eras.length - 1);

  // Compute averages per era for each model and rank current era leaders
  const series = models.map((m) => {
    const pts = eras.map((_, i) => {
      const e = m.eras[i] ?? m.eras[m.eras.length - 1];
      return computeFinalAverage(e);
    });
    return {
      model: m,
      pts,
      currentAvg: pts[eraIndex] ?? pts[0] ?? 0,
    };
  });

  const sortedNow = [...series].sort((a, b) => b.currentAvg - a.currentAvg);

  const toX = (i: number) => padX + (i / maxIdx) * plotW;
  const toY = (val: number) => {
    const norm = Math.max(20, Math.min(100, val));
    return padY + (1 - (norm - 20) / 80) * plotH;
  };

  return (
    <div
      aria-label="Live AI Civilization Race Sparkline"
      className="relative z-20 flex items-center justify-between gap-4 px-5 py-1.5 bg-[#090d16]/96 border-t border-slate-800/80"
    >
      {/* Left Label */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
          Race {eras[0]?.split('–')[0] ?? '1947'} → {eras[eraIndex]?.split('–')[1] ?? eras[eraIndex]}
        </span>
      </div>

      {/* Center 3-Line SVG Sparkline */}
      <div className="flex-1 max-w-2xl h-[34px]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full overflow-visible"
          preserveAspectRatio="none"
        >
          {/* Subtle 50-point baseline */}
          <line
            x1={padX}
            y1={toY(50)}
            x2={width - padX}
            y2={toY(50)}
            stroke="rgba(148,163,184,0.16)"
            strokeDasharray="3 4"
            strokeWidth="1"
          />

          {/* Vertical era ticks */}
          {eras.map((_, i) => (
            <line
              key={i}
              x1={toX(i)}
              y1={padY}
              x2={toX(i)}
              y2={height - padY}
              stroke={
                i === eraIndex
                  ? 'rgba(251,191,36,0.38)'
                  : 'rgba(148,163,184,0.1)'
              }
              strokeWidth={i === eraIndex ? 1.5 : 1}
            />
          ))}

          {/* Model Paths up to current eraIndex */}
          {series.map(({ model, pts }) => {
            const visiblePts = pts.slice(0, eraIndex + 1);
            const pathD = visiblePts
              .map((val, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)},${toY(val).toFixed(1)}`)
              .join(' ');
            const lastVal = visiblePts[visiblePts.length - 1] ?? 0;
            const lx = toX(eraIndex);
            const ly = toY(lastVal);

            const isReal = model.id === 'real';
            return (
              <g key={model.id}>
                <path
                  d={pathD}
                  fill="none"
                  stroke={model.color}
                  strokeWidth={isReal ? '2.0' : '2.2'}
                  strokeDasharray={isReal ? '5 4' : undefined}
                  strokeOpacity={isReal ? 0.9 : 1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx={lx}
                  cy={ly}
                  r={isReal ? '3.0' : '3.5'}
                  fill={model.color}
                  stroke="#090d16"
                  strokeWidth="1.5"
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Right Live Standings */}
      <div className="flex items-center gap-2.5 shrink-0 font-mono text-[11px] tabular-nums">
        {sortedNow.map((s, idx) => {
          const isReal = s.model.id === 'real';
          return (
            <span
              key={s.model.id}
              className={`inline-flex items-center gap-1 whitespace-nowrap ${
                isReal ? 'text-stone-300' : ''
              }`}
            >
              <span className="text-slate-500">{isReal ? 'EST' : `#${idx + 1}`}</span>
              <span
                className={
                  isReal
                    ? 'w-2.5 h-0 border-t-2 border-dashed shrink-0'
                    : 'w-2 h-2 rounded-sm shrink-0'
                }
                style={
                  isReal
                    ? { borderColor: s.model.color }
                    : { backgroundColor: s.model.color }
                }
              />
              <span className="text-slate-200 font-semibold hidden xl:inline">
                {isReal ? 'Real History (Est.)' : s.model.name}
              </span>
              <span className="text-slate-100 font-bold">
                {s.currentAvg.toFixed(1)}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
