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
    stamp: string;
    stampColor: string;
    vectorLabel: string;
    detail: string;
    accent: string;
    kind: 'outflow' | 'branch' | 'pin' | 'break';
  }
> = {
  freight_equalization: {
    eyebrow: 'Historical Pivot · 1952–1993',
    title: 'Freight Equalization Policy',
    stamp: 'OUTFLOW VECTOR',
    stampColor: '#f59e0b',
    vectorLabel: 'Raw-Material Rail Outflow ⇠ Factory Drift West & South',
    detail:
      'Subsidized mineral freight neutralized eastern coal and steel proximity, pulling downstream industrial plants west and south.',
    accent: '#f59e0b',
    kind: 'outflow',
  },
  jyoti_basu_1996: {
    eyebrow: 'Branching Timeline Split · 1996',
    title: '1996 PM Offer — Rejected',
    stamp: 'HISTORICAL FORK',
    stampColor: '#60a5fa',
    vectorLabel: 'HISTORICAL: REJECTED  vs.  WHAT IF: PM IN DELHI',
    detail:
      'Archival counterfactual split: declined national coalition premiership versus regional consolidation in Kolkata.',
    accent: '#60a5fa',
    kind: 'branch',
  },
  singur_tata_2008: {
    eyebrow: 'Historical Pivot · 2008',
    title: 'Singur Land & Auto Plant Fork',
    stamp: 'EXIT / RELOCATE',
    stampColor: '#f43f5e',
    vectorLabel: 'Singur Pin · Exit Vector (Sanand) vs. Stayed / Alternate Site',
    detail:
      'Contrasts the historic plant exit against alternate AI paths (pre-cleared site, security cordon, or statutory land return).',
    accent: '#f43f5e',
    kind: 'pin',
  },
  jangalmahal_rail_2010: {
    eyebrow: 'Archival Map Note · May 2010',
    title: 'Khemasuli — Sardiha Rail Corridor',
    stamp: 'MAY 2010 — 148 DEAD • SABOTAGE INVESTIGATED',
    stampColor: '#ef4444',
    vectorLabel: 'Non-Graphic Tactical Corridor Break Pulse · Jhargram Sector',
    detail:
      'Minimalist archival marker denoting the May 2010 rail corridor disruption in Jangalmahal and its regional security aftermath.',
    accent: '#ef4444',
    kind: 'break',
  },
};

export function ForkCueOverlay({ cueId, onClose }: ForkCueOverlayProps) {
  const meta = FORK_META[cueId];
  if (!meta) return null;

  return (
    <div
      role="region"
      aria-label={`Historical Pivot: ${meta.title}`}
      className="pointer-events-none fixed top-[15%] left-1/2 -translate-x-1/2 z-25 w-[min(560px,92vw)]"
    >
      <div
        key={cueId}
        className="pointer-events-auto fork-card-enter rounded-2xl border bg-[#090f1d]/95 backdrop-blur-md px-5 py-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        style={{ borderColor: `${meta.accent}99` }}
      >
        {/* Top Row: Eyebrow + Dismiss */}
        <div className="flex items-start justify-between gap-3 mb-1.5">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-slate-300">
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
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Title + Ink-Stamp Slam Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="font-[var(--font-display)] text-lg md:text-xl font-extrabold text-white tracking-tight leading-snug">
            {meta.title}
          </h3>
          <span
            className="fork-stamp-slam inline-block rounded border-2 px-2.5 py-0.5 font-mono text-[9.5px] font-extrabold uppercase tracking-[0.14em]"
            style={{
              borderColor: meta.stampColor,
              color: meta.stampColor,
              backgroundColor: `${meta.stampColor}18`,
            }}
          >
            {meta.stamp}
          </span>
        </div>

        {/* Animated SVG Documentary Diagram */}
        <div className="mb-3 rounded-xl bg-[#050912] border border-slate-800/90 px-4 py-3 overflow-hidden">
          <svg viewBox="0 0 460 88" className="w-full h-[88px] overflow-visible">
            {meta.kind === 'outflow' && (
              <>
                {/* Base rail corridor */}
                <line x1="40" y1="44" x2="420" y2="44" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
                {/* Streaming raw-material outflow arrows WEST out of Bengal */}
                <line
                  x1="390"
                  y1="44"
                  x2="70"
                  y2="44"
                  stroke="#f59e0b"
                  strokeWidth="3.5"
                  strokeDasharray="10 8"
                  className="fork-dash-flow"
                />
                <polygon points="82,36 62,44 82,52" fill="#f59e0b" />
                {/* West / South factory destination node */}
                <circle cx="52" cy="44" r="9" fill="#38bdf8" opacity="0.22" className="fork-pulse-ring" />
                <circle cx="52" cy="44" r="6" fill="#38bdf8" />
                <text x="52" y="70" textAnchor="middle" fill="#93c5fd" fontSize="10" fontFamily="monospace" fontWeight="700">
                  WEST / SOUTH
                </text>
                {/* Bengal origin node */}
                <circle cx="404" cy="44" r="7" fill="#f59e0b" />
                <text x="404" y="70" textAnchor="middle" fill="#fcd34d" fontSize="10" fontFamily="monospace" fontWeight="700">
                  BENGAL
                </text>
                {/* Drifting factory icon dot moving west */}
                <g className="fork-factory-drift">
                  <rect x="364" y="20" width="22" height="14" rx="2" fill="#fde68a" stroke="#0b101d" strokeWidth="1.5" />
                  <rect x="368" y="13" width="5" height="7" fill="#f59e0b" />
                  <rect x="377" y="15" width="5" height="5" fill="#f59e0b" />
                </g>
              </>
            )}

            {meta.kind === 'branch' && (
              <>
                {/* Trunk 1996 node */}
                <line x1="36" y1="44" x2="178" y2="44" stroke="#94a3b8" strokeWidth="3" className="fork-svg-draw" />
                <circle cx="38" cy="44" r="5" fill="#94a3b8" />
                <circle cx="178" cy="44" r="8" fill="#fde68a" opacity="0.25" className="fork-pulse-ring" />
                <circle cx="178" cy="44" r="5.5" fill="#fde68a" />
                <text x="178" y="72" textAnchor="middle" fill="#fde68a" fontSize="10" fontFamily="monospace" fontWeight="700">
                  1996
                </text>
                {/* Upper glowing counterfactual branch */}
                <path
                  d="M 178 44 C 245 44, 255 18, 360 18"
                  fill="none"
                  stroke="#60a5fa"
                  strokeWidth="3"
                  className="fork-svg-draw"
                  style={{ animationDelay: '220ms' }}
                />
                <circle cx="364" cy="18" r="5" fill="#60a5fa" />
                <text x="376" y="21" fill="#93c5fd" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                  WHAT IF: PM
                </text>
                <text x="376" y="33" fill="#64748b" fontSize="8.5" fontFamily="monospace">
                  IN DELHI
                </text>
                {/* Lower historical branch */}
                <path
                  d="M 178 44 C 245 44, 255 68, 360 68"
                  fill="none"
                  stroke="#a8a29e"
                  strokeWidth="3"
                  className="fork-svg-draw"
                  style={{ animationDelay: '340ms' }}
                />
                <circle cx="364" cy="68" r="5" fill="#d6d3d1" />
                <text x="376" y="65" fill="#e7e5e4" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                  HISTORICAL:
                </text>
                <text x="376" y="77" fill="#fca5a5" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                  REJECTED
                </text>
              </>
            )}

            {meta.kind === 'pin' && (
              <>
                {/* Origin Singur pulsing factory pin */}
                <circle cx="100" cy="44" r="14" fill="#f43f5e" opacity="0.28" className="fork-pulse-ring" />
                <circle cx="100" cy="44" r="7.5" fill="#f43f5e" />
                <text x="100" y="74" textAnchor="middle" fill="#fda4af" fontSize="10" fontFamily="monospace" fontWeight="700">
                  SINGUR
                </text>
                {/* Diverging EXIT arrow (Real History -> Sanand) */}
                <path
                  d="M 110 40 Q 210 18 338 22"
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth="3"
                  strokeDasharray="9 7"
                  className="fork-dash-flow"
                />
                <polygon points="334,15 352,22 334,29" fill="#f43f5e" />
                <text x="360" y="25" fill="#fda4af" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                  EXITED (REAL)
                </text>
                {/* Diverging STAYED / ALT SITE line (AI slabs) */}
                <path
                  d="M 110 48 Q 210 68 338 64"
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="2.8"
                  className="fork-svg-draw"
                  style={{ animationDelay: '240ms' }}
                />
                <circle cx="344" cy="64" r="5" fill="#22c55e" />
                <text x="360" y="67" fill="#86efac" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                  STAYED / ALT
                </text>
              </>
            )}

            {meta.kind === 'break' && (
              <>
                {/* Left intact rail corridor */}
                <line x1="36" y1="44" x2="206" y2="44" stroke="#94a3b8" strokeWidth="3.5" className="fork-svg-draw" />
                {/* Right dimmed rail corridor */}
                <line
                  x1="254"
                  y1="44"
                  x2="424"
                  y2="44"
                  stroke="#64748b"
                  strokeWidth="3.5"
                  opacity="0.55"
                  className="fork-svg-draw"
                  style={{ animationDelay: '200ms' }}
                />
                {/* Crisp non-graphic pulsing break marker */}
                <circle cx="230" cy="44" r="15" fill="none" stroke="#ef4444" strokeWidth="2.2" className="fork-pulse-ring" />
                <line
                  x1="230"
                  y1="22"
                  x2="230"
                  y2="66"
                  stroke="#ef4444"
                  strokeWidth="3"
                  strokeDasharray="5 4"
                  className="fork-break-pulse"
                />
                <circle cx="72" cy="44" r="4.5" fill="#cbd5e1" />
                <text x="72" y="70" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                  KHEMASULI
                </text>
                <circle cx="388" cy="44" r="4.5" fill="#64748b" />
                <text x="388" y="70" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                  SARDIHA
                </text>
              </>
            )}
          </svg>
          <div className="font-mono text-[10px] text-slate-300 text-center mt-1 tracking-wide">
            {meta.vectorLabel}
          </div>
        </div>

        <p className="text-[12.5px] leading-relaxed text-slate-200">{meta.detail}</p>
      </div>
    </div>
  );
}
