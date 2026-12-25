import { HeadlineCardSpec } from '../types/episode';
import { clamp01, easeOutBack, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface HeadlineCardOverlayProps {
  card: HeadlineCardSpec;
  shotProgress: number;
  shotElapsedSec: number;
}

export function HeadlineCardOverlay({
  card,
  shotProgress,
  shotElapsedSec,
}: HeadlineCardOverlayProps) {
  const p = clamp01(shotProgress);
  const rawEnter = Math.max(remap(p, 0, 0.24), clamp01(shotElapsedSec / 0.52));
  const enterEase = easeOutBack(rawEnter);
  const exitOpacity = 1 - remap(p, 0.88, 1.0);
  const opacity = Math.min(easeOutCubic(rawEnter), exitOpacity);

  const translateY = lerp(-36, 0, enterEase);
  const rotateDeg = lerp(-3.6, -0.8, easeOutCubic(rawEnter));
  const scale = lerp(0.92, 1.0, enterEase);
  const accent = card.accentColor ?? '#991b1b';

  return (
    <div
      role="region"
      aria-label={`Front Page: ${card.headline}`}
      className="pointer-events-none fixed inset-x-0 top-[14%] z-30 flex justify-center px-4"
      style={{ opacity }}
    >
      <article
        className="w-[min(580px,92vw)] rounded-[4px] border-2 border-[#1c1917] bg-[#f6f1e6] px-6 py-5 text-[#18181b] shadow-[0_24px_60px_rgba(0,0,0,0.68),8px_8px_0_rgba(15,23,42,0.55)]"
        style={{
          transform: `translate3d(0, ${translateY.toFixed(1)}px, 0) rotate(${rotateDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
          transformOrigin: 'center center',
        }}
      >
        {/* Double editorial masthead rule */}
        <div className="border-b-2 border-[#1c1917] pb-2">
          <div className="flex items-center justify-between gap-3 border-b border-[#1c1917]/35 pb-1.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#44403c]">
              {card.edition ?? 'SPECIAL EDITION'}
            </span>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#1c1917]">
              {card.date}
            </span>
          </div>
          <div className="mt-1.5 text-center font-[var(--font-display)] text-xs sm:text-sm font-extrabold uppercase tracking-[0.28em] text-[#1c1917]">
            {card.masthead ?? 'THE CHRONICLE DISPATCH'}
          </div>
        </div>

        {/* Front-Page Headline */}
        <h2
          className="mt-3.5 text-center font-[var(--font-display)] text-2xl sm:text-[32px] font-black uppercase leading-[1.06] tracking-tight text-[#111827] [text-wrap:balance]"
          style={{ borderBottom: `2px solid ${accent}33`, paddingBottom: '0.65rem' }}
        >
          {card.headline}
        </h2>

        {/* Optional Subhead */}
        {card.subhead && (
          <p className="mt-2.5 text-center text-xs sm:text-sm font-semibold leading-snug text-[#3f3f46] [text-wrap:balance]">
            {card.subhead}
          </p>
        )}
      </article>
    </div>
  );
}
