import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { NewspaperEdition } from '../data/fateEngine';
import { EraFateVerdict } from '../types/episode';

interface NewspaperSlamOverlayProps {
  edition: NewspaperEdition;
  fateVerdict?: EraFateVerdict;
  onMarkerSwipe?: () => void;
  onClose: () => void;
}

export function NewspaperSlamOverlay({
  edition,
  fateVerdict,
  onMarkerSwipe,
  onClose,
}: NewspaperSlamOverlayProps) {
  // 0.0-0.6s: crisp full newspaper drop; 0.6-1.6s+: background blurs (blur(3px)) & dims, key headline lifts ~1.12x with yellow highlighter sweep
  const [phase, setPhase] = useState<'drop' | 'lift'>('drop');
  const markerSwipeRef = useRef(onMarkerSwipe);
  markerSwipeRef.current = onMarkerSwipe;

  useEffect(() => {
    setPhase('drop');
    const timer = window.setTimeout(() => {
      setPhase('lift');
      markerSwipeRef.current?.();
    }, 600);
    return () => clearTimeout(timer);
  }, [edition.headline, edition.issueNumber]);

  const isLifted = phase === 'lift';

  // Split headline around the circled/highlighted key phrase so viewers catch the punchline cleanly
  const idx = edition.headline.indexOf(edition.circledPhrase);
  const hasPhrase = idx >= 0 && edition.circledPhrase.length > 0;
  const fallbackWords = edition.headline.trim().split(/\s+/);
  const fallbackPunch =
    fallbackWords.length > 3 ? fallbackWords.slice(-3).join(' ') : edition.headline;
  const fallbackIdx =
    !hasPhrase && fallbackPunch.length > 0 ? edition.headline.lastIndexOf(fallbackPunch) : -1;

  const before = hasPhrase
    ? edition.headline.slice(0, idx)
    : fallbackIdx >= 0
      ? edition.headline.slice(0, fallbackIdx)
      : '';
  const match = hasPhrase
    ? edition.headline.slice(idx, idx + edition.circledPhrase.length)
    : fallbackIdx >= 0
      ? fallbackPunch
      : edition.headline;
  const after = hasPhrase
    ? edition.headline.slice(idx + edition.circledPhrase.length)
    : fallbackIdx >= 0
      ? edition.headline.slice(fallbackIdx + fallbackPunch.length)
      : '';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#06080e]/92 p-5"
      role="dialog"
      aria-modal="true"
      aria-label={edition.masthead || 'Simulation Chronicle Edition'}
      onClick={onClose}
    >
      <article
        onClick={(e) => e.stopPropagation()}
        className="newspaper-slam relative w-full max-w-4xl rounded-sm border-2 border-[#3b3326] bg-[#ede2c8] text-[#171614] shadow-[0_28px_80px_rgba(0,0,0,0.88)] overflow-visible"
        style={{
          backgroundImage:
            'radial-gradient(rgba(24, 24, 27, 0.08) 1px, transparent 0), linear-gradient(180deg, rgba(255,250,235,0.44) 0%, rgba(212,195,160,0.35) 100%)',
          backgroundSize: '6px 6px, 100% 100%',
        }}
      >
        {/* Top Close */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Newspaper"
          className="absolute top-3.5 right-3.5 p-1.5 rounded text-[#44403c] hover:text-black hover:bg-black/10 transition-colors z-40"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Broadsheet Masthead: crisp 0.0-0.6s, smoothly blurs (blur(3px)) & dims 0.6-1.6s */}
        <div
          className={`px-7 pt-5 pb-3 border-b-4 border-double border-[#1c1917]/60 text-center select-none pointer-events-none transition-all duration-[900ms] ease-out ${
            isLifted ? 'opacity-35' : 'opacity-100'
          }`}
          style={{ filter: isLifted ? 'blur(3px)' : 'blur(0px)' }}
        >
          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em] text-[#44403c] border-b border-[#1c1917]/35 pb-1.5 mb-2">
            <span>{edition.issueNumber}</span>
            <span className="font-bold text-[#991b1b]">{edition.subhead}</span>
            <span>{edition.dateLine}</span>
          </div>

          <h2 className="font-serif text-3xl md:text-5xl font-black tracking-tight text-[#111111] uppercase">
            {edition.masthead}
          </h2>
        </div>

        {/* Hero Headline Band: crisp in drop phase -> lifts in Z, scales ~1.12x & highlighter sweeps during 0.6-1.6s */}
        <div
          className={`relative z-30 -mx-2 px-9 py-6 border-y-2 border-[#1c1917] transition-all duration-[950ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isLifted
              ? 'bg-[#fcf6e5] shadow-[0_28px_68px_rgba(0,0,0,0.58)]'
              : 'bg-[#f4ebd3] shadow-none'
          }`}
          style={{
            transform: isLifted
              ? 'perspective(960px) translate3d(0px, -4px, 54px) scale(1.12) rotate(0.9deg)'
              : 'perspective(960px) translate3d(0px, 0px, 0px) scale(1) rotate(0deg)',
          }}
        >
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-[#7c2d12] mb-2">
            {edition.masthead} · Front Page Dispatch
          </div>

          <h3 className="font-serif text-2xl md:text-4xl font-black leading-[1.14] tracking-tight text-[#111111] uppercase">
            {before}
            {match && (
              <span className="relative inline-block px-2 mx-0.5 text-[#111111]">
                {/* Crisp bright yellow highlighter sweep behind key phrase */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -inset-x-1 bottom-0.5 top-1 bg-[#fde047] rounded-[2px] shadow-[0_2px_0_rgba(250,204,21,0.6)] z-0 origin-left transition-transform duration-700 ease-out ${
                    isLifted ? 'scale-x-100 -rotate-[0.6deg]' : 'scale-x-0'
                  }`}
                />
                <span
                  className={`relative z-10 transition-colors duration-500 ${
                    isLifted ? 'text-[#991b1b]' : 'text-[#111111]'
                  }`}
                >
                  {match}
                </span>
                {/* Red editorial underline/accent stroke synced to lift */}
                <svg
                  viewBox="0 0 320 64"
                  preserveAspectRatio="none"
                  className={`pointer-events-none absolute -inset-x-1.5 -bottom-1 w-[calc(100%+12px)] h-[14px] z-20 transition-opacity duration-500 ${
                    isLifted ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  <path
                    d="M 8,36 Q 160,22 312,34"
                    fill="none"
                    stroke="#dc2626"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            )}
            {after}
          </h3>
        </div>

        {/* Halftone Newsprint Grid: crisp 0.0-0.6s, smoothly blurs (blur(3px)) & dims 0.6-1.6s */}
        <div
          className={`grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#1c1917]/30 px-7 py-5 gap-y-4 select-none pointer-events-none transition-all duration-[900ms] ease-out ${
            isLifted ? 'opacity-35' : 'opacity-100'
          }`}
          style={{ filter: isLifted ? 'blur(3px)' : 'blur(0px)' }}
        >
          {/* Lead Story Column */}
          <div className="md:pr-5">
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className="w-2.5 h-2.5 rounded-none border border-black/40 shrink-0"
                style={{ backgroundColor: edition.leadModelColor }}
              />
              <span className="font-serif text-xs font-bold uppercase tracking-wider text-[#1c1917]">
                By Our {edition.leadModelName} Bureau
              </span>
            </div>
            <p className="font-serif text-sm leading-relaxed text-[#292524]">
              <span className="float-left font-serif text-4xl font-black leading-[0.85] mr-2 mt-1 text-[#111111]">
                {edition.leadBody.charAt(0)}
              </span>
              {edition.leadBody.slice(1)}
            </p>
          </div>

          {/* 2 Supporting Dispatch Columns */}
          {edition.dispatches.map((d) => (
            <div key={d.modelName} className="md:px-5 pt-3 md:pt-0">
              <div className="flex items-center gap-2 mb-1">
                <span
                  className="w-2 h-2 shrink-0"
                  style={{ backgroundColor: d.color }}
                />
                <h4 className="font-serif text-xs font-black uppercase tracking-wide text-[#171614]">
                  {d.kicker}
                </h4>
              </div>
              <p className="font-serif text-xs leading-relaxed text-[#44403c]">
                {d.body}
              </p>
            </div>
          ))}
        </div>

        {/* Stop Press / Fate Judge Wire Strip */}
        {fateVerdict && (
          <div
            className={`px-7 py-2.5 bg-[#e6dac0] border-t-2 border-[#1c1917]/50 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#1c1917] select-none pointer-events-none transition-all duration-[900ms] ease-out ${
              isLifted ? 'opacity-35' : 'opacity-100'
            }`}
            style={{ filter: isLifted ? 'blur(3px)' : 'blur(0px)' }}
          >
            <span className="font-bold uppercase tracking-wider text-[#991b1b]">
              STOP PRESS · FATE WIRE: {fateVerdict.shock.title}
            </span>
            <span className="font-semibold">
              {fateVerdict.headlineSummary}
            </span>
          </div>
        )}
      </article>
    </div>
  );
}
