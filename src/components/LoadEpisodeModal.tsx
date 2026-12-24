import { ChangeEvent, useState } from 'react';
import { Upload, Download, RotateCcw, X, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  EpisodeData,
  StoryShot,
  normalizeStoryShot,
  validateEpisodeData,
} from '../types/episode';
import { BENGAL_1947_2026 } from '../data/defaultEpisode';

interface LoadEpisodeModalProps {
  currentEpisode: EpisodeData;
  onLoadEpisode: (episode: EpisodeData) => void;
  onLoadStoryScript?: (shots: StoryShot[]) => void;
  onClose: () => void;
}

export function LoadEpisodeModal({
  currentEpisode,
  onLoadEpisode,
  onLoadStoryScript,
  onClose,
}: LoadEpisodeModalProps) {
  const [jsonText, setJsonText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    try {
      const text = await file.text();
      setJsonText(text);
      setError(null);
    } catch {
      setError('Could not read the selected file.');
    }
  };

  const handleApply = () => {
    try {
      const parsed = JSON.parse(jsonText);

      // Support loading a Story Script JSON (array of shots or { shots: [...] })
      const maybeShots = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { shots?: unknown }).shots)
          ? (parsed as { shots: unknown[] }).shots
          : null;

      if (maybeShots && maybeShots.length > 0 && onLoadStoryScript) {
        const maxEra = Math.max(0, currentEpisode.eras.length - 1);
        const normalized = maybeShots.map((s) => normalizeStoryShot(s, maxEra));
        onLoadStoryScript(normalized);
        onClose();
        return;
      }

      const check = validateEpisodeData(parsed);
      if (!check.ok) {
        setError(check.error);
        return;
      }
      onLoadEpisode(check.data);
      onClose();
    } catch {
      setError('Invalid JSON syntax. Please check commas, quotes, and brackets.');
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([JSON.stringify(currentEpisode, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'episode-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestoreDefault = () => {
    onLoadEpisode(BENGAL_1947_2026);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090f]/88 p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Load Episode JSON"
    >
      <div className="modal-enter w-full max-w-2xl rounded-2xl border border-slate-700/80 bg-[#0e1420] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-800">
          <div>
            <h2 className="font-[var(--font-display)] text-lg font-bold text-white">
              Load Episode JSON
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Swap in a new 3-model episode dataset without rebuilding the player.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Load JSON Modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* File Upload + Template Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#151c2c] hover:bg-slate-800 text-xs font-medium text-slate-100 cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            <span>{fileName ? fileName : 'Choose .json file'}</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700/80 bg-[#151c2c] hover:bg-slate-800 text-xs font-medium text-slate-300 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Current JSON</span>
            </button>

            <button
              type="button"
              onClick={handleRestoreDefault}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700/80 bg-[#151c2c] hover:bg-slate-800 text-xs font-medium text-slate-300 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Bengal Default</span>
            </button>
          </div>
        </div>

        {/* Raw JSON Textarea */}
        <textarea
          value={jsonText}
          onChange={(e) => {
            setJsonText(e.target.value);
            if (error) setError(null);
          }}
          placeholder='Paste episode JSON here (must include "episodeTitle", "eras", "coldOpen", and 3 "models")...'
          rows={11}
          className="doc-scroll w-full rounded-xl border border-slate-800 bg-[#080b12] p-3.5 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-amber-400/70"
        />

        {error && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!jsonText.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 disabled:pointer-events-none text-slate-950 text-xs font-bold transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Load Episode</span>
          </button>
        </div>
      </div>
    </div>
  );
}
