import { RankBadgeSpec } from '../types/episode';
import { clamp01, easeOutCubic, remap } from '../utils/clockEasing';

interface RankBadgeProps {
  rankBadge: RankBadgeSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
}

/**
 * Single compact Beat A top-center HUD pill:
 *   RANK #2 · 2049 · POWER 74 · STAB 68   [●]
 * Zero blocking stat panels; stability dot turns pulsing crimson when stability < 35.
 */
export function RankBadge({ rankBadge, shotProgress, shotElapsedSec }: RankBadgeProps) {
  const p = clamp01(shotProgress ?? 1);
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 10);
  const fadeIn = easeOutCubic(Math.max(remap(p, 0.0, 0.08), clamp01(t / 0.24)));
  const fadeOut = 1 - easeOutCubic(remap(p, 0.94, 1.0));
  const opacity = fadeIn * (p > 0.94 ? fadeOut : 1);

  const stabilityNum = Number.isFinite(rankBadge.stability) ? Math.round(rankBadge.stability) : 0;
  const isCritical = stabilityNum < 35;
  const isCaution = stabilityNum >= 35 && stabilityNum < 55;
  const dotColor = isCritical ? '#ef4444' : isCaution ? '#f59e0b' : '#10b981';
  const dotPulse = isCritical ? (Math.sin(p * Math.PI * 10) > -0.1 ? 1 : 0.28) : 1;
  const borderColor = isCritical
    ? 'rgba(239, 68, 68, 0.58)'
    : rankBadge.factionColor
      ? `${rankBadge.factionColor}66`
      : 'rgba(255, 255, 255, 0.16)';

  const yearPart =
    rankBadge.year !== undefined && String(rankBadge.year).trim() !== ''
      ? String(rankBadge.year).trim()
      : null;

  return (
    <div
      role="status"
      aria-label={`Rank ${rankBadge.rank}, Power ${rankBadge.power}, Stability ${stabilityNum}`}
      style={{
        position: 'fixed',
        top: '16px',
        left: '50%',
        transform: 'translateX(-50%)',
        pointerEvents: 'none',
        zIndex: 36,
        opacity,
        borderColor,
      }}
      className="flex items-center gap-2.5 rounded-full border bg-[#060a14]/90 backdrop-blur-[10px] px-4 py-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.68)] select-none"
    >
      {rankBadge.factionColor && (
        <span
          className="w-2 h-2 rounded-sm shrink-0"
          style={{ backgroundColor: rankBadge.factionColor }}
        />
      )}
      <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-slate-100 tabular-nums whitespace-nowrap">
        RANK #{rankBadge.rank}
        {yearPart && (
          <>
            <span className="mx-2 text-slate-500">|</span>
            <span className="text-[#facc15]">{yearPart}</span>
          </>
        )}
        <span className="mx-2 text-slate-500">|</span>
        POWER {rankBadge.power}
        <span className="mx-2 text-slate-500">·</span>
        <span className={isCritical ? 'text-rose-300' : isCaution ? 'text-amber-200' : 'text-emerald-300'}>
          STAB {stabilityNum}
        </span>
      </span>
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{
          backgroundColor: dotColor,
          opacity: dotPulse,
          boxShadow: `0 0 8px ${dotColor}`,
        }}
        title={`Stability: ${stabilityNum}`}
      />
    </div>
  );
}
