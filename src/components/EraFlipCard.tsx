import { useRegion } from '../regions/RegionContext';

interface EraFlipCardProps {
  eraLabel: string;
  eraIndex: number;
  totalEras: number;
  isTurnZero?: boolean;
}

export function EraFlipCard({
  eraLabel,
  eraIndex,
  totalEras,
  isTurnZero = false,
}: EraFlipCardProps) {
  const { region } = useRegion();
  const headerText = isTurnZero ? 'TURN 0' : `ERA ${eraIndex + 1}/${totalEras}`;
  const mainLabel = isTurnZero ? region.startingBaseline.label : eraLabel;

  return (
    <div className="flex items-center gap-3 shrink-0">
      {/* Tear-off Desk Calendar Card */}
      <div
        key={`${isTurnZero ? 't0' : eraIndex}-${mainLabel}`}
        className="era-flip-animate relative flex flex-col rounded-md overflow-hidden shadow-[0_6px_16px_rgba(0,0,0,0.45)] border border-[#d6ccb8] bg-[#faf5ea] min-w-[126px]"
      >
        {/* Red Top Binding Band with Twin Metallic Eyelets */}
        <div
          className={`relative flex items-center justify-between px-2.5 py-0.5 border-b ${
            isTurnZero
              ? 'bg-gradient-to-b from-[#475569] to-[#334155] border-[#1e293b]'
              : 'bg-gradient-to-b from-[#dc2626] to-[#b91c1c] border-[#991b1b]'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#e2e8f0] border border-[#475569]" />
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-red-50">
            {headerText}
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-[#e2e8f0] border border-[#475569]" />
        </div>

        {/* Warm Cream Paper Body with Bold Dark Numeral */}
        <div className="relative px-3 py-1 bg-[#faf5ea] text-center">
          <span className="font-mono text-[15px] font-extrabold tracking-tight text-[#111827] tabular-nums whitespace-nowrap">
            {mainLabel}
          </span>
          {/* Subtle curled tear-sheet bottom edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#dfd6c3]"
          />
        </div>
      </div>
    </div>
  );
}
