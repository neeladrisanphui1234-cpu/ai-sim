import { useSyncExternalStore } from 'react';
import type { ShotClockSnapshot } from './ShotClockOverlayLayer';

interface NarratorSubtitleProps {
  caption: string;
  dockTop?: boolean;
  subscribeClock: (listener: () => void) => () => void;
  getClockSnapshot: () => ShotClockSnapshot;
}

const MAX_CHUNK_CHARS = 86;
const MAX_CHUNK_WORDS = 15;

/**
 * Splits a caption at word boundaries into balanced blocks that fit cleanly
 * within 2 short lines at 16:9 desktop widths—zero .slice() or ellipsis truncation.
 */
function splitCaptionBlocks(words: string[]): string[][] {
  if (words.length === 0) return [];
  const blocks: string[][] = [];
  let current: string[] = [];
  let charLen = 0;

  for (const w of words) {
    const nextLen = current.length === 0 ? w.length : charLen + 1 + w.length;
    if (
      current.length > 0 &&
      (nextLen > MAX_CHUNK_CHARS || current.length >= MAX_CHUNK_WORDS)
    ) {
      blocks.push(current);
      current = [w];
      charLen = w.length;
    } else {
      current.push(w);
      charLen = nextLen;
    }
  }
  if (current.length > 0) {
    blocks.push(current);
  }
  return blocks;
}

/**
 * YouTube-ready lower-third narrator subtitle pill:
 * - Max 2 short lines per caption block (word-boundary paging, zero truncation/ellipsis)
 * - High-contrast dark translucent pill (rgba(15, 23, 42, 0.82)) + subtle border/shadow
 * - Safe bottom margin (28px–32px), centered max width 78%
 * - Subtle word/phrase progression highlight locked strictly to shotProgress (0..1)
 */
export function NarratorSubtitle({
  caption,
  dockTop = false,
  subscribeClock,
  getClockSnapshot,
}: NarratorSubtitleProps) {
  const clock = useSyncExternalStore(subscribeClock, getClockSnapshot, getClockSnapshot);
  const progress = clock.clockActive ? Math.max(0, Math.min(1, clock.progress)) : 1;

  const trimmed = caption.trim();
  const allWords = trimmed ? trimmed.split(/\s+/) : [];
  const blocks = splitCaptionBlocks(allWords);
  const leadProg = allWords.length > 0 ? Math.min(1, progress * 1.06) : 1;
  const blockIdx =
    blocks.length > 0 ? Math.min(blocks.length - 1, Math.floor(leadProg * blocks.length)) : 0;
  const visibleWords = blocks[blockIdx] ?? allWords;

  const blockSpan = blocks.length > 0 ? 1 / blocks.length : 1;
  const blockLocalProg =
    blocks.length > 1
      ? Math.max(0, Math.min(1, (leadProg - blockIdx * blockSpan) / blockSpan))
      : leadProg;
  const activeWordIdx =
    visibleWords.length > 0
      ? Math.min(visibleWords.length - 1, Math.floor(blockLocalProg * visibleWords.length))
      : 0;

  return (
    <div
      role="region"
      aria-label="Narrator subtitle"
      className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 overflow-hidden w-fit max-w-[78%] md:max-w-[min(78%,780px)] rounded-2xl border border-white/15 bg-[rgba(9,14,24,0.88)] backdrop-blur-[12px] px-5 py-2.5 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_46px_rgba(0,0,0,0.68)] ${
        dockTop ? 'top-4' : 'bottom-7 md:bottom-8'
      }`}
    >
      {/* Thin shot-progress hairline synced strictly to shotProgress */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-white/12">
        <div
          className="h-full w-full origin-left bg-[#facc15]"
          style={{ transform: `scaleX(${progress.toFixed(4)})` }}
        />
      </div>

      <p className="text-[13px] md:text-[15px] font-semibold tracking-[0.005em] leading-[1.38] text-slate-50 whitespace-normal [word-break:normal] [overflow-wrap:normal] text-balance">
        {visibleWords.map((word, idx) => {
          const isCurrent = clock.clockActive && idx === activeWordIdx;
          const isSpoken = !clock.clockActive || idx <= activeWordIdx;
          return (
            <span
              key={`${blockIdx}-${idx}-${word}`}
              className={
                isCurrent
                  ? 'text-[#facc15]'
                  : isSpoken
                    ? 'text-slate-50'
                    : 'text-slate-300/72'
              }
            >
              {idx > 0 ? ` ${word}` : word}
            </span>
          );
        })}
      </p>
    </div>
  );
}
