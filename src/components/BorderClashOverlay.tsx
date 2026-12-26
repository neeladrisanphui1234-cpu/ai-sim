import { ClashSpec } from '../types/episode';
import { clamp01, easeOutCubic, remap } from '../utils/clockEasing';

interface BorderClashOverlayProps {
  clash: ClashSpec;
  shotProgress?: number;
}

const VB_W = 160;
const VB_H = 90;

/** Tiny stylized top-down/profile armored tank silhouette (pure vector, zero heavy assets) */
function TankSilhouette({
  x,
  y,
  angleDeg,
  color,
  scale = 1,
}: {
  x: number;
  y: number;
  angleDeg: number;
  color: string;
  scale?: number;
}) {
  return (
    <g transform={`translate(${x.toFixed(2)}, ${y.toFixed(2)}) rotate(${angleDeg.toFixed(1)}) scale(${scale.toFixed(2)})`}>
      {/* Hull shadow */}
      <rect x="-2.1" y="-1.15" width="4.2" height="2.6" rx="0.4" fill="#000000" fillOpacity="0.48" />
      {/* Tracks */}
      <rect x="-2.0" y="-1.2" width="4.0" height="0.55" rx="0.18" fill="#0f172a" stroke={color} strokeWidth="0.16" />
      <rect x="-2.0" y="0.65" width="4.0" height="0.55" rx="0.18" fill="#0f172a" stroke={color} strokeWidth="0.16" />
      {/* Hull body */}
      <rect x="-1.7" y="-0.75" width="3.4" height="1.5" rx="0.24" fill="#1e293b" stroke={color} strokeWidth="0.22" />
      {/* Turret + barrel */}
      <circle cx="-0.1" cy="0" r="0.62" fill={color} fillOpacity="0.88" stroke="#f8fafc" strokeWidth="0.12" />
      <line x1="0.35" y1="0" x2="2.9" y2="0" stroke="#f8fafc" strokeWidth="0.26" strokeLinecap="round" />
    </g>
  );
}

/**
 * Stylized Border Clash / Drone-View Tactical Overlay driven purely by shotProgress (0..1).
 * Zero setTimeout/setInterval timers; 60fps-safe vector SVG.
 */
export function BorderClashOverlay({ clash, shotProgress }: BorderClashOverlayProps) {
  const p = clamp01(shotProgress ?? 0.5);
  const intensity = Math.max(0.2, Math.min(1, clash.intensity ?? 0.85));
  const attackerColor = clash.attackerColor ?? '#ef4444';
  const defenderColor = clash.defenderColor ?? '#3b82f6';
  const cx = (clash.x / 100) * VB_W;
  const cy = (clash.y / 100) * VB_H;
  const angle = clash.angleDeg ?? 0;

  const fadeIn = easeOutCubic(remap(p, 0.0, 0.08));
  const fadeOut = 1 - easeOutCubic(remap(p, 0.93, 1.0));
  const layerOpacity = fadeIn * (p > 0.93 ? fadeOut : 1);

  const droneScale = clash.droneView
    ? 1.08 + 0.14 * easeOutCubic(remap(p, 0.0, 0.65))
    : 1.0;

  // Periodic artillery impact flashes (4 deterministic pulses across shotProgress)
  const impactOffsets = [
    { x: -3.2, y: -2.4, t0: 0.12 },
    { x: 4.5, y: 1.6, t0: 0.34 },
    { x: -1.4, y: 3.1, t0: 0.58 },
    { x: 2.8, y: -2.8, t0: 0.78 },
  ];

  // Advancing tank columns along the clash axis
  const tankAdvance = p * 5.2;
  const attackerTanks = [
    { x: -15.5 + tankAdvance, y: -4.2, a: 0 },
    { x: -17.2 + tankAdvance * 0.92, y: 0.4, a: 2 },
    { x: -14.8 + tankAdvance * 1.04, y: 4.8, a: -3 },
  ];
  const defenderTanks = [
    { x: 14.5 - tankAdvance * 0.25, y: -3.6, a: 180 },
    { x: 16.0 - tankAdvance * 0.18, y: 1.2, a: 178 },
    { x: 13.8 - tankAdvance * 0.22, y: 5.1, a: 182 },
  ];

  // Fast glowing tracer arcs firing between opposing sides
  const tracers = [
    { fromX: -12.5 + tankAdvance, fromY: -4.0, toX: 11.5, toY: -2.8, color: attackerColor, phase: 0.08 },
    { fromX: 12.2, fromY: 1.2, toX: -10.5 + tankAdvance, toY: 0.5, color: defenderColor, phase: 0.28 },
    { fromX: -11.8 + tankAdvance, fromY: 4.6, toX: 10.5, toY: 3.2, color: attackerColor, phase: 0.51 },
    { fromX: 11.4, fromY: -3.4, toX: -11.2 + tankAdvance, toY: -3.2, color: defenderColor, phase: 0.72 },
  ];

  // Subtle drifting dark smoke puffs
  const smokes = [
    { x: -2.5, y: -2.1, r: 3.2, t0: 0.12 },
    { x: 4.1, y: 1.1, r: 3.8, t0: 0.34 },
    { x: -1.1, y: 2.8, r: 3.0, t0: 0.58 },
    { x: 2.6, y: -2.6, r: 3.4, t0: 0.78 },
  ];

  return (
    <div
      className="fixed inset-0 pointer-events-none select-none overflow-hidden"
      style={{ zIndex: 31, opacity: layerOpacity }}
    >
      {/* Drone-view outer vignette dimming so clash pops dramatically */}
      {clash.droneView && (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(5,8,15,0.06) 28%, rgba(5,8,15,0.72) 86%)',
          }}
        />
      )}

      {/* Tactical SVG Stage */}
      <div
        className="w-full h-full origin-center"
        style={{
          transform: clash.droneView
            ? `perspective(900px) rotateX(12deg) scale(${droneScale.toFixed(3)})`
            : undefined,
        }}
      >
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} preserveAspectRatio="xMidYMid slice" className="w-full h-full">
          <defs>
            <radialGradient id="impact-core" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff7ed" stopOpacity="1" />
              <stop offset="35%" stopColor="#fb923c" stopOpacity="0.92" />
              <stop offset="70%" stopColor="#ea580c" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ea580c" stopOpacity="0" />
            </radialGradient>
            <filter id="tracer-glow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="0.55" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g transform={`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) rotate(${angle.toFixed(1)})`}>
            {/* Contested front line */}
            <line
              x1="0"
              y1="-14"
              x2="0"
              y2="14"
              stroke={attackerColor}
              strokeWidth="0.4"
              strokeDasharray="1.8 1.2"
              strokeOpacity={0.65 * intensity}
            />

            {/* Drifting smoke puffs */}
            {smokes.map((s, idx) => {
              const age = remap(p, s.t0, Math.min(1, s.t0 + 0.42));
              if (age <= 0 || age >= 1) return null;
              const driftX = s.x + age * 4.2;
              const driftY = s.y - age * 2.8;
              const rad = s.r * (0.35 + age * 1.15);
              const op = Math.sin(age * Math.PI) * 0.48 * intensity;
              return (
                <circle
                  key={`smk-${idx}`}
                  cx={driftX}
                  cy={driftY}
                  r={rad}
                  fill="#0b0f17"
                  fillOpacity={op}
                />
              );
            })}

            {/* Tank silhouettes */}
            {attackerTanks.map((t, idx) => (
              <TankSilhouette
                key={`atk-${idx}`}
                x={t.x}
                y={t.y}
                angleDeg={t.a}
                color={attackerColor}
                scale={0.95}
              />
            ))}
            {defenderTanks.map((t, idx) => (
              <TankSilhouette
                key={`def-${idx}`}
                x={t.x}
                y={t.y}
                angleDeg={t.a}
                color={defenderColor}
                scale={0.95}
              />
            ))}

            {/* Glowing tracer arcs */}
            {tracers.map((tr, idx) => {
              const local = (p - tr.phase + 1) % 0.42;
              const t = local / 0.16;
              if (t < 0 || t > 1) return null;
              const headX = tr.fromX + (tr.toX - tr.fromX) * t;
              const headY = tr.fromY + (tr.toY - tr.fromY) * t - Math.sin(t * Math.PI) * 1.8;
              const tTail = Math.max(0, t - 0.24);
              const tailX = tr.fromX + (tr.toX - tr.fromX) * tTail;
              const tailY = tr.fromY + (tr.toY - tr.fromY) * tTail - Math.sin(tTail * Math.PI) * 1.8;
              return (
                <line
                  key={`tr-${idx}`}
                  x1={tailX}
                  y1={tailY}
                  x2={headX}
                  y2={headY}
                  stroke={tr.color}
                  strokeWidth="0.48"
                  strokeLinecap="round"
                  strokeOpacity={0.92 * intensity}
                  filter="url(#tracer-glow)"
                />
              );
            })}

            {/* Artillery impact flashes + shock rings */}
            {impactOffsets.map((imp, idx) => {
              const age = remap(p, imp.t0, Math.min(1, imp.t0 + 0.18));
              if (age <= 0 || age >= 1) return null;
              const flashOp = Math.max(0, 1 - age * 1.4) * intensity;
              const coreR = (1.6 + age * 2.8) * (0.7 + intensity * 0.4);
              const ringR = 0.8 + age * 7.2 * (0.7 + intensity * 0.4);
              return (
                <g key={`imp-${idx}`} transform={`translate(${imp.x}, ${imp.y})`}>
                  <circle cx="0" cy="0" r={coreR} fill="url(#impact-core)" opacity={flashOp} />
                  <circle
                    cx="0"
                    cy="0"
                    r={ringR}
                    fill="none"
                    stroke="#fed7aa"
                    strokeWidth="0.32"
                    opacity={(1 - age) * 0.72 * intensity}
                  />
                </g>
              );
            })}
          </g>

          {/* Whisper-faint circular Drone Recon Reticle */}
          {clash.droneView && (
            <g transform={`translate(${(VB_W / 2).toFixed(1)}, ${(VB_H / 2).toFixed(1)})`} opacity="0.48">
              <circle cx="0" cy="0" r="24" fill="none" stroke="#e2e8f0" strokeWidth="0.2" strokeDasharray="2 1.8" />
              <circle cx="0" cy="0" r="14" fill="none" stroke="#e2e8f0" strokeWidth="0.16" strokeOpacity="0.55" />
              <line x1="-29" y1="0" x2="-17" y2="0" stroke="#e2e8f0" strokeWidth="0.22" />
              <line x1="17" y1="0" x2="29" y2="0" stroke="#e2e8f0" strokeWidth="0.22" />
              <line x1="0" y1="-29" x2="0" y2="-17" stroke="#e2e8f0" strokeWidth="0.22" />
              <line x1="0" y1="17" x2="0" y2="29" stroke="#e2e8f0" strokeWidth="0.22" />
              <circle cx="0" cy="0" r="0.45" fill="#ef4444" />
            </g>
          )}
        </svg>
      </div>

      {/* Corner DRONE CAM · LIVE monospace stamp */}
      {clash.droneView && (
        <div
          style={{
            position: 'fixed',
            top: '54px',
            left: '28px',
            pointerEvents: 'none',
          }}
          className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] uppercase text-slate-200/90"
        >
          <span
            className="w-2 h-2 rounded-full bg-red-500"
            style={{ opacity: Math.sin(p * Math.PI * 10) > -0.2 ? 1 : 0.3 }}
          />
          <span style={{ textShadow: '0 1px 6px rgba(0,0,0,0.9)' }}>
            DRONE CAM · LIVE{clash.zone ? ` · ${clash.zone.toUpperCase()}` : ''}
          </span>
        </div>
      )}

      {/* Optional compact clash zone label */}
      {clash.label && (
        <div
          style={{
            position: 'fixed',
            bottom: '54px',
            left: '50%',
            transform: 'translateX(-50%)',
            pointerEvents: 'none',
          }}
          className="px-3 py-1 rounded bg-[#090e18]/80 border border-red-500/40 font-mono text-[10px] tracking-[0.18em] uppercase text-red-200 shadow-lg"
        >
          {clash.label}
        </div>
      )}
    </div>
  );
}
