interface HorizonEraClockProps {
  eraLabel: string;
  eraProgress: number;
  isTurnZero?: boolean;
}

export function HorizonEraClock({
  eraLabel,
  eraProgress,
  isTurnZero = false,
}: HorizonEraClockProps) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(eraProgress) ? eraProgress : 0));
  const isEraLock = !isTurnZero && clamped >= 0.9;

  const [startYear, endYear] = eraLabel.includes('–')
    ? eraLabel.split('–')
    : [eraLabel, ''];

  // Semi-circular arc geometry (radius 240, centered at bottom)
  const cx = 300;
  const cy = 228;
  const r = 212;
  const arcLen = Math.PI * r;
  const dashOffset = arcLen * (1 - clamped);

  // Indicator dot position along upper semicircle (PI -> 0)
  const angle = Math.PI * (1 - clamped);
  const dotX = cx + Math.cos(angle) * r;
  const dotY = cy - Math.sin(angle) * r;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 z-[2] w-[min(640px,78vw)] flex flex-col items-center select-none opacity-85"
    >
      <svg viewBox="0 0 600 245" className="w-full h-auto overflow-visible">
        <defs>
          <linearGradient id="horizonArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#fde68a" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        {/* Faint horizon dial track */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="rgba(148,163,184,0.16)"
          strokeWidth="2.5"
        />

        {/* Subtle tick marks along the semicircle */}
        {[0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map((t) => {
          const a = Math.PI * (1 - t);
          const inner = t % 0.25 === 0 ? r - 12 : r - 6;
          const x1 = cx + Math.cos(a) * inner;
          const y1 = cy - Math.sin(a) * inner;
          const x2 = cx + Math.cos(a) * (r + 3);
          const y2 = cy - Math.sin(a) * (r + 3);
          return (
            <line
              key={t}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={
                t <= clamped ? 'rgba(253,230,138,0.65)' : 'rgba(148,163,184,0.2)'
              }
              strokeWidth={t % 0.25 === 0 ? 1.8 : 1}
            />
          );
        })}

        {/* Active sweeping progress arc */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="url(#horizonArcGrad)"
          strokeWidth={isEraLock ? '4.5' : '3'}
          strokeLinecap="round"
          strokeDasharray={arcLen}
          strokeDashoffset={dashOffset}
          className={isEraLock ? 'era-lock-pulse' : ''}
        />

        {/* Sweeping dial indicator bead */}
        <circle
          cx={dotX}
          cy={dotY}
          r={isEraLock ? '6.5' : '4.5'}
          fill="#fde68a"
          stroke="#090d16"
          strokeWidth="2"
        />

        {/* Crisp Start & End Year labels */}
        <text
          x={cx - r - 8}
          y={cy + 4}
          textAnchor="end"
          fill="rgba(148,163,184,0.65)"
          fontSize="11"
          fontFamily="monospace"
          fontWeight="600"
        >
          {isTurnZero ? 'T0' : startYear}
        </text>
        <text
          x={cx + r + 8}
          y={cy + 4}
          textAnchor="start"
          fill="rgba(253,230,138,0.72)"
          fontSize="11"
          fontFamily="monospace"
          fontWeight="600"
        >
          {isTurnZero ? startYear : endYear}
        </text>

        {/* Minimal ERA LOCK pulse indicator right before advancing */}
        {isEraLock && (
          <text
            x={cx}
            y={cy - r + 26}
            textAnchor="middle"
            fill="#fde68a"
            fontSize="10"
            fontFamily="monospace"
            fontWeight="700"
            letterSpacing="3"
            className="era-lock-pulse"
          >
            ERA LOCK
          </text>
        )}
      </svg>
    </div>
  );
}
