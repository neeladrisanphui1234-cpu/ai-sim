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
  const rawEnter = Math.max(remap(p, 0, 0.24), clamp01(shotElapsedSec / 0.38));
  const enterEase = easeOutBack(rawEnter);
  const exitOpacity = 1 - remap(p, 0.88, 1.0);
  const opacity = Math.min(easeOutCubic(rawEnter), exitOpacity);

  const translateY = lerp(-24, 0, enterEase);
  const rotateDeg = lerp(-3.2, -0.75, easeOutCubic(rawEnter));
  const scale = lerp(0.94, 1.0, enterEase);
  const accent = card.accentColor ?? '#991b1b';

  return (
    <div
      role="region"
      aria-label={`Front Page: ${card.headline}`}
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center px-4 bg-[#05080f]"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 68% 58% at 50% 45%, rgba(15, 23, 42, 0.85) 0%, #05080f 80%), linear-gradient(rgba(148, 163, 184, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.04) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 44px 44px, 44px 44px',
      }}
    >
      <article
        className="w-[min(580px,92vw)] rounded-[6px] border-2 border-[#1c1917] bg-[#f3ede0] px-6 py-5 text-[#1c1917] shadow-[inset_0_1px_0_rgba(255,255,255,0.72),0_24px_64px_rgba(0,0,0,0.72),7px_7px_0_rgba(5,8,15,0.7)]"
        style={{
          opacity,
          transform: `translate3d(0, ${translateY.toFixed(1)}px, 0) rotate(${rotateDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
          transformOrigin: 'center center',
        }}
      >
        {/* Double editorial masthead rule */}
        <div className="border-b-2 border-[#1c1917] pb-2">
          <div className="flex items-center justify-between gap-3 border-b border-[#1c1917]/30 pb-1.5">
            <span className="inline-block bg-[#facc15]/65 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#1c1917]">
              {card.edition ?? 'SPECIAL EDITION'}
            </span>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#44403c]">
              {card.date}
            </span>
          </div>
          <div className="mt-1.5 text-center font-[var(--font-display)] text-xs sm:text-sm font-extrabold uppercase tracking-[0.28em] text-[#1c1917]">
            {card.masthead ?? 'THE CHRONICLE DISPATCH'}
          </div>
        </div>

        {/* Front-Page Headline */}
        <h2
          className="mt-3.5 text-center font-[var(--font-display)] text-2xl sm:text-[32px] font-black uppercase leading-[1.06] tracking-tight text-[#1c1917] [text-wrap:balance]"
          style={{ borderBottom: `2px solid ${accent}44`, paddingBottom: '0.65rem' }}
        >
          {card.headline}
        </h2>

        {/* Optional Subhead */}
        {card.subhead && (
          <p className="mt-2.5 text-center text-xs sm:text-sm font-semibold leading-snug text-[#44403c] [text-wrap:balance]">
            {card.subhead}
          </p>
        )}
      </article>
    </div>
  );
}
