import { HairlineStampSpec } from '../types/episode';
import { clamp01, easeOutCubic, remap } from '../utils/clockEasing';

interface HairlineStampProps {
  stamp: HairlineStampSpec;
  shotProgress?: number;
}

/**
 * Corner hairline stamps flanking the top-center Beat A pill without crossing behind it:
 *   LEFT LABEL  ────         [RANK PILL]         ────  RIGHT LABEL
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
        top: '22px',
        left: '28px',
        right: '28px',
        pointerEvents: 'none',
        zIndex: 35,
        opacity,
        boxSizing: 'border-box',
      }}
      className="flex items-center justify-between gap-4 select-none"
    >
      <div className="flex items-center gap-2.5 max-w-[30vw]">
        {stamp.left && (
          <>
            <span
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-200/85 truncate"
              style={{ textShadow: '0 1px 6px rgba(0,0,0,0.9)' }}
            >
              {stamp.left}
            </span>
            <span
              className="hidden sm:block w-10 h-px bg-slate-200/45 origin-left shrink-0"
              style={{ transform: `scaleX(${lineScale})` }}
            />
          </>
        )}
      </div>

      <div className="flex items-center gap-2.5 max-w-[30vw]">
        {stamp.right && (
          <>
            <span
              className="hidden sm:block w-10 h-px bg-slate-200/45 origin-right shrink-0"
              style={{ transform: `scaleX(${lineScale})` }}
            />
            <span
              className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-slate-300/85 truncate tabular-nums"
              style={{ textShadow: '0 1px 6px rgba(0,0,0,0.9)' }}
            >
              {stamp.right}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
