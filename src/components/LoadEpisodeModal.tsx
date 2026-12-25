import { ChangeEvent, DragEvent, useState } from 'react';
import {
  Upload,
  Download,
  RotateCcw,
  X,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  FileJson,
  Music,
  ChevronDown,
  ChevronRight,
  Package,
} from 'lucide-react';
import {
  EpisodeData,
  StoryShot,
  normalizeStoryShot,
  validateEpisodeData,
} from '../types/episode';
import { BENGAL_1947_2026 } from '../data/defaultEpisode';
import { resumeUiAudioContext } from '../audio/uiSfx';

interface LoadEpisodeModalProps {
  currentEpisode: EpisodeData;
  currentAudioName?: string | null;
  onLoadEpisode: (episode: EpisodeData) => void;
  onLoadStoryScript?: (shots: StoryShot[]) => void;
  onLoadAudioFile?: (file: File | null) => Promise<void> | void;
  onClose: () => void;
}

function formatDuration(sec: number | null): string {
  if (sec === null || !Number.isFinite(sec) || sec <= 0) return '—';
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, '0')} (${sec.toFixed(1)}s)`;
}

function computeScriptDurationSec(shots: StoryShot[]): number {
  let maxEnd = 0;
  let sumMs = 0;
  for (const s of shots) {
    if (typeof s.tEnd === 'number' && Number.isFinite(s.tEnd) && s.tEnd > maxEnd) {
      maxEnd = s.tEnd;
    }
    sumMs += s.durationMs ?? 5000;
  }
  return maxEnd > 0 ? maxEnd : sumMs / 1000;
}

function probeAudioDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    const cleanup = () => {
      audio.onloadedmetadata = null;
      audio.onerror = null;
      URL.revokeObjectURL(url);
    };
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : null;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      cleanup();
      resolve(null);
    };
    audio.src = url;
  });
}

export function LoadEpisodeModal({
  currentEpisode,
  currentAudioName,
  onLoadEpisode,
  onLoadStoryScript,
  onLoadAudioFile,
  onClose,
}: LoadEpisodeModalProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [showPasteFallback, setShowPasteFallback] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [stagedScriptName, setStagedScriptName] = useState<string | null>(null);
  const [stagedShots, setStagedShots] = useState<StoryShot[] | null>(null);
  const [stagedEpisode, setStagedEpisode] = useState<EpisodeData | null>(null);
  const [stagedScriptDurSec, setStagedScriptDurSec] = useState<number | null>(null);

  const [stagedAudioFile, setStagedAudioFile] = useState<File | null>(null);
  const [stagedAudioDurSec, setStagedAudioDurSec] = useState<number | null>(null);
  const [isApplying, setIsApplying] = useState(false);

  const parseJsonPayload = (raw: string, sourceName: string) => {
    try {
      const parsed = JSON.parse(raw);
      const maybeShots = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && Array.isArray((parsed as { shots?: unknown }).shots)
          ? (parsed as { shots: unknown[] }).shots
          : null;

      if (maybeShots && maybeShots.length > 0) {
        const maxEra = Math.max(0, currentEpisode.eras.length - 1);
        const normalized = maybeShots.map((s) => normalizeStoryShot(s, maxEra));
        setStagedShots(normalized);
        setStagedEpisode(null);
        setStagedScriptName(sourceName);
        setStagedScriptDurSec(computeScriptDurationSec(normalized));
        setError(null);
        return true;
      }

      const check = validateEpisodeData(parsed);
      if (!check.ok) {
        setError(check.error);
        return false;
      }
      setStagedEpisode(check.data);
      setStagedShots(null);
      setStagedScriptName(sourceName);
      setStagedScriptDurSec(
        check.data.storyScript?.length
          ? computeScriptDurationSec(check.data.storyScript)
          : null,
      );
      setError(null);
      return true;
    } catch {
      setError('Invalid JSON syntax. Please check commas, quotes, and brackets.');
      return false;
    }
  };

  const ingestFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setError(null);

    for (const file of files) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.json')) {
        try {
          const text = await file.text();
          setJsonText(text);
          parseJsonPayload(text, file.name);
        } catch {
          setError(`Could not read JSON file: ${file.name}`);
        }
      } else if (lower.endsWith('.mp3') || lower.endsWith('.wav') || lower.endsWith('.m4a') || lower.endsWith('.ogg')) {
        setStagedAudioFile(file);
        const dur = await probeAudioDuration(file);
        setStagedAudioDurSec(dur);
      } else {
        setError(`Unsupported file type "${file.name}". Drop a .json script or .mp3/.wav audio file.`);
      }
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      void ingestFiles(e.target.files);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      void ingestFiles(e.dataTransfer.files);
    }
  };

  const handleLoadAndReady = async () => {
    setIsApplying(true);
    void resumeUiAudioContext();
    try {
      // If user pasted raw JSON directly without choosing a file, parse it now
      let shotsToLoad = stagedShots;
      let episodeToLoad = stagedEpisode;
      if (!shotsToLoad && !episodeToLoad && jsonText.trim()) {
        const parsed = JSON.parse(jsonText);
        const maybeShots = Array.isArray(parsed)
          ? parsed
          : parsed && typeof parsed === 'object' && Array.isArray((parsed as { shots?: unknown }).shots)
            ? (parsed as { shots: unknown[] }).shots
            : null;
        if (maybeShots && maybeShots.length > 0) {
          const maxEra = Math.max(0, currentEpisode.eras.length - 1);
          shotsToLoad = maybeShots.map((s) => normalizeStoryShot(s, maxEra));
        } else {
          const check = validateEpisodeData(parsed);
          if (!check.ok) {
            setError(check.error);
            setIsApplying(false);
            return;
          }
          episodeToLoad = check.data;
        }
      }

      if (episodeToLoad) {
        onLoadEpisode(episodeToLoad);
      }
      if (stagedAudioFile && onLoadAudioFile) {
        await onLoadAudioFile(stagedAudioFile);
      }
      if (shotsToLoad && onLoadStoryScript) {
        onLoadStoryScript(shotsToLoad);
      }
      onClose();
    } catch {
      setError('Could not load Episode Pack. Check JSON syntax and file types.');
    } finally {
      setIsApplying(false);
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

  const durationDeltaSec =
    stagedScriptDurSec !== null && stagedAudioDurSec !== null
      ? Math.abs(stagedAudioDurSec - stagedScriptDurSec)
      : null;
  const hasDurationWarning = durationDeltaSec !== null && durationDeltaSec > 1.5;
  const hasAnythingStaged = Boolean(
    stagedShots || stagedEpisode || stagedAudioFile || jsonText.trim(),
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Episode Pack"
    >
      <div className="modal-enter w-full max-w-2xl rounded-2xl border border-slate-700/85 bg-[#0e1420] p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-300">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-[var(--font-display)] text-lg font-bold text-white">
                Episode Pack
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Drop your Story Script (.json) and Master Audio (.mp3 / .wav) together to sync the master clock.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Episode Pack Modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Unified Drag-and-Drop Zone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-7 text-center transition-all mb-4 ${
            isDragging
              ? 'border-amber-300 bg-amber-400/10'
              : 'border-slate-700 bg-[#080c15] hover:border-slate-500'
          }`}
        >
          <Upload className={`w-7 h-7 mx-auto mb-2.5 ${isDragging ? 'text-amber-300' : 'text-slate-400'}`} />
          <p className="text-sm font-semibold text-slate-100">
            Drop Story Script (.json) &amp; Master Audio (.mp3 / .wav)
          </p>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Auto-detected by file extension — select one or both files at once.
          </p>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-600 bg-[#151c2c] hover:bg-slate-800 text-xs font-semibold text-slate-100 cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            <span>Browse Files…</span>
            <input
              type="file"
              multiple
              accept=".json,application/json,.mp3,.wav,.m4a,.ogg,audio/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {/* Clear Auto-Detected Status Rows */}
        <div className="space-y-2 mb-4">
          <div
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
              stagedScriptName
                ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-100'
                : 'border-slate-800 bg-[#0a0f1a] text-slate-400'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {stagedScriptName ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <FileJson className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span className="font-mono truncate">
                {stagedScriptName
                  ? stagedScriptName
                  : 'Script: waiting for .json (e.g., story_ep01_v3.json)'}
              </span>
            </div>
            {stagedScriptName && (
              <span className="font-mono text-[11px] text-emerald-300 shrink-0">
                {stagedShots
                  ? `${stagedShots.length} shots · ${formatDuration(stagedScriptDurSec)}`
                  : 'Full Episode Dataset'}
              </span>
            )}
          </div>

          <div
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs ${
              stagedAudioFile
                ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-100'
                : 'border-slate-800 bg-[#0a0f1a] text-slate-400'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {stagedAudioFile ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Music className="w-4 h-4 text-slate-500 shrink-0" />
              )}
              <span className="font-mono truncate">
                {stagedAudioFile
                  ? stagedAudioFile.name
                  : currentAudioName
                    ? `Current audio: ${currentAudioName}`
                    : 'Audio: waiting for .mp3 / .wav (e.g., ep01_bengal_v3_MASTER.mp3)'}
              </span>
            </div>
            {stagedAudioFile && (
              <span className="font-mono text-[11px] text-emerald-300 shrink-0">
                {formatDuration(stagedAudioDurSec)}
              </span>
            )}
          </div>
        </div>

        {/* Duration Mismatch Warning (> 1.5s) */}
        {hasDurationWarning && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-500/45 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <span>
              Audio duration ({formatDuration(stagedAudioDurSec)}) and script duration (
              {formatDuration(stagedScriptDurSec)}) differ by {durationDeltaSec.toFixed(1)}s.
              Double-check that both files match the same episode cut.
            </span>
          </div>
        )}

        {/* Collapsed Paste-JSON Fallback */}
        <div className="mb-4 border border-slate-800/90 rounded-xl bg-[#0a0f1a] overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2">
            <button
              type="button"
              onClick={() => setShowPasteFallback((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
            >
              {showPasteFallback ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              <span>Paste JSON Fallback</span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-700/80 bg-[#151c2c] hover:bg-slate-800 text-[11px] text-slate-300 transition-colors"
              >
                <Download className="w-3 h-3" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={handleRestoreDefault}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-700/80 bg-[#151c2c] hover:bg-slate-800 text-[11px] text-slate-300 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Default</span>
              </button>
            </div>
          </div>
          {showPasteFallback && (
            <div className="px-3.5 pb-3.5">
              <textarea
                value={jsonText}
                onChange={(e) => {
                  const val = e.target.value;
                  setJsonText(val);
                  if (error) setError(null);
                  if (val.trim()) {
                    parseJsonPayload(val, 'Pasted JSON');
                  }
                }}
                placeholder='Paste story script JSON or episode dataset JSON here...'
                rows={6}
                className="doc-scroll w-full rounded-lg border border-slate-800 bg-[#06090f] p-3 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-amber-400/70"
              />
            </div>
          )}
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Primary Action Row */}
        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-lg border border-slate-700 text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleLoadAndReady}
            disabled={!hasAnythingStaged || isApplying}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 disabled:pointer-events-none text-slate-950 text-xs font-extrabold tracking-wide transition-colors shadow-lg"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isApplying ? 'Loading…' : 'Load & Ready'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
