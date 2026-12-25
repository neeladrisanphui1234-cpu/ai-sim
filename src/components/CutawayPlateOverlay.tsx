import { useEffect, useState } from 'react';
import { CutawayPlateSpec } from '../types/episode';
import { clamp01, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface CutawayPlateOverlayProps {
  plate: CutawayPlateSpec;
  eraLabel?: string;
  shotProgress: number;
  shotElapsedSec: number;
}

function resolvePlateUrl(plate: CutawayPlateSpec): string | null {
  if (plate.imageUrl && plate.imageUrl.trim()) return plate.imageUrl.trim();
  if (plate.plate && plate.plate.trim()) {
    const raw = plate.plate.trim();
    if (raw.startsWith('/') || /^https?:\/\//i.test(raw)) return raw;
    return `/plates/${raw}`;
  }
  return null;
}

export function CutawayPlateOverlay({
  plate,
  eraLabel,
  shotProgress,
  shotElapsedSec,
}: CutawayPlateOverlayProps) {
  const src = resolvePlateUrl(plate);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const p = clamp01(shotProgress);
  const enterT = easeOutCubic(Math.max(remap(p, 0, 0.14), clamp01(shotElapsedSec / 0.35)));
  const exitT = 1 - remap(p, 0.9, 1.0);
  const frameOpacity = Math.min(enterT, exitT);
  const frameScale = lerp(0.975, 1.0, enterT);

  // Deterministic Ken Burns pan/zoom tied strictly to shotProgress (0..1)
  const panMode = plate.panDirection ?? 'in';
  let mediaScale = lerp(1.015, 1.11, p);
  let mediaX = lerp(-0.9, 0.9, p);
  let mediaY = lerp(1.1, -1.1, p);

  if (panMode === 'out') {
    mediaScale = lerp(1.11, 1.015, p);
    mediaX = lerp(0.8, -0.8, p);
    mediaY = lerp(-0.9, 0.9, p);
  } else if (panMode === 'left') {
    mediaScale = 1.08;
    mediaX = lerp(2.2, -2.2, p);
    mediaY = lerp(0.4, -0.4, p);
  } else if (panMode === 'right') {
    mediaScale = 1.08;
    mediaX = lerp(-2.2, 2.2, p);
    mediaY = lerp(-0.4, 0.4, p);
  }

  const tagT = easeOutCubic(remap(p, 0.05, 0.24));
  const speechT = easeOutCubic(remap(p, 0.14, 0.36));
  const accent = plate.accentColor ?? '#f59e0b';
  const showImage = Boolean(src && !imgFailed);

  return (
    <div
      role="region"
      aria-label={plate.captionTag ?? 'Documentary Cutaway Plate'}
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-[#090b10]/88 p-4 sm:p-7 pb-20 sm:pb-24"
      style={{ opacity: frameOpacity }}
    >
      {/* Full-bleed Comic / Graphic-Novel Panel Frame */}
      <div
        className="relative w-full h-full max-w-[1260px] max-h-[78vh] overflow-hidden rounded-[6px] border-[3px] border-[#0f172a] bg-[#161922] shadow-[0_28px_70px_rgba(0,0,0,0.85),0_0_0_2px_rgba(246,241,230,0.22)]"
        style={{
          transform: `scale(${frameScale.toFixed(4)})`,
          transformOrigin: 'center center',
        }}
      >
        {/* Artwork or Graceful Editorial Plate Fallback */}
        {showImage ? (
          <img
            src={src!}
            alt={plate.captionTag ?? plate.speechBox ?? 'Editorial documentary plate'}
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover select-none"
            style={{
              transform: `translate3d(${mediaX.toFixed(2)}%, ${mediaY.toFixed(2)}%, 0) scale(${mediaScale.toFixed(4)})`,
              transformOrigin: 'center center',
              filter: 'contrast(1.06) saturate(0.92)',
            }}
          />
        ) : (
          <div
            className="relative h-full w-full flex flex-col items-center justify-center overflow-hidden bg-[#ece3cf] text-[#1c1917]"
            style={{
              transform: `translate3d(${(mediaX * 0.45).toFixed(2)}%, ${(mediaY * 0.45).toFixed(2)}%, 0) scale(${lerp(1, 1.04, p).toFixed(4)})`,
            }}
          >
            {/* Graphic-novel editorial linework backdrop */}
            <svg
              viewBox="0 0 800 450"
              className="absolute inset-0 h-full w-full opacity-25"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              <defs>
                <pattern id="plate-crosshatch" width="14" height="14" patternUnits="userSpaceOnUse">
                  <path d="M 0 14 L 14 0" stroke="#1c1917" strokeWidth="0.8" />
                </pattern>
              </defs>
              <rect width="800" height="450" fill="url(#plate-crosshatch)" opacity="0.24" />
              <path
                d="M0 320 L120 265 L230 295 L370 215 L495 270 L640 190 L800 250 L800 450 L0 450 Z"
                fill="#1c1917"
                opacity="0.18"
              />
              <circle cx="620" cy="112" r="46" fill="none" stroke="#1c1917" strokeWidth="2.5" strokeDasharray="6 5" />
              <line x1="60" y1="365" x2="740" y2="365" stroke="#1c1917" strokeWidth="2" />
            </svg>

            <div className="relative z-10 max-w-lg px-6 text-center">
              <div className="inline-block border-2 border-[#1c1917] bg-[#f7f3e8] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#1c1917] shadow-[3px_3px_0_#1c1917]">
                {plate.captionTag ?? eraLabel ?? 'ARCHIVAL CUTAWAY PLATE'}
              </div>
              <p className="mt-4 font-[var(--font-display)] text-xl sm:text-2xl font-bold tracking-tight text-[#1c1917] [text-wrap:balance]">
                {plate.speechBox ?? 'Editorial documentary graphic plate'}
              </p>
              {src && (
                <p className="mt-2 font-mono text-[11px] text-[#57534e]">
                  Awaiting asset: <span className="font-semibold text-[#1c1917]">{src}</span>
                </p>
              )}
            </div>
          </div>
        )}

        {/* Warm documentary vignette & subtle comic halftone/grain sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(rgba(15, 23, 42, 0.24) 1px, transparent 1px), radial-gradient(ellipse at center, transparent 48%, rgba(9, 11, 16, 0.72) 100%)',
            backgroundSize: '5px 5px, 100% 100%',
            mixBlendMode: 'multiply',
          }}
        />

        {/* Crisp inner graphic-novel ink gutter border */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 border border-[#f8fafc]/35"
        />

        {/* Top-left crisp corner caption tag (e.g. 1975 · THE EMERGENCY) */}
        {plate.captionTag && (
          <div
            className="absolute top-5 left-5 z-20 max-w-[min(420px,80vw)] border-2 border-[#0f172a] bg-[#f7f2e7] px-3.5 py-1.5 text-[#0f172a] shadow-[4px_4px_0_#0f172a]"
            style={{
              opacity: tagT,
              transform: `translate3d(${lerp(-14, 0, tagT).toFixed(1)}px, 0, 0)`,
            }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 border border-[#0f172a]"
                style={{ backgroundColor: accent }}
              />
              <span className="font-mono text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.16em]">
                {plate.captionTag}
              </span>
            </div>
          </div>
        )}

        {/* Compact speech / narration box positioned upper-right clear of bottom subtitles */}
        {plate.speechBox && (
          <div
            className="absolute top-16 sm:top-6 right-5 z-20 max-w-[min(360px,82vw)] border-2 border-[#0f172a] bg-[#fbf8f1] px-4 py-3 text-[#111827] shadow-[5px_5px_0_#0f172a]"
            style={{
              opacity: speechT,
              transform: `translate3d(0, ${lerp(-10, 0, speechT).toFixed(1)}px, 0) scale(${lerp(0.95, 1, speechT).toFixed(4)})`,
              transformOrigin: 'top right',
            }}
          >
            {plate.speaker && (
              <div
                className="mb-1 inline-block px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0f172a]"
                style={{ backgroundColor: `${accent}33` }}
              >
                {plate.speaker}
              </div>
            )}
            <p className="text-xs sm:text-sm font-semibold leading-snug text-[#1c1917] [text-wrap:balance]">
              {plate.speechBox}
            </p>
            {/* Comic tail accent */}
            <div
              aria-hidden="true"
              className="absolute -bottom-2.5 left-7 h-4 w-4 rotate-45 border-r-2 border-b-2 border-[#0f172a] bg-[#fbf8f1]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
