import { Compass, ShieldAlert, X } from 'lucide-react';
import { SharedWorldInspection } from '../three/SharedWorldStage';

interface TerritoryInspectorCardProps {
  worldName: string;
  eraLabel: string;
  inspection: SharedWorldInspection | null;
  onResetView: () => void;
}

const OWNER_STYLES: Record<string, { color: string; bg: string }> = {
  chatgpt: { color: '#3b82f6', bg: 'rgba(59,130,246,0.16)' },
  claude: { color: '#f59e0b', bg: 'rgba(245,158,11,0.16)' },
  grok: { color: '#ef4444', bg: 'rgba(239,68,68,0.16)' },
  neutral: { color: '#eab308', bg: 'rgba(148,163,184,0.14)' },
};

export function TerritoryInspectorCard({
  worldName,
  eraLabel,
  inspection,
  onResetView,
}: TerritoryInspectorCardProps) {
  if (!inspection) {
    return (
      <div className="pointer-events-none absolute top-4 left-5 z-10 max-w-sm rounded-xl border border-slate-700/80 bg-[#0b101c]/92 px-4 py-2.5 shadow-xl">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-amber-300">
          <Compass className="w-3.5 h-3.5" />
          <span>{worldName} · {eraLabel}</span>
        </div>
        <p className="text-xs text-slate-300 mt-1">
          Hover or click any province or chokepoint tile to inspect territorial control, blockades, and trade arcs.
        </p>
      </div>
    );
  }

  const style = OWNER_STYLES[inspection.owner] ?? OWNER_STYLES.neutral;

  return (
    <div className="pointer-events-auto absolute top-4 left-5 z-10 w-80 rounded-xl border border-slate-700/85 bg-[#0b101c]/95 p-4 shadow-2xl">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400">
            <span>{inspection.isChokepoint ? 'Strategic Chokepoint' : 'Territory'}</span>
            <span aria-hidden="true">·</span>
            <span>{eraLabel}</span>
          </div>
          <h3 className="font-[var(--font-display)] text-base font-bold text-white mt-0.5">
            {inspection.label}
          </h3>
        </div>
        <button
          type="button"
          onClick={onResetView}
          title="Reset World Camera"
          aria-label="Reset territory focus"
          className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Control Status */}
      <div
        className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 mb-2.5 border"
        style={{ backgroundColor: style.bg, borderColor: style.color }}
      >
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-sm shrink-0"
            style={{ backgroundColor: style.color }}
          />
          <span className="font-mono text-xs font-bold text-white uppercase">
            {inspection.ownerLabel}
          </span>
        </div>
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-200">
          {inspection.pill}
        </span>
      </div>

      <p className="text-xs text-slate-300 leading-relaxed mb-2.5">
        {inspection.statusNote || inspection.role}
      </p>

      {/* Active Routes & Blockades */}
      {inspection.activeRoutes.length > 0 && (
        <div className="pt-2 border-t border-slate-800 space-y-1">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Active Corridors &amp; Links
          </div>
          {inspection.activeRoutes.map((r, i) => (
            <div
              key={`${r.label}-${i}`}
              className="flex items-center justify-between gap-2 text-[11px] font-mono"
            >
              <span className="text-slate-200 truncate">{r.label}</span>
              <span
                className={
                  r.type === 'trade'
                    ? 'text-amber-300 font-semibold'
                    : r.type === 'rail'
                      ? 'text-sky-300 font-semibold'
                      : 'text-red-400 font-semibold inline-flex items-center gap-1'
                }
              >
                {(r.type === 'blockade' || r.type === 'border_wall') && (
                  <ShieldAlert className="w-3 h-3" />
                )}
                {r.type.replace('_', ' ').toUpperCase()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
