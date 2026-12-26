import { BloodlineSpec } from '../types/episode';
import { clamp01, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface BloodlineCardProps {
  bloodline: BloodlineSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
}

type PortraitArchetype = 'young' | 'adult' | 'elder' | 'future';

function pickPortraitArchetype(bloodline: BloodlineSpec): PortraitArchetype {
  const genNum = Number(String(bloodline.generation).replace(/[^\d]/g, ''));
  const ageNum = Number(String(bloodline.age).replace(/[^\d]/g, ''));
  const yearNum = Number(String(bloodline.year).replace(/[^\d]/g, ''));

  if ((Number.isFinite(genNum) && genNum >= 4) || (Number.isFinite(yearNum) && yearNum >= 2095)) {
    return 'future';
  }
  if (Number.isFinite(ageNum) && ageNum > 0) {
    if (ageNum < 26) return 'young';
    if (ageNum >= 56) return 'elder';
    return 'adult';
  }
  if (Number.isFinite(genNum) && genNum >= 3) return 'young';
  return 'adult';
}

function EditorialPortraitSvg({
  archetype,
  rimColor,
  isLost,
  gradId,
}: {
  archetype: PortraitArchetype;
  rimColor: string;
  isLost: boolean;
  gradId: string;
}) {
  const skinFill = isLost ? '#1e293b' : archetype === 'future' ? '#c8a88b' : '#c69873';
  const skinShade = isLost ? '#0f172a' : '#9a6e4c';
  const hairFill = isLost
    ? '#334155'
    : archetype === 'elder'
      ? '#cbd5e1'
      : archetype === 'future'
        ? '#0f172a'
        : '#171923';
  const coatFill = isLost ? '#1e293b' : '#111827';
  const lineStroke = isLost ? '#7f1d1d' : rimColor;

  return (
    <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
      <defs>
        <radialGradient id={gradId} cx="50%" cy="28%" r="65%">
          <stop offset="0%" stopColor={rimColor} stopOpacity={isLost ? 0.2 : 0.45} />
          <stop offset="100%" stopColor="#05080f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" fill="#060b14" />
      <rect width="64" height="64" fill={`url(#${gradId})`} />

      <circle cx="32" cy="25" r="19" fill="none" stroke={lineStroke} strokeOpacity="0.22" strokeWidth="0.9" strokeDasharray="2 2.5" />

      <path
        d="M 10 64 C 11 49 19 42 32 42 C 45 42 53 49 54 64 Z"
        fill={coatFill}
        stroke={lineStroke}
        strokeWidth="1.2"
        strokeOpacity={isLost ? 0.55 : 0.85}
      />
      {archetype === 'elder' ? (
        <path d="M 22 44 L 32 54 L 42 44" fill="none" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" />
      ) : archetype === 'future' ? (
        <>
          <path d="M 21 44 L 32 50 L 43 44" fill="none" stroke={rimColor} strokeWidth="1.4" />
          <line x1="25" y1="53" x2="39" y2="53" stroke={rimColor} strokeWidth="1.1" strokeOpacity="0.7" />
        </>
      ) : (
        <path d="M 25 43 L 32 51 L 39 43" fill="none" stroke={rimColor} strokeOpacity="0.7" strokeWidth="1.3" />
      )}

      <rect x="27.5" y="34" width="9" height="10" rx="3.5" fill={skinShade} />

      <path
        d={
          archetype === 'young'
            ? 'M 21 24 C 21 15.5 25.5 11.5 32 11.5 C 38.5 11.5 43 15.5 43 24 C 43 32 38.2 37.2 32 37.2 C 25.8 37.2 21 32 21 24 Z'
            : 'M 20.5 23.5 C 20.5 15 25.2 11 32 11 C 38.8 11 43.5 15 43.5 23.5 C 43.5 32.5 38.5 38 32 38 C 25.5 38 20.5 32.5 20.5 23.5 Z'
        }
        fill={skinFill}
        stroke={lineStroke}
        strokeWidth={isLost ? '1.1' : '0.8'}
        strokeOpacity="0.65"
      />

      {archetype === 'young' && (
        <path
          d="M 19.5 24 C 19 13 24.8 8.5 32.5 9 C 39.8 9.4 44.5 13.8 44 23.5 C 42 18.2 37.5 16.2 32.5 16.5 C 27.2 16.8 23.2 19 19.5 24 Z"
          fill={hairFill}
        />
      )}
      {archetype === 'adult' && (
        <path
          d="M 19.8 23 C 19.5 13.2 25 9.2 32 9.2 C 39 9.2 44.2 13.4 44.2 23 C 42.5 17.5 38.2 15.6 32 15.6 C 25.8 15.6 21.6 17.6 19.8 23 Z"
          fill={hairFill}
        />
      )}
      {archetype === 'elder' && (
        <path
          d="M 20 22.5 C 20 13.5 25.5 9.8 32 9.8 C 38.5 9.8 44 13.5 44 22.5 C 42 18.5 38 16.8 32 16.8 C 26 16.8 22 18.5 20 22.5 Z"
          fill={hairFill}
        />
      )}
      {archetype === 'future' && (
        <path
          d="M 20 21.5 C 20.5 12.2 25.8 8.8 32 8.8 C 38.2 8.8 43.5 12.2 44 21.5 C 41.2 16.2 36.8 14.8 32 14.8 C 27.2 14.8 22.8 16.2 20 21.5 Z"
          fill={hairFill}
        />
      )}

      {archetype === 'future' ? (
        <>
          <rect
            x="22.5"
            y="21.5"
            width="19"
            height="5.2"
            rx="2.6"
            fill={rimColor}
            fillOpacity={isLost ? 0.18 : 0.36}
            stroke={rimColor}
            strokeWidth="1.05"
          />
          <line x1="25.5" y1="24.1" x2="30.2" y2="24.1" stroke="#f8fafc" strokeWidth="1.1" strokeLinecap="round" opacity="0.85" />
          <line x1="34.2" y1="24.1" x2="38.5" y2="24.1" stroke="#f8fafc" strokeWidth="1.1" strokeLinecap="round" opacity="0.85" />
        </>
      ) : (
        <>
          <path d="M 24.2 21.4 Q 27 20.1 29.8 21.2" fill="none" stroke={hairFill} strokeWidth="1.2" strokeLinecap="round" />
          <path d="M 34.2 21.2 Q 37 20.1 39.8 21.4" fill="none" stroke={hairFill} strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="27.2" cy="24.2" r="1.45" fill="#0f172a" />
          <circle cx="36.8" cy="24.2" r="1.45" fill="#0f172a" />
          {!isLost && (
            <>
              <circle cx="27.6" cy="23.8" r="0.45" fill="#f8fafc" />
              <circle cx="37.2" cy="23.8" r="0.45" fill="#f8fafc" />
            </>
          )}
          {archetype === 'elder' && (
            <g stroke="#e2e8f0" strokeWidth="0.95" fill="none" opacity="0.85">
              <circle cx="27.2" cy="24.3" r="3.4" />
              <circle cx="36.8" cy="24.3" r="3.4" />
              <line x1="30.6" y1="24.3" x2="33.4" y2="24.3" />
            </g>
          )}
        </>
      )}

      <path d="M 32 25.5 L 31.3 29.1 L 32.8 29.4" fill="none" stroke={skinShade} strokeWidth="0.9" strokeLinecap="round" />
      <path
        d={isLost ? 'M 28.8 33.4 Q 32 32.2 35.2 33.4' : 'M 28.4 32.4 Q 32 34.4 35.6 32.4'}
        fill="none"
        stroke={isLost ? '#991b1b' : '#5b3722'}
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Beat B Opaque #05080f archival human-anchor portrait stage.
 * Zero 3D WebGL bleed-through; centered portrait card + waveform + milestone stamp.
 */
export function BloodlineCard({
  bloodline,
  shotProgress,
  shotElapsedSec,
}: BloodlineCardProps) {
  const p = clamp01(shotProgress ?? 1);
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 10);
  const fadeIn = easeOutCubic(Math.max(remap(p, 0.0, 0.1), clamp01(t / 0.28)));
  const fadeOut = 1 - easeOutCubic(remap(p, 0.94, 1.0));
  const cardOpacity = fadeIn * (p > 0.94 ? fadeOut : 1);

  const isLost = bloodline.status === 'lost';
  const isNew = bloodline.status === 'new';
  const isSpeaking = !isLost && p < 0.94;
  const rimColor = isLost ? '#ef4444' : bloodline.factionColor || '#38bdf8';
  const borderColor = isLost ? 'rgba(239, 68, 68, 0.52)' : `${rimColor}66`;

  const archetype = pickPortraitArchetype(bloodline);
  const breathScale = isSpeaking ? 1.0 + 0.032 * (0.5 + 0.5 * Math.sin(t * 2.4)) : 1.0;
  const ringPulse = isSpeaking ? 0.55 + 0.45 * Math.sin(t * 6.5) : 0;

  const waveBars = [0, 1, 2, 3, 4].map((idx) => {
    if (!isSpeaking) return 3;
    const h = 5 + 11 * Math.abs(Math.sin(t * (7.2 + idx * 1.45) + idx * 1.1));
    return Math.round(h);
  });

  const genTag = [
    `GEN ${bloodline.generation}`,
    bloodline.name.toUpperCase(),
    bloodline.age !== '' ? `AGE ${bloodline.age}` : '',
    bloodline.year !== '' ? String(bloodline.year) : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const gradId = `bl-rim-${bloodline.name.replace(/\W+/g, '')}-${archetype}`;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center px-6 bg-[#05080f]"
      style={{
        backgroundImage: `radial-gradient(ellipse 62% 52% at 50% 45%, ${rimColor}18 0%, #05080f 75%), linear-gradient(rgba(148, 163, 184, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.04) 1px, transparent 1px)`,
        backgroundSize: '100% 100%, 44px 44px, 44px 44px',
      }}
    >
      {/* Top shot hairline */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-white/10">
        <div
          className="h-full w-full origin-left"
          style={{
            backgroundColor: rimColor,
            transform: `scaleX(${p.toFixed(4)})`,
          }}
        />
      </div>

      <aside
        role="note"
        aria-label={`Bloodline: ${bloodline.name}`}
        style={{
          opacity: cardOpacity,
          borderColor,
          transform: `translate3d(0, ${lerp(14, 0, fadeIn).toFixed(2)}px, 0) scale(${lerp(0.95, 1, fadeIn).toFixed(4)})`,
          boxShadow: `inset 0 1px 0 ${rimColor}55, 0 28px 72px rgba(0, 0, 0, 0.88)`,
        }}
        className="w-full max-w-[580px] flex flex-col sm:flex-row items-center gap-5 rounded-2xl border bg-[#090e18] px-6 py-5 select-none"
      >
        {/* Expressive SVG Editorial Portrait */}
        <div className="relative shrink-0 w-24 h-24 flex items-center justify-center">
          {isSpeaking && (
            <span
              className="absolute -inset-1.5 rounded-2xl border-2"
              style={{
                borderColor: rimColor,
                opacity: 0.28 + ringPulse * 0.55,
                transform: `scale(${(1 + ringPulse * 0.06).toFixed(3)})`,
                boxShadow: `0 0 ${Math.round(12 + ringPulse * 16)}px ${rimColor}55`,
              }}
            />
          )}
          <div
            className="relative w-24 h-24 rounded-xl overflow-hidden bg-[#05080f] border"
            style={{
              borderColor: `${rimColor}77`,
              boxShadow: isLost ? 'none' : `0 0 22px ${rimColor}30`,
            }}
          >
            <div
              className="w-full h-full origin-center"
              style={{ transform: `scale(${breathScale.toFixed(4)})` }}
            >
              <EditorialPortraitSvg
                archetype={archetype}
                rimColor={rimColor}
                isLost={isLost}
                gradId={gradId}
              />
            </div>
            {isNew && (
              <span
                className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-emerald-400"
                style={{ boxShadow: '0 0 8px rgba(52,211,153,0.9)' }}
              />
            )}
          </div>
        </div>

        <div className="min-w-0 flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="rounded-[4px] border border-[#facc15]/40 bg-[#facc15]/14 px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#facc15] truncate"
              >
                {genTag}
              </span>
              {isLost && (
                <span className="shrink-0 rounded px-1.5 py-0.5 bg-red-950 border border-red-600/70 font-mono text-[9px] font-bold uppercase tracking-wider text-red-300">
                  LOST
                </span>
              )}
              {isNew && (
                <span className="shrink-0 rounded px-1.5 py-0.5 bg-emerald-950 border border-emerald-500/60 font-mono text-[9px] font-bold uppercase tracking-wider text-emerald-300">
                  NEW
                </span>
              )}
            </div>

            {isSpeaking && (
              <div className="flex items-end gap-[2.5px] h-4 shrink-0" aria-hidden="true">
                {waveBars.map((barH, idx) => (
                  <span
                    key={idx}
                    className="w-[3px] rounded-full"
                    style={{
                      height: `${barH}px`,
                      backgroundColor: rimColor,
                      opacity: 0.9,
                    }}
                  />
                ))}
              </div>
            )}
          </div>
          <p className="font-[var(--font-display)] text-lg sm:text-xl font-bold text-slate-100 leading-snug">
            “{bloodline.line}”
          </p>
        </div>
      </aside>
    </div>
  );
}
