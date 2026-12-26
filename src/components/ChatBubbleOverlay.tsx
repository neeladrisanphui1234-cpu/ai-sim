import { ChatBubbleSpec } from '../types/episode';
import { clamp01, easeOutBack, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface ChatBubbleOverlayProps {
  chat: ChatBubbleSpec;
  eraLabel?: string;
  shotProgress?: number;
  shotElapsedSec?: number;
}

/**
 * Beat B Opaque #05080f War-Room Live Dispatch Terminal.
 * Strictly driven by shotElapsedSec thresholds (0.0s citizen -> 0.5s dots -> reply).
 */
export function ChatBubbleOverlay({
  chat,
  eraLabel,
  shotProgress,
  shotElapsedSec,
}: ChatBubbleOverlayProps) {
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 3.0);
  const p = clamp01(shotProgress ?? 0);
  const replyThreshold =
    chat.replyDelayMs !== undefined
      ? Math.max(0.85, Math.min(2.6, chat.replyDelayMs / 1000))
      : 1.8;

  const cardT = easeOutCubic(remap(t, 0.0, 0.26));
  const citizenT = easeOutCubic(remap(t, 0.04, 0.34));
  const showTyping = t >= 0.5 && t < replyThreshold;
  const typingInT = easeOutCubic(remap(t, 0.5, 0.68));
  const showReply = t >= replyThreshold;
  const replyPopT = easeOutBack(remap(t, replyThreshold, replyThreshold + 0.28));
  const replyAlpha = clamp01(remap(t, replyThreshold, replyThreshold + 0.14));
  const glideScale = lerp(0.95, 1, cardT) * lerp(1.0, 1.025, p);
  const cursorOn = Math.sin(t * 9.5) > -0.1;

  const accent = chat.accentColor || '#38bdf8';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center px-6 bg-[#05080f]"
      style={{
        backgroundImage: `radial-gradient(ellipse 62% 52% at 50% 45%, ${accent}1a 0%, #05080f 75%), linear-gradient(rgba(148, 163, 184, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.04) 1px, transparent 1px)`,
        backgroundSize: '100% 100%, 44px 44px, 44px 44px',
      }}
    >
      {/* Top shot hairline */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-white/10">
        <div
          className="h-full w-full origin-left"
          style={{
            backgroundColor: accent,
            transform: `scaleX(${p.toFixed(4)})`,
          }}
        />
      </div>

      <aside
        role="note"
        aria-label={`Dialogue: ${chat.sender} and ${chat.responder}`}
        className="pointer-events-none relative w-full max-w-[540px] rounded-2xl border border-white/16 bg-[#090e18] overflow-hidden"
        style={{
          opacity: cardT,
          transform: `translate3d(0, ${lerp(12, 0, cardT).toFixed(2)}px, 0) scale(${glideScale.toFixed(4)})`,
          boxShadow: `inset 0 1px 0 ${accent}77, 0 28px 72px rgba(0, 0, 0, 0.88)`,
        }}
      >
        {/* Terminal Header Strip */}
        <div
          className="flex items-center justify-between px-5 py-3 border-b border-white/10 bg-[#060a13]"
          style={{ borderTop: `3px solid ${accent}` }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="h-2.5 w-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: accent, boxShadow: `0 0 10px ${accent}` }}
            />
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-slate-100 truncate">
              {chat.channelLabel || 'WAR-ROOM DISPATCH'}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {eraLabel && (
              <span className="rounded-[4px] border border-[#facc15]/40 bg-[#facc15]/14 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#facc15]">
                {eraLabel}
              </span>
            )}
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-400">
              {chat.timestamp || 'LIVE'}
            </span>
          </div>
        </div>

        {/* Messages */}
        <div className="p-5 sm:p-6 space-y-4">
          {/* Incoming citizen/minister message */}
          <div
            className="flex flex-col items-start"
            style={{
              opacity: citizenT,
              transform: `translate3d(0, ${lerp(8, 0, citizenT).toFixed(2)}px, 0)`,
            }}
          >
            <span className="mb-1.5 px-1 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-400">
              {chat.sender}
            </span>
            <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-slate-800/95 border border-slate-700/80 px-4 py-3 text-[15px] sm:text-base font-medium text-slate-100 leading-snug shadow-sm">
              {chat.prompt}
            </div>
          </div>

          {/* Responder typing dots or cold AI reply */}
          {(showTyping || showReply) && (
            <div className="flex flex-col items-end">
              <span
                className="mb-1.5 px-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em]"
                style={{
                  color: accent,
                  opacity: showReply ? replyAlpha : typingInT,
                }}
              >
                {chat.responder}
              </span>
              {showTyping ? (
                <div
                  className="inline-flex items-center gap-1.5 rounded-2xl rounded-tr-sm px-4 py-3 border"
                  style={{
                    backgroundColor: `${accent}22`,
                    borderColor: `${accent}55`,
                    opacity: typingInT,
                    transform: `translate3d(0, ${lerp(6, 0, typingInT).toFixed(2)}px, 0)`,
                  }}
                  aria-label="Typing"
                >
                  {[0, 1, 2].map((dotIdx) => {
                    const wave = Math.max(0, Math.sin((t - 0.5) * Math.PI * 3.1 - dotIdx * 0.95));
                    const liftY = -4.0 * wave;
                    const dotAlpha = 0.42 + 0.58 * wave;
                    return (
                      <span
                        key={dotIdx}
                        className="h-2 w-2 rounded-full bg-slate-200"
                        style={{
                          opacity: dotAlpha,
                          transform: `translateY(${liftY.toFixed(2)}px)`,
                        }}
                      />
                    );
                  })}
                </div>
              ) : (
                <div
                  className="max-w-[88%] rounded-2xl rounded-tr-sm px-4 py-3 text-[15px] sm:text-[17px] font-extrabold leading-snug shadow-md"
                  style={{
                    backgroundColor: accent,
                    color: '#070b14',
                    opacity: replyAlpha,
                    transform: `scale(${lerp(0.88, 1, replyPopT).toFixed(4)}) translate3d(0, ${lerp(8, 0, replyPopT).toFixed(2)}px, 0)`,
                    transformOrigin: 'right bottom',
                  }}
                >
                  {chat.reply}
                  <span
                    aria-hidden="true"
                    className="inline-block w-[2.5px] h-[0.95em] ml-1.5 align-[-0.12em] bg-[#070b14]"
                    style={{ opacity: cursorOn ? 0.85 : 0 }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
