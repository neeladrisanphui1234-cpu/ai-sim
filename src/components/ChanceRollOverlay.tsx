import { ChanceRollSpec, VerdictCardSpec, VerdictOutcome } from '../types/episode';
import { clamp01, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface DecisionVerdictCardProps {
  verdictCard?: VerdictCardSpec | null;
  roll?: ChanceRollSpec | null;
  shotProgress?: number;
  shotElapsedSec?: number;
}

function resolveVerdict(
  verdictCard?: VerdictCardSpec | null,
  roll?: ChanceRollSpec | null,
): VerdictCardSpec | null {
  if (verdictCard) return verdictCard;
  if (!roll) return null;

  const successPct = Math.max(2, Math.min(98, roll.successPct));
  const rollValue = Math.max(0, Math.min(100, roll.rollValue));
  const rawLabel = (roll.outcomeLabel || '').toUpperCase();

  let outcome: VerdictOutcome = 'MISS';
  if (rawLabel.includes('WORK') || rawLabel.includes('PASS') || rawLabel.includes('SUCCESS')) {
    outcome = 'IT WORKS';
  } else if (rawLabel.includes('BACKFIRE') || rawLabel.includes('FAIL')) {
    outcome = 'BACKFIRE';
  } else if (roll.isSuccess === true || (roll.isSuccess === undefined && rollValue <= successPct)) {
    outcome = 'IT WORKS';
  } else if (rollValue >= 88) {
    outcome = 'BACKFIRE';
  }

  return {
    title: roll.title,
    action: roll.title,
    outcome,
    consequence:
      outcome === 'IT WORKS'
        ? 'Initiative holds and strengthens the faction position.'
        : outcome === 'BACKFIRE'
          ? 'Severe blowback destabilizes key domestic support.'
          : 'Mixed execution leaves strategic goals unresolved.',
  };
}

/**
 * Sleek dark War-Room dossier DecisionVerdictCard (replaces casino probability bar).
 * Accepts either new `verdictCard` OR legacy `chanceRoll` JSON so nothing breaks.
 * Stamped outcome badge slams in deterministically via shotElapsedSec (zero setTimeout).
 */
export function DecisionVerdictCard({
  verdictCard,
  roll,
  shotProgress,
  shotElapsedSec,
}: DecisionVerdictCardProps) {
  const spec = resolveVerdict(verdictCard, roll);
  if (!spec) return null;

  const p = clamp01(shotProgress ?? 1);
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 10);

  const cardT = easeOutCubic(Math.max(remap(p, 0.0, 0.1), clamp01(t / 0.24)));

  // Stamp slam strictly driven by shotElapsedSec (lands around 0.24s)
  const STAMP_START = 0.22;
  const showStamp = t >= STAMP_START || p >= 0.12;
  const slamT = clamp01((t - STAMP_START) / 0.14);
  const settleT = easeOutCubic(clamp01((t - (STAMP_START + 0.14)) / 0.16));
  const stampScale =
    t < STAMP_START + 0.14
      ? lerp(2.15, 0.94, slamT)
      : settleT < 0.5
        ? lerp(0.94, 1.04, settleT * 2)
        : lerp(1.04, 1.0, (settleT - 0.5) * 2);
  const stampRotate =
    t < STAMP_START + 0.14 ? lerp(-14, -5, slamT) : lerp(-5, -6, settleT);
  const stampAlpha = clamp01((t - STAMP_START) / 0.06);

  const outcome = spec.outcome;
  const stampColor =
    spec.color ||
    (outcome === 'IT WORKS'
      ? '#10b981'
      : outcome === 'BACKFIRE'
        ? '#ef4444'
        : '#f59e0b');

  const moveLine = spec.action || spec.title;

  return (
    <div
      role="region"
      aria-label={`Decision Verdict: ${moveLine} (${outcome})`}
      className="pointer-events-none fixed inset-0 z-30 box-border flex items-center justify-center px-[24px]"
      style={{ backgroundColor: `rgba(5, 8, 15, ${(0.38 * cardT).toFixed(3)})` }}
    >
      <div
        className="relative w-full max-w-[540px] rounded-2xl border bg-[#090e18]/94 backdrop-blur-[12px] px-6 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_24px_64px_rgba(0,0,0,0.75)]"
        style={{
          borderColor: `${stampColor}55`,
          opacity: cardT,
          transform: `translate3d(0, ${lerp(12, 0, cardT).toFixed(2)}px, 0) scale(${lerp(0.94, 1, cardT).toFixed(4)})`,
        }}
      >
        <div className="flex items-center justify-between gap-4 mb-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-[#facc15]">
            DECISION
          </span>
          {spec.title && spec.action && spec.title !== spec.action && (
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
              {spec.title}
            </span>
          )}
        </div>

        <h3 className="font-[var(--font-display)] text-xl md:text-2xl font-extrabold text-white leading-snug pr-32">
          {moveLine}
        </h3>

        {spec.consequence && (
          <p className="mt-3 pt-3 border-t border-white/10 text-sm text-slate-300 leading-relaxed">
            {spec.consequence}
          </p>
        )}

        {showStamp && (
          <div
            className="absolute top-4 right-5 rounded-md border-[3px] px-3.5 py-1 font-[var(--font-display)] text-base md:text-lg font-black uppercase tracking-[0.14em] bg-[#090e18]/95 shadow-[0_14px_34px_rgba(0,0,0,0.75)] select-none"
            style={{
              borderColor: stampColor,
              color: stampColor,
              opacity: stampAlpha,
              transform: `scale(${stampScale.toFixed(4)}) rotate(${stampRotate.toFixed(2)}deg)`,
            }}
          >
            {outcome}
          </div>
        )}
      </div>
    </div>
  );
}

/** Backwards-compatible alias so existing imports keep working cleanly. */
export function ChanceRollOverlay({
  roll,
  shotProgress,
  shotElapsedSec,
}: {
  roll: ChanceRollSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
}) {
  return (
    <DecisionVerdictCard
      roll={roll}
      shotProgress={shotProgress}
      shotElapsedSec={shotElapsedSec}
    />
  );
}
