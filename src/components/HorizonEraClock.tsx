interface HorizonEraClockProps {
  eraLabel: string;
  isEraLock?: boolean;
  eraProgress?: number;
  isTurnZero?: boolean;
}

export function HorizonEraClock({
  eraLabel,
  isEraLock,
  eraProgress,
  isTurnZero = false,
}: HorizonEraClockProps) {
  const locked =
    typeof isEraLock === 'boolean'
      ? isEraLock && !isTurnZero
      : !isTurnZero &&
        Math.max(0, Math.min(1, Number.isFinite(eraProgress) ? (eraProgress as number) : 0)) >=
          0.9;

  if (!locked) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-[4] select-none"
    >
      <div className="era-lock-pulse inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-[#0b101c]/75 backdrop-blur-sm px-3.5 py-1 text-[10px] font-mono font-bold uppercase tracking-[0.22em] text-amber-200 shadow-lg">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
        <span>ERA LOCK · {eraLabel}</span>
      </div>
    </div>
  );
}
