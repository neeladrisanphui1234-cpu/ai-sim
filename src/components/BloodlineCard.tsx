import { BloodlineSpec } from '../types/episode';
import { clamp01, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface BloodlineCardProps {
  bloodline: BloodlineSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
}

/**
 * Compact dark archival human-anchor portrait card (minimalist SVG silhouette, no AI faces).
 * Positioned cleanly inside safe margins (bottom: 40px; left: 28px; max-width: 420px).
 */
export function BloodlineCard({
  bloodline,
  shotProgress,
  shotElapsedSec,
}: BloodlineCardProps) {
  const p = clamp01(shotProgress ?? 1);
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 10);
  const fadeIn = easeOutCubic(Math.max(remap(p, 0.0, 0.1), clamp01(t / 0.28)));
  const fadeOut = 1 - easeOutCubic(remap(p, 0.92, 1.0));
  const opacity = fadeIn * (p > 0.92 ? fadeOut : 1);

  const isLost = bloodline.status === 'lost';
  const isNew = bloodline.status === 'new';
  const rimColor = isLost ? '#991b1b' : bloodline.factionColor || '#38bdf8';
  const borderColor = isLost ? 'rgba(185, 28, 28, 0.55)' : `${rimColor}55`;

  const genTag = [
    `GEN ${bloodline.generation}`,
    bloodline.name.toUpperCase(),
    bloodline.age !== '' ? `AGE ${bloodline.age}` : '',
    bloodline.year !== '' ? String(bloodline.year) : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <aside
      role="note"
      aria-label={`Bloodline: ${bloodline.name}`}
      style={{
        position: 'fixed',
        bottom: '40px',
        left: '28px',
        maxWidth: 'min(420px, calc(100vw - 56px))',
        pointerEvents: 'none',
        zIndex: 32,
        opacity,
        borderColor,
        transform: `translate3d(0, ${lerp(12, 0, fadeIn).toFixed(2)}px, 0) scale(${lerp(0.95, 1, fadeIn).toFixed(4)})`,
      }}
      className="flex items-center gap-3.5 rounded-2xl border bg-[#090e18]/92 backdrop-blur-[12px] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_52px_rgba(0,0,0,0.72)] select-none"
    >
      {/* Minimalist SVG human silhouette portrait */}
      <div
        className="relative shrink-0 w-12 h-12 rounded-xl overflow-hidden bg-[#05080f] border flex items-end justify-center"
        style={{
          borderColor: `${rimColor}66`,
          boxShadow: isLost ? 'none' : `0 0 18px ${rimColor}28`,
        }}
      >
        <svg viewBox="0 0 48 48" className="w-11 h-11" aria-hidden="true">
          <defs>
            <radialGradient id={`bl-rim-${bloodline.name.replace(/\W+/g, '')}`} cx="50%" cy="32%" r="60%">
              <stop offset="0%" stopColor={rimColor} stopOpacity={isLost ? 0.22 : 0.42} />
              <stop offset="100%" stopColor="#05080f" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="48" height="48" fill={`url(#bl-rim-${bloodline.name.replace(/\W+/g, '')})`} />
          {/* Head */}
          <circle
            cx="24"
            cy="17"
            r="7.2"
            fill={isLost ? 'none' : '#1e293b'}
            stroke={isLost ? '#7f1d1d' : rimColor}
            strokeWidth={isLost ? '1.3' : '1.1'}
            strokeDasharray={isLost ? '2.2 1.6' : undefined}
            opacity={isLost ? 0.72 : 0.95}
          />
          {/* Shoulders */}
          <path
            d="M 9 48 C 9 36.5 15.5 30 24 30 C 32.5 30 39 36.5 39 48"
            fill={isLost ? 'none' : '#1e293b'}
            stroke={isLost ? '#7f1d1d' : rimColor}
            strokeWidth={isLost ? '1.3' : '1.1'}
            strokeDasharray={isLost ? '2.2 1.6' : undefined}
            opacity={isLost ? 0.65 : 0.95}
          />
        </svg>
        {isNew && (
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400"
            style={{ boxShadow: '0 0 8px rgba(52,211,153,0.9)' }}
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-1">
          <span
            className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] truncate"
            style={{ color: isLost ? '#fca5a5' : rimColor }}
          >
            {genTag}
          </span>
          {isLost && (
            <span className="shrink-0 rounded px-1.5 py-0.5 bg-red-950/80 border border-red-700/60 font-mono text-[8.5px] font-bold uppercase tracking-wider text-red-300">
              LOST
            </span>
          )}
          {isNew && (
            <span className="shrink-0 rounded px-1.5 py-0.5 bg-emerald-950/80 border border-emerald-500/50 font-mono text-[8.5px] font-bold uppercase tracking-wider text-emerald-300">
              NEW
            </span>
          )}
        </div>
        <p className="text-[13px] font-medium text-slate-100 leading-snug">
          {bloodline.line}
        </p>
      </div>
    </aside>
  );
}
