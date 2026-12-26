import { HairlineStampSpec } from '../types/episode';
import { clamp01, easeOutCubic, remap } from '../utils/clockEasing';

interface HairlineStampProps {
  stamp: HairlineStampSpec;
  shotProgress?: number;
}

/**
 * Whisper-minimal top hairline stamp:
 *   LEFT LABEL  ───────────────────────────  RIGHT LABEL
 * Zero background box, sits cleanly inside the top safe zone.
 */
export function HairlineStamp({ stamp, shotProgress }: HairlineStampProps) {
  const p = clamp01(shotProgress ?? 0.5);
  const fadeIn = easeOutCubic(remap(p, 0.0, 0.08));
  const fadeOut = 1 - easeOutCubic(remap(p, 0.92, 1.0));
  const opacity = fadeIn * (p > 0.92 ? fadeOut : 1);
  const lineScale = easeOutCubic(remap(p, 0.02, 0.18));

  return (
    <div
      style={{
        position: 'fixed',
        top: '18px',
        left: '28px',
        right: '28px',
        pointerEvents: 'none',
        zIndex: 44,
        opacity,
        boxSizing: 'border-box',
      }}
      className="flex items-center gap-3 select-none"
    >
      {stamp.left && (
        <span
          className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-200/85 shrink-0"
          style={{ textShadow: '0 1px 6px rgba(0,0,0,0.85)' }}
        >
          {stamp.left}
        </span>
      )}
      <div className="flex-1 h-px overflow-hidden relative">
        <div
          className="w-full h-full bg-slate-200/45 origin-left"
          style={{ transform: `scaleX(${lineScale})` }}
        />
      </div>
      {stamp.right && (
        <span
          className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-slate-300/80 shrink-0 tabular-nums"
          style={{ textShadow: '0 1px 6px rgba(0,0,0,0.85)' }}
        >
          {stamp.right}
        </span>
      )}
    </div>
  );
}
