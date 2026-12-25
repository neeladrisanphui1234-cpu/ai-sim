import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Terminal,
  Award,
  AlertTriangle,
  Upload,
  Columns3,
  Volume2,
  VolumeX,
  Map as MapIcon,
  Globe2,
  Car,
  Users,
  EyeOff,
  Dices,
  Newspaper,
  Film,
  Clapperboard,
  BarChart3,
  Video,
  Square,
  Mic,
  X,
  ChevronDown,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  CameraFocus,
  DocumentaryChartType,
  ModelLane,
  OverlayType,
  StageMode,
  WorldConfig,
  WorldStyleMode,
} from '../types/episode';
import { RegionConfig } from '../regions';
import { EraFlipCard } from './EraFlipCard';

interface TopBarProps {
  episodeTitle: string;
  regionId: string;
  regions: RegionConfig[];
  onSelectRegionId: (regionId: string) => void;
  eras: string[];
  eraIndex: number;
  isTurnZero?: boolean;
  isPlaying: boolean;
  movieMode: boolean;
  moviePaused: boolean;
  movieStep: number;
  scriptPlaying: boolean;
  scriptIndex: number;
  scriptTotal: number;
  speed: 1 | 2;
  stageMode: StageMode;
  focus: CameraFocus;
  models: ModelLane[];
  activeOverlay: OverlayType;
  activeChart: DocumentaryChartType | null;
  worldPresetId: string;
  worldPresets: WorldConfig[];
  worldStyleMode: WorldStyleMode;
  isMuted: boolean;
  sfxEnabled: boolean;
  cleanRecordMode: boolean;
  isRecordingVideo: boolean;
  recordingTarget: 'era' | 'script' | null;
  recordingElapsedSec: number;
  voiceoverFileName: string | null;
  onTogglePlay: () => void;
  onToggleMovieMode: () => void;
  onToggleStoryScript: () => void;
  onPrevEra: () => void;
  onNextEra: () => void;
  onToggleSpeed: () => void;
  onSelectStageMode: (mode: StageMode) => void;
  onSelectFocus: (focus: CameraFocus) => void;
  onToggleOverlay: (overlay: OverlayType) => void;
  onToggleChart: () => void;
  onSelectWorldPreset: (presetId: string) => void;
  onSelectWorldStyleMode: (mode: WorldStyleMode) => void;
  onToggleMute: () => void;
  onToggleSfx: () => void;
  onToggleCleanRecord: () => void;
  onStartRecordVideo: (target: 'era' | 'script') => void;
  onStopRecordVideo: () => void;
  onSelectVoiceoverFile: (file: File | null) => void;
}

export function TopBar({
  episodeTitle,
  regionId,
  regions,
  onSelectRegionId,
  eras,
  eraIndex,
  isTurnZero = false,
  isPlaying,
  movieMode,
  moviePaused,
  movieStep,
  scriptPlaying,
  scriptIndex,
  scriptTotal,
  speed,
  stageMode,
  focus,
  models,
  activeOverlay,
  activeChart,
  worldPresetId,
  worldPresets,
  worldStyleMode,
  isMuted,
  sfxEnabled,
  cleanRecordMode,
  isRecordingVideo,
  recordingTarget,
  recordingElapsedSec,
  voiceoverFileName,
  onTogglePlay,
  onToggleMovieMode,
  onToggleStoryScript,
  onPrevEra,
  onNextEra,
  onToggleSpeed,
  onSelectStageMode,
  onSelectFocus,
  onToggleOverlay,
  onToggleChart,
  onSelectWorldPreset,
  onSelectWorldStyleMode,
  onToggleMute,
  onToggleSfx,
  onToggleCleanRecord,
  onStartRecordVideo,
  onStopRecordVideo,
  onSelectVoiceoverFile,
}: TopBarProps) {
  const [recordMenuOpen, setRecordMenuOpen] = useState(false);
  const recordMenuRef = useRef<HTMLDivElement | null>(null);
  const voiceoverInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!recordMenuOpen) return;
    const onPointerDown = (ev: PointerEvent) => {
      if (recordMenuRef.current && !recordMenuRef.current.contains(ev.target as Node)) {
        setRecordMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [recordMenuOpen]);

  const isGroundCutscene =
    stageMode === 'street' ||
    stageMode === 'port' ||
    stageMode === 'factory' ||
    stageMode === 'delta';

  return (
    <header className="relative z-20 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-3 py-1.5 bg-[#0b0f1c]/96 border-b border-slate-800/90">
      {/* Left: Episode Title + Region Selector + Tear-off Calendar Era Card */}
      <div className="flex items-center gap-2.5 min-w-0">
        <h1 className="font-[var(--font-display)] text-sm lg:text-base font-bold tracking-tight text-slate-50 truncate whitespace-nowrap">
          {episodeTitle}
        </h1>
        {!cleanRecordMode && regions.length > 0 && (
          <select
            aria-label="Active Region"
            value={regionId}
            onChange={(e) => onSelectRegionId(e.target.value)}
            title="Switch Region / State Config"
            className="hidden md:block bg-[#141a29] border border-slate-700/80 rounded-md px-2 py-1 text-[11px] font-medium text-slate-200 focus:outline-none focus:border-amber-400/70 max-w-[130px] truncate cursor-pointer shrink-0"
          >
            {regions.map((r) => (
              <option key={r.id} value={r.id} className="bg-[#0b0f1c] text-slate-100">
                {r.displayName}
              </option>
            ))}
          </select>
        )}
        <EraFlipCard
          eraLabel={eras[eraIndex] ?? ''}
          eraIndex={eraIndex}
          totalEras={eras.length}
          isTurnZero={isTurnZero}
        />
      </div>

      {/* Hidden in Clean Record Mode (H) for spotless 16:9 OBS recording */}
      {!cleanRecordMode && (
        <>
          {/* Center: 4 Slabs | Shared World Toggle + Preset + Cutscenes + Movie/Script + Playback */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Primary V1 / V2 Board Switch: 4 Slabs | Shared World (W) */}
            <div
              role="group"
              aria-label="Board Mode"
              className="flex items-center bg-[#141a29] border border-slate-700/70 rounded-lg p-0.5"
            >
              <button
                type="button"
                onClick={() => onSelectStageMode('map')}
                title="4 Parallel Slabs incl. Real History Benchmark (0/1/2/3/4)"
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  stageMode === 'map'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>4 Slabs</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectStageMode(stageMode === 'world' ? 'map' : 'world')}
                title="V2 Shared-World Civ Mode (W)"
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  stageMode === 'world'
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/60'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Shared World</span>
                <kbd className="text-[10px] font-mono text-slate-400 bg-slate-800/80 px-1 rounded">
                  W
                </kbd>
              </button>
            </div>

            {/* Universal Map Preset Selector + 3D Table | Retro Tactical Toggle (when in Shared World) */}
            {stageMode === 'world' && (
              <div className="flex items-center gap-1.5 shrink-0">
                {worldPresets.length > 0 && (
                  <select
                    aria-label="World Map Preset"
                    value={worldPresetId}
                    onChange={(e) => onSelectWorldPreset(e.target.value)}
                    title="Swap Region Map Preset (JSON worldConfig)"
                    className="bg-[#141a29] border border-emerald-500/40 rounded-lg px-2 py-1.5 text-xs font-medium text-emerald-100 focus:outline-none focus:border-emerald-400 max-w-[155px] truncate cursor-pointer"
                  >
                    {worldPresets.map((p, idx) => {
                      const id = p.id ?? `preset_${idx}`;
                      return (
                        <option key={id} value={id} className="bg-[#0b0f1c] text-slate-100">
                          {p.name}
                        </option>
                      );
                    })}
                  </select>
                )}

                <div
                  role="group"
                  aria-label="Shared World Visual Style"
                  className="flex items-center bg-[#141a29] border border-slate-700/70 rounded-lg p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onSelectWorldStyleMode('table')}
                    title="3D Table Extruded Slabs (T)"
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      worldStyleMode === 'table'
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/60'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    3D Table
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectWorldStyleMode('retro')}
                    title="Retro Tactical Stepped Borders & Pixel Grid (T)"
                    className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      worldStyleMode === 'retro'
                        ? 'bg-amber-500/20 text-amber-200 border border-amber-400/60'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    Retro Tactical
                  </button>
                </div>
              </div>
            )}

            {/* Cutscene Scenes: Street/Port/Factory/Delta (V) + Offices (O) */}
            <div
              role="group"
              aria-label="Cutscene World"
              className="flex items-center bg-[#141a29] border border-slate-700/70 rounded-lg p-0.5"
            >
              <button
                type="button"
                onClick={() => onSelectStageMode(isGroundCutscene ? 'map' : 'street')}
                title="Living Ground Cutscene: Street / Port / Factory / Delta (V)"
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isGroundCutscene
                    ? 'bg-amber-400/20 text-amber-200 border border-amber-400/50'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Car className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">
                  {stageMode === 'port'
                    ? 'Port'
                    : stageMode === 'factory'
                      ? 'Factory'
                      : stageMode === 'delta'
                        ? 'Delta'
                        : 'Street'}
                </span>
                <kbd className="text-[10px] font-mono text-slate-400 bg-slate-800/80 px-1 rounded">
                  V
                </kbd>
              </button>
              <button
                type="button"
                onClick={() => onSelectStageMode(stageMode === 'offices' ? 'map' : 'offices')}
                title="Leader Offices / Debate Mode (O)"
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  stageMode === 'offices'
                    ? 'bg-sky-400/20 text-sky-200 border border-sky-400/50'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Offices</span>
                <kbd className="text-[10px] font-mono text-slate-400 bg-slate-800/80 px-1 rounded">
                  O
                </kbd>
              </button>
            </div>

            {/* Play Story Script (supports mode: "world" + all cutscenes) */}
            <button
              type="button"
              onClick={onToggleStoryScript}
              title="Play Story Script (story_ep01 shots)"
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                scriptPlaying
                  ? 'bg-emerald-600 border-emerald-400 text-white'
                  : 'bg-[#141a29] border-slate-700/70 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Clapperboard className="w-3.5 h-3.5 text-emerald-300" />
              <span className="hidden lg:inline">
                {scriptPlaying ? `Script ${scriptIndex + 1}/${scriptTotal}` : 'Play Story Script'}
              </span>
            </button>

            {/* Load Audio (MP3/WAV) Master Clock directly beside Play Story Script */}
            <div className="flex items-center rounded-lg border border-sky-500/45 bg-[#141a29] overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => voiceoverInputRef.current?.click()}
                title={
                  voiceoverFileName
                    ? `Master Clock Audio: ${voiceoverFileName} (click to replace)`
                    : 'Load local MP3/WAV as audio-first master clock for Play Story Script'
                }
                className="flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-950/50 transition-colors whitespace-nowrap"
              >
                <Mic className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span className="max-w-[96px] truncate">
                  {voiceoverFileName ? voiceoverFileName : 'Load Audio'}
                </span>
              </button>
              {voiceoverFileName && (
                <button
                  type="button"
                  onClick={() => onSelectVoiceoverFile(null)}
                  title="Clear loaded audio master clock"
                  aria-label="Clear loaded audio"
                  className="px-1.5 py-1.5 border-l border-sky-500/35 text-slate-400 hover:text-white hover:bg-sky-950/60 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Record & Play Script (calls getDisplayMedia directly on click) */}
            <button
              type="button"
              onClick={() => {
                if (isRecordingVideo) {
                  onStopRecordVideo();
                } else {
                  onStartRecordVideo('script');
                }
              }}
              title="Capture current tab (HTML overlays + 3D + audio) and auto-play Story Script from Shot 1"
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                isRecordingVideo
                  ? 'bg-red-600 border-red-400 text-white'
                  : 'bg-rose-950/70 border-rose-500/70 text-rose-100 hover:bg-rose-600/80 hover:text-white'
              }`}
            >
              {isRecordingVideo ? (
                <>
                  <Square className="w-3 h-3 fill-current" />
                  <span className="font-mono tabular-nums">
                    Stop {Math.floor(recordingElapsedSec / 60)}:
                    {String(Math.floor(recordingElapsedSec % 60)).padStart(2, '0')}
                  </span>
                </>
              ) : (
                <>
                  <Video className="w-3.5 h-3.5 text-rose-300" />
                  <span className="hidden xl:inline">Record &amp; Play Script</span>
                  <span className="xl:hidden">Rec Script</span>
                </>
              )}
            </button>

            {/* Auto-Play Movie Mode (M) */}
            <button
              type="button"
              onClick={onToggleMovieMode}
              title="Auto-Play Movie Mode — 1-Click Documentary Choreography (M)"
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                movieMode
                  ? 'bg-red-600 border-red-400 text-white'
                  : 'bg-[#1a131c] border-amber-500/50 text-amber-200 hover:bg-amber-500/15'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>
                {movieMode
                  ? moviePaused
                    ? `Paused ${movieStep + 1}/5`
                    : `Movie ${movieStep + 1}/5`
                  : 'Movie'}
              </span>
              <kbd className="text-[10px] font-mono px-1 rounded bg-black/30 text-current">
                M
              </kbd>
            </button>

            {/* Playback */}
            <div className="flex items-center bg-[#141a29] border border-slate-700/70 rounded-lg p-0.5">
              <button
                type="button"
                onClick={onPrevEra}
                disabled={eraIndex === 0}
                title="Previous Era (Left Arrow)"
                className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-700/60 disabled:opacity-35 disabled:pointer-events-none transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                title={movieMode ? 'Pause / Resume Movie Mode (Space)' : 'Play / Pause (Space)'}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0"
              >
                {(movieMode ? !moviePaused : isPlaying) ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onNextEra}
                disabled={eraIndex >= eras.length - 1}
                title="Next Era (Right Arrow)"
                className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-700/60 disabled:opacity-35 disabled:pointer-events-none transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleSpeed}
              title="Playback Speed"
              className="px-2 py-1.5 rounded-lg border border-slate-700/70 bg-[#141a29] hover:bg-slate-800 text-xs font-mono font-semibold text-slate-200 tabular-nums transition-colors whitespace-nowrap shrink-0"
            >
              {speed}x
            </button>

            {/* Camera Focus & Split Close-Up */}
            {stageMode === 'map' && (
              <div
                role="group"
                aria-label="Camera Focus"
                className="hidden 2xl:flex items-center bg-[#141a29] border border-slate-700/70 rounded-lg p-0.5"
              >
                <button
                  type="button"
                  onClick={() => onSelectFocus('all')}
                  className={`px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    focus === 'all'
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  All {models.length >= 4 ? 4 : 3}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectFocus(focus === 'split' ? 'all' : 'split')}
                  title="Split-Screen Close-Up Mode (S)"
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    focus === 'split'
                      ? 'bg-amber-400/20 text-amber-200 border border-amber-400/50'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Columns3 className="w-3 h-3" />
                  <kbd className="text-[10px] font-mono text-slate-400 bg-slate-800/80 px-1 rounded">
                    S
                  </kbd>
                </button>
                {models.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectFocus(m.id)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      focus === m.id
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: m.color }}
                    />
                    <span>{m.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Charts, Fate Die, Newspaper, Overlays, Audio, Clean Record, Load JSON */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleChart}
              title="16:9 Documentary Charts: Budget / Compare / Race (B)"
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeChart
                  ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200'
                  : 'bg-[#141a29] border-slate-700/70 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-emerald-300" />
              <kbd className="text-[10px] font-mono text-slate-400 bg-slate-800/90 px-1 rounded">
                B
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => onToggleOverlay(activeOverlay === 'families' ? 'none' : 'families')}
              title="3 Recurring Human Families Across All 4 Timelines (F)"
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeOverlay === 'families'
                  ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                  : 'bg-[#141a29] border-slate-700/70 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-sky-300" />
              <span className="hidden 2xl:inline">Families</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleOverlay(activeOverlay === 'fateRoll' ? 'none' : 'fateRoll')}
              title="Fate Engine d100 Roll (D)"
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeOverlay === 'fateRoll'
                  ? 'bg-amber-500/25 border-amber-400/80 text-amber-200'
                  : 'bg-[#141a29] border-slate-700/70 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Dices className="w-3.5 h-3.5 text-amber-300" />
              <kbd className="text-[10px] font-mono text-slate-400 bg-slate-800/90 px-1 rounded">
                D
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => onToggleOverlay(activeOverlay === 'newspaper' ? 'none' : 'newspaper')}
              title="The Bengal Chronicle Midnight Edition (N)"
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeOverlay === 'newspaper'
                  ? 'bg-amber-100/20 border-amber-200/70 text-amber-100'
                  : 'bg-[#141a29] border-slate-700/70 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5 text-amber-200" />
              <kbd className="text-[10px] font-mono text-slate-400 bg-slate-800/90 px-1 rounded">
                N
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => onToggleOverlay(activeOverlay === 'rawQuote' ? 'none' : 'rawQuote')}
              title="Raw AI Quote & Reasoning (Q)"
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeOverlay === 'rawQuote'
                  ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                  : 'bg-[#141a29] border-slate-700/70 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" />
              <kbd className="text-[10px] font-mono text-slate-400 bg-slate-800/90 px-1 rounded">
                Q
              </kbd>
            </button>

            <button
              type="button"
              onClick={() =>
                onToggleOverlay(activeOverlay === 'reportCard' ? 'none' : 'reportCard')
              }
              title="Hidden Report Card Finale (R)"
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeOverlay === 'reportCard'
                  ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                  : 'bg-[#141a29] border-slate-700/70 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <kbd className="text-[10px] font-mono text-slate-400 bg-slate-800/90 px-1 rounded">
                R
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => onToggleOverlay(activeOverlay === 'coldOpen' ? 'none' : 'coldOpen')}
              title="Cold Open Crisis Card (C)"
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeOverlay === 'coldOpen'
                  ? 'bg-red-500/25 border-red-400/70 text-red-200'
                  : 'bg-[#141a29] border-slate-700/70 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              <kbd className="text-[10px] font-mono text-slate-400 bg-slate-800/90 px-1 rounded">
                C
              </kbd>
            </button>

            <div className="flex items-center bg-[#141a29] border border-slate-700/70 rounded-lg overflow-hidden shrink-0">
              <button
                type="button"
                onClick={onToggleMute}
                title={isMuted ? 'Unmute Master Audio (A)' : 'Mute Master Audio (A)'}
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                className={`p-1.5 transition-colors ${
                  isMuted ? 'text-slate-500 hover:text-slate-200' : 'text-amber-300 hover:bg-slate-800'
                }`}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onToggleSfx}
                title={
                  sfxEnabled
                    ? 'Foley & Scene Ambience ON (Click to mute SFX while keeping voiceover)'
                    : 'Foley & Scene Ambience OFF'
                }
                className={`px-1.5 py-1 border-l border-slate-700/70 text-[10px] font-mono font-semibold transition-colors ${
                  sfxEnabled && !isMuted
                    ? 'text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                SFX
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleOverlay(activeOverlay === 'loadJson' ? 'none' : 'loadJson')}
              title="Load Episode JSON or Story Script"
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-700/70 bg-[#141a29] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">JSON</span>
            </button>

            <button
              type="button"
              onClick={onToggleCleanRecord}
              title="Hide UI (H)"
              className="flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-700/70 bg-[#141a29] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Hide UI</span>
              <kbd className="text-[10px] font-mono text-slate-400 bg-slate-800/90 px-1 rounded">
                H
              </kbd>
            </button>

            {/* One-Click Record Video Button + Optional Voiceover/Era Popover */}
            <div ref={recordMenuRef} className="relative flex items-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (isRecordingVideo) {
                    onStopRecordVideo();
                    setRecordMenuOpen(false);
                  } else {
                    setRecordMenuOpen(false);
                    onStartRecordVideo('script');
                  }
                }}
                title={
                  isRecordingVideo
                    ? `Stop Recording (${recordingTarget === 'script' ? 'Script' : 'Era'})`
                    : 'One-Click Record Clean 60fps Video of Story Script + event_log.json'
                }
                className={`flex items-center gap-1.5 px-2.5 py-1.5 border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isRecordingVideo
                    ? 'rounded-lg bg-red-600 border-red-400 text-white'
                    : 'rounded-l-lg bg-[#141a29] border-rose-500/45 text-rose-200 hover:bg-rose-950/50'
                }`}
              >
                {isRecordingVideo ? (
                  <>
                    <Square className="w-3 h-3 fill-current" />
                    <span className="font-mono tabular-nums">
                      REC {Math.floor(recordingElapsedSec / 60)}:
                      {String(Math.floor(recordingElapsedSec % 60)).padStart(2, '0')}
                    </span>
                  </>
                ) : (
                  <>
                    <Video className="w-3.5 h-3.5 text-rose-400" />
                    <span className="hidden sm:inline">Record Video</span>
                  </>
                )}
              </button>

              {!isRecordingVideo && (
                <button
                  type="button"
                  aria-label="Recording Options"
                  onClick={() => setRecordMenuOpen((o) => !o)}
                  title="Voiceover MP3 & Record Era options"
                  className="px-1.5 py-1.5 rounded-r-lg border border-l-0 border-rose-500/45 bg-[#141a29] text-rose-300 hover:bg-rose-950/50 transition-colors"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              )}

              {recordMenuOpen && !isRecordingVideo && (
                <div className="absolute right-0 top-full mt-2 w-60 rounded-xl border border-slate-700/90 bg-[#0d1220] p-2.5 shadow-2xl z-50">
                  <div className="grid grid-cols-2 gap-1.5 mb-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRecordMenuOpen(false);
                        onStartRecordVideo('era');
                      }}
                      className="px-2.5 py-2 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/50 text-xs font-semibold text-rose-100 transition-colors"
                    >
                      Record Era
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecordMenuOpen(false);
                        onStartRecordVideo('script');
                      }}
                      className="px-2.5 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/50 text-xs font-semibold text-emerald-100 transition-colors"
                    >
                      Record Script
                    </button>
                  </div>

                  <div className="pt-2 border-t border-slate-800/90 flex items-center justify-between gap-1.5">
                    <input
                      ref={voiceoverInputRef}
                      type="file"
                      accept="audio/mpeg,audio/mp3,audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        onSelectVoiceoverFile(file);
                        e.currentTarget.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => voiceoverInputRef.current?.click()}
                      className="flex-1 flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-[#141a29] hover:bg-slate-800 border border-slate-700/70 text-[11px] text-slate-200 truncate"
                      title="Optional Voiceover MP3 routed into recorded stream"
                    >
                      <Mic className="w-3 h-3 text-amber-300 shrink-0" />
                      <span className="truncate">
                        {voiceoverFileName ?? 'Voiceover MP3 (opt)'}
                      </span>
                    </button>
                    {voiceoverFileName && (
                      <button
                        type="button"
                        onClick={() => onSelectVoiceoverFile(null)}
                        title="Remove Voiceover MP3"
                        className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </header>
  );
}
