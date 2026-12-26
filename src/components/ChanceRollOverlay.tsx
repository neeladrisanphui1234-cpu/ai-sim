import { ChanceRollSpec, VerdictCardSpec, VerdictOutcome } from '../types/episode';
import { clamp01, easeOutCubic, lerp, remap } from '../utils/clockEasing';
import { ResourceShutoffStrip, UtilityIconKind } from './NeonMicroGraphics';

interface DecisionVerdictCardProps {
  verdictCard?: VerdictCardSpec | null;
  roll?: ChanceRollSpec | null;
  eraLabel?: string;
  powerVal?: number;
  stabilityVal?: number;
  utilityKinds?: UtilityIconKind[];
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
 * Beat B Opaque #05080f War-Room Dossier DecisionVerdictCard.
 * Displays #facc15 milestone pill, decision brief, stamped verdict badge,
 * animated Power vs Stability bars, and optional 1->2->3 neon resource shutoff icons.
 */
export function DecisionVerdictCard({
  verdictCard,
  roll,
  eraLabel,
  powerVal,
  stabilityVal,
  utilityKinds = [],
  shotProgress,
  shotElapsedSec,
}: DecisionVerdictCardProps) {
  const spec = resolveVerdict(verdictCard, roll);
  if (!spec) return null;

  const p = clamp01(shotProgress ?? 1);
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 10);

  const cardT = easeOutCubic(Math.max(remap(p, 0.0, 0.1), clamp01(t / 0.24)));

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
  const targetPower =
    typeof powerVal === 'number' && Number.isFinite(powerVal)
      ? Math.max(0, Math.min(100, Math.round(powerVal)))
      : outcome === 'IT WORKS'
        ? 78
        : outcome === 'BACKFIRE'
          ? 42
          : 58;
  const targetStab =
    typeof stabilityVal === 'number' && Number.isFinite(stabilityVal)
      ? Math.max(0, Math.min(100, Math.round(stabilityVal)))
      : outcome === 'IT WORKS'
        ? 72
        : outcome === 'BACKFIRE'
          ? 28
          : 50;

  const barT = easeOutCubic(remap(p, 0.12, 0.55));
  const stabColor = targetStab < 35 ? '#ef4444' : targetStab < 55 ? '#f59e0b' : '#10b981';

  return (
    <div
      role="region"
      aria-label={`Decision Verdict: ${moveLine} (${outcome})`}
      className="pointer-events-none fixed inset-0 z-30 box-border flex flex-col items-center justify-center gap-5 px-6 bg-[#05080f]"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 68% 58% at 50% 45%, rgba(15, 23, 42, 0.85) 0%, #05080f 78%), linear-gradient(rgba(148, 163, 184, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.04) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 44px 44px, 44px 44px',
      }}
    >
      {/* Top shot hairline */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-white/10">
        <div
          className="h-full w-full origin-left"
          style={{
            backgroundColor: stampColor,
            transform: `scaleX(${p.toFixed(4)})`,
          }}
        />
      </div>

      <div
        className="relative w-full max-w-[600px] rounded-2xl border bg-[#090e18] px-7 py-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_28px_72px_rgba(0,0,0,0.85)]"
        style={{
          borderColor: `${stampColor}55`,
          opacity: cardT,
          transform: `translate3d(0, ${lerp(14, 0, cardT).toFixed(2)}px, 0) scale(${lerp(0.95, 1, cardT).toFixed(4)})`,
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <span className="rounded-[4px] border border-[#facc15]/45 bg-[#facc15]/15 px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#facc15]">
            {eraLabel || 'MILESTONE DECISION'}
          </span>
          {spec.title && spec.action && spec.title !== spec.action && (
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
              {spec.title}
            </span>
          )}
        </div>

        <h3 className="font-[var(--font-display)] text-2xl md:text-3xl font-extrabold text-white leading-snug pr-36">
          {moveLine}
        </h3>

        {spec.consequence && (
          <p className="mt-3 pt-3 border-t border-white/10 text-sm md:text-[15px] text-slate-300 leading-relaxed">
            {spec.consequence}
          </p>
        )}

        {/* Power vs Stability Indicator Bars */}
        <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.16em] mb-1.5">
              <span className="text-sky-300">POWER INDEX</span>
              <span className="text-white tabular-nums">{Math.round(targetPower * barT)}</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-900 border border-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-sky-400"
                style={{
                  width: `${(targetPower * barT).toFixed(2)}%`,
                  boxShadow: '0 0 14px rgba(56, 189, 248, 0.55)',
                }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-[0.16em] mb-1.5">
              <span style={{ color: stabColor }}>STABILITY</span>
              <span className="text-white tabular-nums">{Math.round(targetStab * barT)}</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-900 border border-white/10 overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${(targetStab * barT).toFixed(2)}%`,
                  backgroundColor: stabColor,
                  boxShadow: `0 0 14px ${stabColor}88`,
                }}
              />
            </div>
          </div>
        </div>

        {showStamp && (
          <div
            className="absolute top-5 right-5 rounded-md border-[3px] px-3.5 py-1 font-[var(--font-display)] text-base md:text-lg font-black uppercase tracking-[0.14em] bg-[#05080f] shadow-[0_14px_34px_rgba(0,0,0,0.8)] select-none"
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

      {utilityKinds.length > 0 && (
        <ResourceShutoffStrip utilityKinds={utilityKinds} shotElapsedSec={t} inline />
      )}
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
