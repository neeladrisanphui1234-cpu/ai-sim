import { ResourceUtilityKind } from '../types/episode';
import { clamp01, easeOutCubic, lerp } from '../utils/clockEasing';

export type UtilityIconKind = ResourceUtilityKind;

export function detectUtilityIcons(text: string): UtilityIconKind[] {
  const hay = text.toLowerCase().replace(/[_-]+/g, ' ');
  const found: UtilityIconKind[] = [];
  if (/\b(water|well|wells|aquifer|monsoon|drought|desal|river)\b/.test(hay)) found.push('water');
  if (/\b(food|farm|farms|grain|protein|crop|crops|harvest|famine|ration)\b/.test(hay)) found.push('food');
  if (/\b(power|grid|blackout|electricity|outage|coal|solar|nuclear)\b/.test(hay)) found.push('power');
  if (/\b(heat|wet bulb|wetbulb|heatwave|thermal|temp|cooling)\b/.test(hay)) found.push('heat');
  return found.slice(0, 3);
}

const UTILITY_META: Record<UtilityIconKind, { color: string; label: string }> = {
  water: { color: '#22d3ee', label: 'WATER' },
  food: { color: '#4ade80', label: 'FOOD' },
  power: { color: '#fbbf24', label: 'POWER' },
  heat: { color: '#f87171', label: 'HEAT' },
};

function UtilityGlyph({ kind, color }: { kind: UtilityIconKind; color: string }) {
  if (kind === 'water') {
    return (
      <path
        d="M12 3.2C12 3.2 6.2 10 6.2 14.2a5.8 5.8 0 0 0 11.6 0C17.8 10 12 3.2 12 3.2Z"
        fill={`${color}28`}
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    );
  }
  if (kind === 'food') {
    return (
      <g stroke={color} strokeWidth="1.7" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 20V5" />
        <path d="M12 10c-2.8-.2-4.2-1.8-4.4-4 2.5.1 4.1 1.6 4.4 4Z" fill={`${color}30`} />
        <path d="M12 10c2.8-.2 4.2-1.8 4.4-4-2.5.1-4.1 1.6-4.4 4Z" fill={`${color}30`} />
        <path d="M12 14.5c-2.8-.2-4.2-1.8-4.4-4 2.5.1 4.1 1.6 4.4 4Z" fill={`${color}26`} />
        <path d="M12 14.5c2.8-.2 4.2-1.8 4.4-4-2.5.1-4.1 1.6-4.4 4Z" fill={`${color}26`} />
      </g>
    );
  }
  if (kind === 'power') {
    return (
      <path
        d="M13.2 2.8 5.8 13h5.4l-1 8.2L18.2 11h-5.6l.6-8.2Z"
        fill={`${color}30`}
        stroke={color}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    );
  }
  return (
    <g stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 13.8V5.5a2 2 0 1 1 4 0v8.3a3.6 3.6 0 1 1-4 0Z" fill={`${color}28`} />
      <circle cx="12" cy="16.8" r="1.4" fill={color} />
      <line x1="12" y1="8.5" x2="12" y2="15.5" stroke={color} strokeWidth="1.6" />
    </g>
  );
}

/** Deterministic dying-neon flicker curve: bright pop -> pulse -> flicker -> dim 18% */
function neonShutoffOpacity(elapsedSec: number, idx: number): number {
  const t = Math.max(0, elapsedSec - idx * 0.24);
  if (t < 0.22) return easeOutCubic(t / 0.22);
  if (t < 1.05) return 0.88 + 0.12 * Math.sin(t * 9.0);
  if (t < 1.95) {
    const f = Math.sin(t * 37.0) * Math.sin(t * 17.3 + idx);
    if (f > 0.25) return 0.92;
    if (f < -0.35) return 0.14;
    return 0.45;
  }
  const settle = clamp01((t - 1.95) / 0.35);
  return lerp(0.55, 0.18, settle);
}

interface ResourceShutoffStripProps {
  utilityKinds: UtilityIconKind[];
  shotElapsedSec?: number;
  inline?: boolean;
}

/**
 * Beat B 1 -> 2 -> 3 Neon Resource Shut-Off Icons (WATER, FOOD, POWER, HEAT).
 * Deterministically bright -> pulse -> flicker -> dim 18% via shotElapsedSec.
 */
export function ResourceShutoffStrip({
  utilityKinds,
  shotElapsedSec,
  inline = false,
}: ResourceShutoffStripProps) {
  if (!utilityKinds || utilityKinds.length === 0) return null;
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 1.0);

  return (
    <div
      className={
        inline
          ? 'flex items-center gap-2.5 select-none'
          : 'pointer-events-none fixed bottom-8 left-1/2 -translate-x-1/2 z-[34] flex items-center gap-3 select-none'
      }
      aria-label="Resource pressure indicators"
    >
      {utilityKinds.slice(0, 3).map((kind, idx) => {
        const meta = UTILITY_META[kind];
        const op = neonShutoffOpacity(t, idx);
        const popScale = easeOutCubic(clamp01((t - idx * 0.24) / 0.28));
        const isDimmed = t - idx * 0.24 > 1.85;
        const sparkRot = (t * 48 + idx * 90) % 360;

        return (
          <div key={kind} className="flex items-center gap-2">
            {idx > 0 && (
              <span className="font-mono text-[10px] font-bold text-slate-600">→</span>
            )}
            <div
              className="relative flex flex-col items-center justify-center w-12 h-12 rounded-xl bg-[#070b14] border"
              style={{
                borderColor: `${meta.color}${isDimmed ? '38' : '99'}`,
                opacity: op,
                transform: `scale(${lerp(0.75, 1.0, popScale).toFixed(3)})`,
                boxShadow: isDimmed
                  ? 'none'
                  : `0 0 18px ${meta.color}48, inset 0 0 10px ${meta.color}20`,
              }}
            >
              <svg
                viewBox="0 0 48 48"
                className="absolute inset-0 w-full h-full"
                style={{ transform: `rotate(${sparkRot.toFixed(1)}deg)` }}
              >
                <circle
                  cx="24"
                  cy="24"
                  r="21"
                  fill="none"
                  stroke={meta.color}
                  strokeWidth="0.9"
                  strokeDasharray="4 6"
                  strokeOpacity={isDimmed ? 0.35 : 0.72}
                />
              </svg>
              <svg viewBox="0 0 24 24" className="w-5 h-5">
                <UtilityGlyph kind={kind} color={meta.color} />
              </svg>
              <span
                className="font-mono text-[7px] font-bold tracking-[0.14em] leading-none mt-0.5"
                style={{ color: meta.color }}
              >
                {meta.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface NeonMicroGraphicsProps {
  utilityKinds: UtilityIconKind[];
  shotElapsedSec?: number;
}

/**
 * Renders Beat B 1 -> 2 -> 3 neon resource shut-off icons ONLY (zero Beat A screen stickers).
 */
export function NeonMicroGraphics({
  utilityKinds,
  shotElapsedSec,
}: NeonMicroGraphicsProps) {
  if (!utilityKinds || utilityKinds.length === 0) return null;
  return <ResourceShutoffStrip utilityKinds={utilityKinds} shotElapsedSec={shotElapsedSec} />;
}
