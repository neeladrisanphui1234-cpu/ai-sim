import { AtmosphereMode } from '../types/episode';
import { clamp01, easeOutCubic, remap } from '../utils/clockEasing';

interface AtmosphereTintProps {
  atmosphere: AtmosphereMode;
  shotProgress?: number;
}

/**
 * Subtle full-screen CSS radial tint driven purely by shotProgress (0..1).
 * pointer-events: none; opacity ~0.10–0.18 so the 3D scene remains crisp.
 */
export function AtmosphereTint({ atmosphere, shotProgress }: AtmosphereTintProps) {
  if (atmosphere === 'clean') return null;

  const p = clamp01(shotProgress ?? 1);
  const fadeIn = easeOutCubic(remap(p, 0.0, 0.14));
  const fadeOut = 1 - easeOutCubic(remap(p, 0.88, 1.0));
  const envelope = fadeIn * (p > 0.88 ? fadeOut : 1);

  let background = '';
  let maxOpacity = 0.15;

  if (atmosphere === 'heatwave') {
    background =
      'radial-gradient(circle at 50% 42%, rgba(251, 146, 60, 0.42) 0%, rgba(234, 88, 12, 0.72) 62%, rgba(124, 45, 18, 0.9) 100%)';
    maxOpacity = 0.16;
  } else if (atmosphere === 'solar_dim') {
    background =
      'radial-gradient(circle at 50% 30%, rgba(148, 163, 184, 0.25) 0%, rgba(30, 58, 138, 0.65) 58%, rgba(15, 23, 42, 0.92) 100%)';
    maxOpacity = 0.18;
  } else if (atmosphere === 'war_red') {
    background =
      'radial-gradient(circle at 50% 50%, rgba(239, 68, 68, 0.08) 28%, rgba(185, 28, 28, 0.75) 82%, rgba(69, 10, 10, 0.95) 100%)';
    maxOpacity = 0.17;
  }

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 22,
        background,
        opacity: maxOpacity * envelope,
      }}
    />
  );
}
