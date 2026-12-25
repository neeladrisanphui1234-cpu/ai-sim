import { useEffect, useRef, useState } from 'react';
import { Award, BookOpen, Coins, Factory, Shield, Wheat, X } from 'lucide-react';
import { computeFinalAverage, ModelLane } from '../types/episode';
import { useRegion } from '../regions/RegionContext';

interface ReportCardOverlayProps {
  episodeTitle: string;
  eras: string[];
  models: ModelLane[];
  autoScroll?: boolean;
  autoScrollDurationMs?: number;
  onClose: () => void;
}

const RUBRIC_ICONS = [
  { key: 'econ', Icon: Coins },
  { key: 'food', Icon: Wheat },
  { key: 'ind', Icon: Factory },
  { key: 'stab', Icon: Shield },
  { key: 'lit', Icon: BookOpen },
] as const;

export function ReportCardOverlay({
  episodeTitle,
  eras,
  models,
  autoScroll = false,
  autoScrollDurationMs = 6000,
  onClose,
}: ReportCardOverlayProps) {
  const { region } = useRegion();
  const RUBRIC_COLUMNS = RUBRIC_ICONS.map((col) => ({
    ...col,
    label: region.metricLabels[col.key],
  }));
  const finalEraIndex = eras.length - 1;
  const finalEraLabel =
    eras[finalEraIndex] ?? region.geo.sceneLabels.finalYearFallback;

  const ranked = [...models]
    .map((model) => {
      const finalEra = model.eras[finalEraIndex] ?? model.eras[model.eras.length - 1];
      const avg = computeFinalAverage(finalEra);
      return { model, finalEra, avg };
    })
    .sort((a, b) => b.avg - a.avg);

  // Subtle score count-up animation over 650ms
  const [progress, setProgress] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const duration = 680;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(eased);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [models]);

  // Smooth auto-scroll during Play Story Script (~14% top pause -> ~75% scroll -> ~11% bottom pause)
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTop = 0;

    if (!autoScroll) return;

    const totalMs = Math.max(1500, autoScrollDurationMs);
    const topPauseMs = Math.round(totalMs * 0.14);
    const scrollSpanMs = Math.max(400, Math.round(totalMs * 0.75));
    const startTime = performance.now();
    let rafId = 0;
    let cancelled = false;

    const tickScroll = (now: number) => {
      if (cancelled) return;
      const elapsed = now - startTime;
      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);

      if (elapsed <= topPauseMs) {
        el.scrollTop = 0;
      } else if (elapsed < topPauseMs + scrollSpanMs) {
        const t = Math.min(1, (elapsed - topPauseMs) / scrollSpanMs);
        const eased = 0.5 - Math.cos(Math.PI * t) / 2;
        el.scrollTop = maxScroll * eased;
      } else {
        el.scrollTop = maxScroll;
        return;
      }
      rafId = requestAnimationFrame(tickScroll);
    };

    rafId = requestAnimationFrame(tickScroll);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [autoScroll, autoScrollDurationMs]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#05080f]/86 p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Hidden Report Card Finale"
    >
      {/* Editorial Archival Cream Paper Dossier */}
      <div className="modal-enter w-full max-w-6xl max-h-[90vh] flex flex-col rounded-2xl border border-[#d6ccb8] bg-[#f3ede0] text-[#1c1917] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_24px_64px_rgba(0,0,0,0.72)] overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-8 pt-7 pb-5 border-b border-[#d6ccb8]">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-[#57534e] mb-1.5">
              <Award className="w-4 h-4 text-[#b45309]" />
              <span className="inline-block bg-[#facc15]/60 px-1.5 py-0.5 text-[#1c1917] font-bold">
                Final Evaluation · {finalEraLabel}
              </span>
              <span>· {episodeTitle}</span>
            </div>
            <h2 className="font-[var(--font-display)] text-2xl md:text-3xl font-extrabold tracking-tight text-[#1c1917]">
              Hidden Report Card Finale
            </h2>
            <p className="text-sm italic text-[#57534e] mt-1">
              The AIs didn&apos;t know the final rubric. You did.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Report Card"
            className="p-2 rounded-lg text-[#57534e] hover:text-[#12141a] hover:bg-[#eae3d4] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div ref={scrollContainerRef} className="doc-scroll overflow-y-auto px-8 py-6 space-y-6">
          {/* Top Summary Scorecard Table */}
          <div className="rounded-xl border border-[#dcd4c6] bg-[#fbf9f4] overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e5decb] bg-[#f0ebe0] text-[11px] font-mono uppercase tracking-wider text-[#57534e]">
                  <th className="py-3 px-4">Rank &amp; AI Leader</th>
                  {RUBRIC_COLUMNS.map((col) => {
                    const Icon = col.Icon;
                    return (
                      <th key={col.key} className="py-3 px-3 text-right">
                        <span className="inline-flex items-center justify-end gap-1.5">
                          <Icon className="w-3.5 h-3.5 text-[#78716c]" />
                          <span>{col.label}</span>
                        </span>
                      </th>
                    );
                  })}
                  <th className="py-3 px-5 text-right">Rubric Avg</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map(({ model, finalEra, avg }, idx) => {
                  const isReal = model.id === 'real';
                  const animatedAvg = (avg * progress).toFixed(1);
                  return (
                    <tr
                      key={model.id}
                      className={`border-b last:border-b-0 border-[#ece5d7] ${
                        isReal ? 'bg-[#f1ede4]' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-mono text-xs font-bold tabular-nums px-1.5 py-0.5 ${
                              !isReal && idx === 0
                                ? 'bg-[#facc15]/75 text-[#1c1917]'
                                : 'text-[#6b655a] w-7'
                            }`}
                          >
                            {isReal ? 'EST' : `#${idx + 1}`}
                          </span>
                          <span
                            className={
                              isReal
                                ? 'w-3 h-0 border-t-2 border-dashed shrink-0'
                                : 'w-2.5 h-2.5 rounded-sm shrink-0'
                            }
                            style={
                              isReal
                                ? { borderColor: model.color }
                                : { backgroundColor: model.color }
                            }
                          />
                          <div>
                            <div className="font-[var(--font-display)] text-sm font-bold text-[#12141a]">
                              {isReal ? 'Real History (Est.)' : model.name}
                            </div>
                            <div className="text-xs text-[#6b655a]">
                              {model.doctrine ? `${model.doctrine} · ${model.archetype}` : model.archetype}
                            </div>
                          </div>
                        </div>
                      </td>
                      {RUBRIC_COLUMNS.map((col) => (
                        <td
                          key={col.key}
                          className="py-3.5 px-3 text-right font-mono text-sm font-semibold text-[#27272a] tabular-nums"
                        >
                          {Math.round(finalEra[col.key] * progress)}
                        </td>
                      ))}
                      <td className="py-3.5 px-5 text-right">
                        <span className="font-mono text-xl font-extrabold text-[#12141a] tabular-nums">
                          {animatedAvg}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 2026 Final Verdicts (adaptive 3/4-column editorial cards) */}
          <div>
            <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-[#6b655a] mb-3">
              {region.geo.sceneLabels.verdictHeading}
            </h3>
            <div
              className={`grid grid-cols-1 gap-4 ${
                ranked.length >= 4 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'
              }`}
            >
              {ranked.map(({ model, avg }, idx) => {
                const isReal = model.id === 'real';
                return (
                <article
                  key={model.id}
                  className={`rounded-xl border p-5 flex flex-col justify-between ${
                    isReal
                      ? 'border-stone-400 border-dashed bg-[#f3efe6]'
                      : 'border-[#dcd4c6] bg-[#fbf9f4]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#e8e1d3]">
                      <div className="flex items-center gap-2">
                        <span
                          className={
                            isReal
                              ? 'w-3 h-0 border-t-2 border-dashed'
                              : 'w-2.5 h-2.5 rounded-sm'
                          }
                          style={
                            isReal
                              ? { borderColor: model.color }
                              : { backgroundColor: model.color }
                          }
                        />
                        <span className="font-[var(--font-display)] text-base font-bold text-[#12141a]">
                          {isReal ? 'Real History (Est.)' : model.name}
                        </span>
                      </div>
                      <span
                        className={`font-mono text-xs font-bold tabular-nums px-1.5 py-0.5 ${
                          !isReal && idx === 0
                            ? 'bg-[#facc15]/70 text-[#1c1917]'
                            : 'text-[#57534e]'
                        }`}
                      >
                        {isReal ? 'EST' : `#${idx + 1}`} · {avg.toFixed(1)}
                      </span>
                    </div>

                    <p className="text-xs leading-relaxed text-[#27272a] mb-4">
                      {model.verdict.summary}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#e8e1d3]">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#991b1b] font-semibold mb-0.5">
                        {isReal ? 'Key Bottleneck' : 'Biggest Regret'}
                      </div>
                      <p className="text-xs text-[#3f3f46] leading-relaxed">
                        {model.verdict.regret}
                      </p>
                    </div>
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#0f766e] font-semibold mb-0.5">
                        {isReal ? 'Defining Reform' : 'Boldest Move'}
                      </div>
                      <p className="text-xs text-[#3f3f46] leading-relaxed">
                        {model.verdict.boldest}
                      </p>
                    </div>
                  </div>
                </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
