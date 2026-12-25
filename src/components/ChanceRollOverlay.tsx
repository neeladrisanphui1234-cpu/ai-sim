import { ChanceRollSpec } from '../types/episode';
import { clamp01, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface ChanceRollOverlayProps {
  roll: ChanceRollSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
}

const LAND_THRESHOLD = 0.62;

/**
 * Big horizontal green/red probability bar with marker gliding smoothly to target
 * along eased shotProgress, revealing IT WORKS / MISS / BACKFIRE stamp once landed.
 */
export function ChanceRollOverlay({
  roll,
  shotProgress,
  shotElapsedSec,
}: ChanceRollOverlayProps) {
  const p = clamp01(shotProgress ?? 1);
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 10);
  const successPct = Math.max(2, Math.min(98, roll.successPct));
  const rollValue = Math.max(0, Math.min(100, roll.rollValue));

  const cardT = easeOutCubic(Math.max(remap(p, 0.0, 0.12), clamp01(t / 0.28)));
  const glideT = easeOutCubic(remap(p, 0.08, LAND_THRESHOLD));
  const markerPct = rollValue * glideT;
  const shownRoll = Math.round(markerPct);

  const showStamp = p >= LAND_THRESHOLD;
  // Stamp slam curve from LAND_THRESHOLD -> LAND_THRESHOLD + 0.22
  const slamT = remap(p, LAND_THRESHOLD, LAND_THRESHOLD + 0.12);
  const settleT = easeOutCubic(remap(p, LAND_THRESHOLD + 0.12, LAND_THRESHOLD + 0.24));
  const stampScale =
    p < LAND_THRESHOLD + 0.12
      ? lerp(2.3, 0.93, slamT)
      : settleT < 0.5
        ? lerp(0.93, 1.05, settleT * 2)
        : lerp(1.05, 1.0, (settleT - 0.5) * 2);
  const stampRotate =
    p < LAND_THRESHOLD + 0.12
      ? lerp(-16, -7, slamT)
      : lerp(-7, -8, settleT);
  const stampAlpha = clamp01(remap(p, LAND_THRESHOLD, LAND_THRESHOLD + 0.05));

  const defaultOutcome =
    rollValue <= successPct ? 'IT WORKS' : rollValue >= 88 ? 'BACKFIRE' : 'MISS';
  const label = (roll.outcomeLabel || defaultOutcome).toUpperCase();
  const isSuccess = roll.isSuccess !== undefined ? roll.isSuccess : rollValue <= successPct;
  const isBackfire = label.includes('BACKFIRE') || label.includes('FAIL');
  const stampColor = isSuccess ? '#10b981' : isBackfire ? '#ef4444' : '#f59e0b';

  return (
    <div
      role="region"
      aria-label={`Chance Roll: ${roll.title} (${label})`}
      className="pointer-events-none fixed inset-0 z-30 box-border flex items-center justify-center px-[20px]"
      style={{ backgroundColor: `rgba(5, 8, 15, ${(0.42 * cardT).toFixed(3)})` }}
    >
      <div
        className="relative w-full max-w-xl rounded-2xl border border-white/14 bg-[#090e18]/92 backdrop-blur-[12px] px-6 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_24px_64px_rgba(0,0,0,0.72)]"
        style={{
          opacity: cardT,
          transform: `translate3d(0, ${lerp(10, 0, cardT).toFixed(2)}px, 0) scale(${lerp(0.94, 1, cardT).toFixed(4)})`,
        }}
      >
        <div className="flex items-baseline justify-between gap-4 mb-3">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#facc15]">
              CHANCE ROLL
            </div>
            <h3 className="font-[var(--font-display)] text-xl md:text-2xl font-extrabold text-white leading-tight mt-0.5">
              {roll.title}
            </h3>
          </div>
          <div className="font-mono text-sm font-bold text-slate-300 tabular-nums whitespace-nowrap">
            {successPct}% Odds
          </div>
        </div>

        {/* Horizontal green / red split probability bar */}
        <div className="relative h-10 w-full rounded-xl overflow-hidden border border-white/15 bg-[#05080f] flex">
          <div
            className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 flex items-center justify-start px-3"
            style={{ width: `${successPct}%` }}
          >
            <span className="font-mono text-[10px] font-black uppercase tracking-wider text-slate-950 whitespace-nowrap">
              SUCCESS
            </span>
          </div>
          <div className="flex-1 h-full bg-gradient-to-r from-rose-500 to-rose-700 flex items-center justify-end px-3">
            <span className="font-mono text-[10px] font-black uppercase tracking-wider text-white/95 whitespace-nowrap">
              RISK
            </span>
          </div>

          {/* Clock-locked Landing Marker */}
          <div
            className="absolute top-[-3px] bottom-[-3px] w-1.5 bg-white shadow-[0_0_16px_rgba(255,255,255,0.95)]"
            style={{
              left: `calc(${markerPct.toFixed(2)}% - 3px)`,
            }}
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] text-slate-400">
          <span>0</span>
          <span className="text-slate-200 font-bold tabular-nums">
            Rolled: {shownRoll}
          </span>
          <span>100</span>
        </div>

        {showStamp && (
          <div
            className="absolute top-2 right-3 rounded-md border-[3px] px-3.5 py-1 font-[var(--font-display)] text-lg md:text-xl font-black uppercase tracking-[0.12em] bg-[#090e18]/95 shadow-[0_18px_42px_rgba(0,0,0,0.75)]"
            style={{
              borderColor: stampColor,
              color: stampColor,
              opacity: stampAlpha,
              transform: `scale(${stampScale.toFixed(4)}) rotate(${stampRotate.toFixed(2)}deg)`,
            }}
          >
            {label}
          </div>
        )}
      </div>
    </div>
  );
}
