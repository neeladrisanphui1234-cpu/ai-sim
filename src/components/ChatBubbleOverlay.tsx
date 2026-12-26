import { ChatBubbleSpec } from '../types/episode';
import { clamp01, easeOutBack, easeOutCubic, lerp, remap } from '../utils/clockEasing';

interface ChatBubbleOverlayProps {
  chat: ChatBubbleSpec;
  shotProgress?: number;
  shotElapsedSec?: number;
}

/**
 * Clean side phone/SMS bubble showing a citizen/minister message, animated
 * typing dots (...), and the AI faction's crisp reply.
 * Strictly driven by shotElapsedSec thresholds (0.0s in -> 0.5s dots -> 1.8s reply).
 */
export function ChatBubbleOverlay({ chat, shotProgress, shotElapsedSec }: ChatBubbleOverlayProps) {
  const t = Math.max(0, Number.isFinite(shotElapsedSec) ? shotElapsedSec! : 3.0);
  const p = clamp01(shotProgress ?? 0);
  const replyThreshold =
    chat.replyDelayMs !== undefined
      ? Math.max(0.85, Math.min(2.6, chat.replyDelayMs / 1000))
      : 1.8;

  // Deterministic timeline phases
  const cardT = easeOutCubic(remap(t, 0.0, 0.28));
  const citizenT = easeOutCubic(remap(t, 0.04, 0.34));
  const showTyping = t >= 0.5 && t < replyThreshold;
  const typingInT = easeOutCubic(remap(t, 0.5, 0.68));
  const showReply = t >= replyThreshold;
  const replyPopT = easeOutBack(remap(t, replyThreshold, replyThreshold + 0.28));
  const replyAlpha = clamp01(remap(t, replyThreshold, replyThreshold + 0.14));
  const glideScale = lerp(0.94, 1, cardT) * lerp(1.0, 1.04, p);
  const glideY = Math.sin(p * Math.PI) * -4;
  const cursorOn = Math.sin(t * 9.5) > -0.1;

  const isLeft = chat.side === 'left';
  const accent = chat.accentColor || '#38bdf8';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 box-border p-[24px]"
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', padding: 24, boxSizing: 'border-box' }}
    >
      <aside
        role="note"
        aria-label={`Dialogue: ${chat.sender} and ${chat.responder}`}
        className="pointer-events-none absolute z-30 box-border rounded-2xl border border-white/14 bg-[#090e18]/92 backdrop-blur-[12px] overflow-hidden"
        style={{
          bottom: 96,
          ...(isLeft ? { left: 32 } : { right: 32 }),
          width: 'min(380px, calc(100vw - 64px))',
          maxWidth: 'min(380px, calc(100vw - 64px))',
          opacity: cardT,
          transformOrigin: isLeft ? 'left bottom' : 'right bottom',
          transform: `translate3d(0, ${glideY.toFixed(2)}px, 0) scale(${glideScale.toFixed(4)})`,
          boxShadow: `inset 0 1px 0 ${accent}77, 0 24px 64px rgba(0, 0, 0, 0.72)`,
        }}
      >
        {/* Phone header strip */}
        <div
          className="flex items-center justify-between px-3.5 py-2 border-b border-white/10 bg-[#05080f]/78"
          style={{ borderTop: `2px solid ${accent}` }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="h-2 w-2 rounded-sm shrink-0"
              style={{ backgroundColor: accent }}
            />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-slate-200 truncate">
              {chat.channelLabel || 'LIVE DISPATCH'}
            </span>
          </div>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-slate-400 shrink-0">
            {chat.timestamp || 'LIVE'}
          </span>
        </div>

        {/* Messages */}
        <div className="p-3.5 space-y-2.5">
          {/* Incoming message (0.0s+) */}
          <div
            className="flex flex-col items-start"
            style={{
              opacity: citizenT,
              transform: `translate3d(0, ${lerp(6, 0, citizenT).toFixed(2)}px, 0)`,
            }}
          >
            <span className="mb-1 px-1 font-mono text-[9.5px] uppercase tracking-wider text-slate-400">
              {chat.sender}
            </span>
          <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-slate-800 border border-slate-700/80 px-3.5 py-2 text-[13px] font-medium text-slate-100 leading-snug shadow-sm">
            {chat.prompt}
          </div>
        </div>

        {/* Responder typing dots (0.5s .. replyThreshold) or crisp reply (>= replyThreshold) */}
        {(showTyping || showReply) && (
          <div className="flex flex-col items-end">
            <span
              className="mb-1 px-1 font-mono text-[9.5px] font-bold uppercase tracking-wider"
              style={{
                color: accent,
                opacity: showReply ? replyAlpha : typingInT,
              }}
            >
              {chat.responder}
            </span>
            {showTyping ? (
              <div
                className="inline-flex items-center gap-1 rounded-2xl rounded-tr-sm px-3.5 py-2.5 border"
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
                  const liftY = -3.8 * wave;
                  const dotAlpha = 0.42 + 0.58 * wave;
                  return (
                    <span
                      key={dotIdx}
                      className="h-1.5 w-1.5 rounded-full bg-slate-200"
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
                className="max-w-[88%] rounded-2xl rounded-tr-sm px-3.5 py-2 text-[13.5px] font-extrabold text-white leading-snug shadow-md"
                style={{
                  backgroundColor: accent,
                  color: '#0b0f1c',
                  opacity: replyAlpha,
                  transform: `scale(${lerp(0.86, 1, replyPopT).toFixed(4)}) translate3d(0, ${lerp(8, 0, replyPopT).toFixed(2)}px, 0)`,
                  transformOrigin: 'right bottom',
                }}
              >
                {chat.reply}
                <span
                  aria-hidden="true"
                  className="inline-block w-[2px] h-[0.95em] ml-1 align-[-0.12em] bg-[#0b0f1c]"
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
