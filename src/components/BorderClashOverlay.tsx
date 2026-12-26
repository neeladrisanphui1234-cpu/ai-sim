import { ClashSpec } from '../types/episode';
import { clamp01, easeOutCubic, remap } from '../utils/clockEasing';

interface BorderClashOverlayProps {
  clash: ClashSpec;
  projectedPoint?: { x: number; y: number; visible: boolean } | null;
  shotProgress?: number;
}

/**
 * World-projected Drone Recon Reticle locked onto the active 3D battle anchor
 * (`projectedPoint` computed from Three.js `camera.project()` every frame).
 * Zero static 2D tanks/tracers/cards.
 */
export function BorderClashOverlay({
  clash,
  projectedPoint = null,
  shotProgress,
}: BorderClashOverlayProps) {
  if (!clash.droneView) return null;

  const p = clamp01(shotProgress ?? 0.5);
  const fadeIn = easeOutCubic(remap(p, 0.0, 0.08));
  const fadeOut = 1 - easeOutCubic(remap(p, 0.93, 1.0));
  const layerOpacity = fadeIn * (p > 0.93 ? fadeOut : 1);

  const reticleX = projectedPoint?.visible ? projectedPoint.x : 50;
  const reticleY = projectedPoint?.visible ? projectedPoint.y : 50;

  return (
    <div
      className="fixed inset-0 pointer-events-none select-none overflow-hidden"
      style={{ zIndex: 28, opacity: layerOpacity }}
      aria-hidden="true"
    >
      {/* Subtle optical vignette so the 3D miniature battle pops */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(5,8,15,0) 44%, rgba(5,8,15,0.46) 94%)',
        }}
      />

      {/* World-projected Drone Recon Reticle */}
      <svg
        viewBox="0 0 120 120"
        className="absolute w-[240px] h-[240px] pointer-events-none"
        style={{
          left: `${reticleX.toFixed(2)}%`,
          top: `${reticleY.toFixed(2)}%`,
          transform: 'translate(-50%, -50%)',
          opacity: 0.44,
        }}
      >
        <circle
          cx="60"
          cy="60"
          r="42"
          fill="none"
          stroke="#facc15"
          strokeWidth="0.8"
          strokeDasharray="6 5"
          strokeOpacity="0.65"
        />
        <circle
          cx="60"
          cy="60"
          r="22"
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="0.6"
          strokeOpacity="0.55"
        />
        <line x1="6" y1="60" x2="32" y2="60" stroke="#e2e8f0" strokeWidth="0.8" />
        <line x1="88" y1="60" x2="114" y2="60" stroke="#e2e8f0" strokeWidth="0.8" />
        <line x1="60" y1="6" x2="60" y2="32" stroke="#e2e8f0" strokeWidth="0.8" />
        <line x1="60" y1="88" x2="60" y2="114" stroke="#e2e8f0" strokeWidth="0.8" />
        <circle cx="60" cy="60" r="1.6" fill="#facc15" />
      </svg>
    </div>
  );
}
