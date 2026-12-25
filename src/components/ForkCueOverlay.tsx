import { RefObject } from 'react';
import { ArrowRight, GitBranch, MapPin, MinusCircle, X } from 'lucide-react';
import { ForkCueId } from '../types/episode';
import { SilhouetteCutscene, SilhouetteSceneType } from './SilhouetteCutscene';

interface ForkCueOverlayProps {
  cueId: ForkCueId;
  progress?: number;
  progressBarRef?: RefObject<HTMLDivElement | null>;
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
    sceneType: SilhouetteSceneType;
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
    sceneType: 'freight_equalization',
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
    sceneType: 'jyoti_basu_1996',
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
    sceneType: 'factory_exit',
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
    sceneType: 'jangalmahal_rail_2010',
  },
};

export function ForkCueOverlay({ cueId, progress, progressBarRef, onClose }: ForkCueOverlayProps) {
  const meta = FORK_META[cueId];
  if (!meta) return null;

  const fallbackPct =
    typeof progress === 'number' && Number.isFinite(progress)
      ? Math.max(0, Math.min(1, progress))
      : 1;

  return (
    <div
      role="region"
      aria-label={`Historical Pivot: ${meta.title}`}
      className="pointer-events-none fixed top-[14%] left-1/2 -translate-x-1/2 z-35 w-[min(580px,92vw)]"
    >
      <div
        key={cueId}
        className="pointer-events-auto relative overflow-hidden fork-card-enter rounded-2xl border bg-[#090f1d]/92 backdrop-blur-[2px] px-5 py-4 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        style={{ borderColor: `${meta.accent}99` }}
      >
        {/* Thin shot progress bar synced to audio.currentTime via DOM ref */}
        <div className="pointer-events-none absolute top-0 left-0 right-0 h-[2.5px] bg-white/10">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left"
            style={{
              backgroundColor: meta.accent,
              transform: progressBarRef
                ? 'scaleX(var(--shot-progress, 0))'
                : `scaleX(${fallbackPct})`,
            }}
          />
        </div>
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

        {/* Reusable Non-Robotic 2D Editorial Silhouette Stage */}
        <div className="mb-3 space-y-1.5">
          <SilhouetteCutscene
            sceneType={meta.sceneType}
            accentColor={meta.accent}
            progress={progress}
            isArchival={cueId === 'jangalmahal_rail_2010'}
          />
          <div className="font-mono text-[10px] text-slate-300 text-center tracking-wide">
            {meta.vectorLabel}
          </div>
        </div>

        <p className="text-[12.5px] leading-relaxed text-slate-200">{meta.detail}</p>
      </div>
    </div>
  );
}
