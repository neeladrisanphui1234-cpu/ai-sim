import { ClashSpec } from '../types/episode';
import { clamp01, easeOutCubic, remap } from '../utils/clockEasing';

interface BorderClashOverlayProps {
  clash: ClashSpec;
  shotProgress?: number;
}

/**
 * Minimal Drone-View optical lens frame only (zero 2D tanks/tracers/boxes).
 * All live battles (tanks, planes, naval fleets, convoys, satellites) render
 * directly inside the 3D Asian Theater diorama via MiniBattleLayer.ts.
 */
export function BorderClashOverlay({ clash, shotProgress }: BorderClashOverlayProps) {
  if (!clash.droneView) return null;

  const p = clamp01(shotProgress ?? 0.5);
  const fadeIn = easeOutCubic(remap(p, 0.0, 0.08));
  const fadeOut = 1 - easeOutCubic(remap(p, 0.93, 1.0));
  const layerOpacity = fadeIn * (p > 0.93 ? fadeOut : 1);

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
            'radial-gradient(circle at 50% 50%, rgba(5,8,15,0) 42%, rgba(5,8,15,0.48) 92%)',
        }}
      />

      {/* Whisper-faint circular Drone Recon Reticle */}
      <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className="w-full h-full">
        <g transform="translate(80, 45)" opacity="0.28">
          <circle cx="0" cy="0" r="22" fill="none" stroke="#e2e8f0" strokeWidth="0.18" strokeDasharray="2 2" />
          <circle cx="0" cy="0" r="12" fill="none" stroke="#e2e8f0" strokeWidth="0.14" strokeOpacity="0.5" />
          <line x1="-27" y1="0" x2="-15" y2="0" stroke="#e2e8f0" strokeWidth="0.18" />
          <line x1="15" y1="0" x2="27" y2="0" stroke="#e2e8f0" strokeWidth="0.18" />
          <line x1="0" y1="-27" x2="0" y2="-15" stroke="#e2e8f0" strokeWidth="0.18" />
          <line x1="0" y1="15" x2="0" y2="27" stroke="#e2e8f0" strokeWidth="0.18" />
          <circle cx="0" cy="0" r="0.38" fill="#ef4444" />
        </g>
      </svg>
    </div>
  );
}
