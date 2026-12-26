import { RankBadgeSpec } from '../types/episode';
import { clamp01, easeOutCubic, remap } from '../utils/clockEasing';

interface RankBadgeProps {
  rankBadge: RankBadgeSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
}

/**
 * Single compact top-right corner power tracker:
 *   RANK #2 · POWER 74 · 77 YRS LEFT   [●]
 * Zero stat soup; stability dot turns pulsing crimson when stability < 35.
 */
export function RankBadge({ rankBadge, shotProgress, shotElapsedSec }: RankBadgeProps) {
  const p = clamp01(shotProgress ?? 1);
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 10);
  const fadeIn = easeOutCubic(Math.max(remap(p, 0.0, 0.08), clamp01(t / 0.24)));
  const fadeOut = 1 - easeOutCubic(remap(p, 0.94, 1.0));
  const opacity = fadeIn * (p > 0.94 ? fadeOut : 1);

  const isCritical = rankBadge.stability < 35;
  const isCaution = rankBadge.stability >= 35 && rankBadge.stability < 55;
  const dotColor = isCritical ? '#ef4444' : isCaution ? '#f59e0b' : '#10b981';
  const dotPulse = isCritical ? (Math.sin(p * Math.PI * 10) > -0.1 ? 1 : 0.28) : 1;
  const borderColor = isCritical
    ? 'rgba(239, 68, 68, 0.52)'
    : rankBadge.factionColor
      ? `${rankBadge.factionColor}55`
      : 'rgba(255, 255, 255, 0.14)';

  return (
    <div
      role="status"
      aria-label={`Rank ${rankBadge.rank}, Power ${rankBadge.power}, Stability ${rankBadge.stability}`}
      style={{
        position: 'fixed',
        top: '44px',
        right: '28px',
        pointerEvents: 'none',
        zIndex: 34,
        opacity,
        borderColor,
      }}
      className="flex items-center gap-2.5 rounded-full border bg-[#090e18]/88 backdrop-blur-[10px] px-3.5 py-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.62)] select-none"
    >
      <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-slate-100 tabular-nums whitespace-nowrap">
        RANK #{rankBadge.rank}
        <span className="mx-2 text-slate-500">·</span>
        POWER {rankBadge.power}
        {rankBadge.yearsLeft !== '' && (
          <>
            <span className="mx-2 text-slate-500">·</span>
            <span className="text-slate-300">{rankBadge.yearsLeft} YRS LEFT</span>
          </>
        )}
      </span>
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{
          backgroundColor: dotColor,
          opacity: dotPulse,
          boxShadow: `0 0 8px ${dotColor}`,
        }}
        title={`Stability: ${rankBadge.stability}`}
      />
    </div>
  );
}
