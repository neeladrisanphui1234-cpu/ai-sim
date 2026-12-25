/**
 * Deterministic pure math helpers for clock-locked documentary overlays.
 * Every animation derives directly from shotProgress (0..1) or shotElapsedSec
 * with zero wall-clock timers (setTimeout / setInterval / unpaused CSS keyframes).
 */

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function remap(value: number, inMin: number, inMax: number): number {
  const span = inMax - inMin;
  if (Math.abs(span) < 1e-6) return value >= inMax ? 1 : 0;
  return clamp01((value - inMin) / span);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

export function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function easeOutBack(t: number): number {
  const c = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}
