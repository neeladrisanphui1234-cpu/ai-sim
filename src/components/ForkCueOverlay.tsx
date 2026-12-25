import { ArrowRight, GitBranch, MapPin, MinusCircle, X } from 'lucide-react';
import { ForkCueId } from '../types/episode';

interface ForkCueOverlayProps {
  cueId: ForkCueId;
  onClose?: () => void;
}

const FORK_META: Record<
  ForkCueId,
  {
    eyebrow: string;
    title: string;
    vectorLabel: string;
    detail: string;
    accent: string;
    kind: 'outflow' | 'branch' | 'pin' | 'break';
  }
> = {
  freight_equalization: {
    eyebrow: 'Tactical Fork Cue · 1952–1993',
    title: 'Freight Equalization Policy',
    vectorLabel: 'Raw-Material Rail Outflow ⇢ Factory Relocation Vector',
    detail:
      'Subsidized mineral freight neutralized eastern coal/steel proximity advantage, pulling downstream plants westward.',
    accent: '#f59e0b',
    kind: 'outflow',
  },
  jyoti_basu_1996: {
    eyebrow: 'Branching Timeline Split · 1996',
    title: '1996 PM Offer — Rejected',
    vectorLabel: 'Historic Branch: Declined Coalition Premiership',
    detail:
      'Archival counterfactual fork: national federal leverage versus regional consolidation in Kolkata.',
    accent: '#60a5fa',
    kind: 'branch',
  },
  singur_tata_2008: {
    eyebrow: 'Tactical Fork Cue · 2008',
    title: 'Singur Land & Auto Plant Fork',
    vectorLabel: 'Factory Pin vs. Exit / Relocation Vector',
    detail:
      'Compares the historic plant exit (Sanand relocation) against alternate AI paths (pre-cleared site / stayed under security / statutory land return).',
    accent: '#f43f5e',
    kind: 'pin',
  },
  jangalmahal_rail_2010: {
    eyebrow: 'Archival Map Note · May 2010',
    title: 'Jhargram / Khemasuli–Sardiha Rail Corridor',
    vectorLabel: 'Corridor Break Pulse • Station Lights Dimmed',
    detail:
      'Non-graphic minimalist marker denoting the May 2010 rail corridor disruption in Jangalmahal and its regional security aftermath.',
    accent: '#94a3b8',
    kind: 'break',
  },
};

export function ForkCueOverlay({ cueId, onClose }: ForkCueOverlayProps) {
  const meta = FORK_META[cueId];
  if (!meta) return null;

  return (
    <div
      role="region"
      aria-label={`Tactical Fork Cue: ${meta.title}`}
      className="pointer-events-none fixed top-16 left-5 z-25 w-[min(360px,90vw)]"
    >
      <div
        className="pointer-events-auto modal-enter rounded-xl border bg-[#0b101d]/92 backdrop-blur-md px-4 py-3 shadow-2xl"
        style={{ borderColor: `${meta.accent}88` }}
      >
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-[0.18em] text-slate-300">
            {meta.kind === 'outflow' && <ArrowRight className="w-3.5 h-3.5" style={{ color: meta.accent }} />}
            {meta.kind === 'branch' && <GitBranch className="w-3.5 h-3.5" style={{ color: meta.accent }} />}
            {meta.kind === 'pin' && <MapPin className="w-3.5 h-3.5" style={{ color: meta.accent }} />}
            {meta.kind === 'break' && <MinusCircle className="w-3.5 h-3.5" style={{ color: meta.accent }} />}
            <span>{meta.eyebrow}</span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Dismiss fork cue"
              className="p-0.5 rounded text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <h4 className="font-[var(--font-display)] text-sm font-bold text-white leading-snug">
          {meta.title}
        </h4>

        {/* Minimalist non-graphic vector diagram */}
        <div className="my-2 rounded-lg bg-[#070b14] border border-slate-800/80 px-3 py-1.5">
          <svg viewBox="0 0 280 28" className="w-full h-7">
            {meta.kind === 'outflow' && (
              <>
                <circle cx="28" cy="14" r="5" fill="#94a3b8" />
                <line x1="36" y1="14" x2="242" y2="14" stroke={meta.accent} strokeWidth="2.5" strokeDasharray="6 4" />
                <polygon points="242,9 254,14 242,19" fill={meta.accent} />
                <circle cx="262" cy="14" r="4" fill="#38bdf8" />
              </>
            )}
            {meta.kind === 'branch' && (
              <>
                <circle cx="30" cy="14" r="4.5" fill="#fde68a" />
                <line x1="36" y1="14" x2="120" y2="14" stroke="#94a3b8" strokeWidth="2" />
                <path d="M 120 14 Q 160 14 246 6" fill="none" stroke={meta.accent} strokeWidth="2" strokeDasharray="5 3" />
                <path d="M 120 14 Q 160 14 246 22" fill="none" stroke="#94a3b8" strokeWidth="2" />
                <circle cx="252" cy="6" r="3.5" fill={meta.accent} />
                <circle cx="252" cy="22" r="3.5" fill="#94a3b8" />
              </>
            )}
            {meta.kind === 'pin' && (
              <>
                <circle cx="80" cy="14" r="6" fill={meta.accent} />
                <line x1="88" y1="14" x2="230" y2="14" stroke={meta.accent} strokeWidth="2" strokeDasharray="5 4" />
                <polygon points="230,9 242,14 230,19" fill={meta.accent} />
                <circle cx="252" cy="14" r="5" fill="#22c55e" opacity="0.85" />
              </>
            )}
            {meta.kind === 'break' && (
              <>
                <line x1="20" y1="14" x2="122" y2="14" stroke="#64748b" strokeWidth="2.5" />
                <circle cx="140" cy="14" r="7" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="3 3" />
                <line x1="158" y1="14" x2="260" y2="14" stroke="#64748b" strokeWidth="2.5" opacity="0.55" />
              </>
            )}
          </svg>
          <div className="font-mono text-[9px] text-slate-300 text-center">
            {meta.vectorLabel}
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-slate-300">{meta.detail}</p>
      </div>
    </div>
  );
}
