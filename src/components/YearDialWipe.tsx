import { clamp01, easeInOutCubic, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface YearDialWipeProps {
  year: string | number;
  title: string;
  subtitle?: string;
  color?: string;
  shotProgress?: number;
  shotElapsedSec?: number;
}

/**
 * Solid-color circular wipe transition displaying a bold year + 2–4 word chapter title
 * (e.g., "1975: The Emergency", "1991: The Crisis").
 * Driven purely by shotProgress (0..1): circular wipe open -> hold -> circular wipe out.
 */
export function YearDialWipe({
  year,
  title,
  subtitle,
  color = '#05080f',
  shotProgress,
}: YearDialWipeProps) {
  const p = clamp01(shotProgress ?? 0.5);

  // Phases: 0..0.22 open wipe, 0.22..0.78 hold label, 0.78..1.00 wipe out
  const openT = easeOutCubic(remap(p, 0.0, 0.22));
  const closeT = easeInOutCubic(remap(p, 0.78, 1.0));
  const isClosing = p >= 0.78;

  const radiusPct = isClosing ? lerp(150, 0, closeT) : lerp(0, 150, openT);
  const backdropOpacity = isClosing ? lerp(1, 0, closeT) : lerp(0.96, 1, openT);

  const titleIn = easeOutCubic(remap(p, 0.06, 0.24));
  const titleOut = easeInOutCubic(remap(p, 0.74, 0.94));
  const titleOpacity = p < 0.74 ? titleIn : 1 - titleOut;
  const titleY = p < 0.74 ? lerp(14, 0, titleIn) : lerp(0, -10, titleOut);
  const titleScale = p < 0.74 ? lerp(0.94, 1, titleIn) : lerp(1, 1.03, titleOut);

  const ringScale = isClosing ? lerp(1, 0.88, closeT) : lerp(0.82, 1, openT);
  const ringRotDeg = p * 36;

  return (
    <div
      role="region"
      aria-label={`${year}: ${title}`}
      className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center"
      style={{
        backgroundColor: color,
        backgroundImage:
          'radial-gradient(ellipse 68% 58% at 50% 44%, rgba(11, 18, 32, 0.85) 0%, rgba(5, 8, 15, 0.92) 82%)',
        clipPath: `circle(${radiusPct.toFixed(2)}% at 50% 50%)`,
        opacity: backdropOpacity,
      }}
    >
      {/* Subtle concentric hairline dial rings */}
      <div
        aria-hidden="true"
        className="absolute w-[340px] h-[340px] md:w-[460px] md:h-[460px] rounded-full border border-white/14"
        style={{
          transform: `scale(${ringScale.toFixed(4)}) rotate(${ringRotDeg.toFixed(2)}deg)`,
        }}
      />
      <div
        aria-hidden="true"
        className="absolute w-[240px] h-[240px] md:w-[320px] md:h-[320px] rounded-full border border-dashed border-[#facc15]/35"
        style={{
          transform: `scale(${ringScale.toFixed(4)}) rotate(${(-ringRotDeg * 1.35).toFixed(2)}deg)`,
        }}
      />

      <div
        className="relative text-center px-6 max-w-2xl"
        style={{
          opacity: titleOpacity,
          transform: `translate3d(0, ${titleY.toFixed(2)}px, 0) scale(${titleScale.toFixed(4)})`,
        }}
      >
        <div className="font-mono text-6xl md:text-8xl font-black tracking-tight text-[#facc15] tabular-nums leading-none drop-shadow-[0_12px_36px_rgba(0,0,0,0.85)]">
          {year}
        </div>
        <div className="mt-3 font-[var(--font-display)] text-2xl md:text-4xl font-extrabold tracking-tight text-white uppercase leading-tight">
          {title}
        </div>
        {subtitle && (
          <div className="mt-2 font-mono text-xs md:text-sm uppercase tracking-[0.18em] text-slate-300">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
