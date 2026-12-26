import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Terminal,
  Award,
  AlertTriangle,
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
  ChevronDown,
  Package,
  SlidersHorizontal,
  Sun,
  Moon,
  LayoutGrid,
  Minimize2,
  Maximize2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  CameraFocus,
  DocumentaryChartType,
  HudMode,
  LightingPreset,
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
  sfxGain?: number;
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
  onChangeSfxGain?: (gain: number) => void;
  onToggleCleanRecord: () => void;
  onStartRecordVideo: (target: 'era' | 'script') => void;
  onStopRecordVideo: () => void;
  onSelectVoiceoverFile: (file: File | null) => void;
  hudMode?: HudMode;
  onToggleHudMode?: () => void;
  lightingPreset?: LightingPreset;
  onToggleLightingPreset?: () => void;
  showBottomDashboard?: boolean;
  onToggleBottomDashboard?: () => void;
  showSubtitles?: boolean;
  onToggleSubtitles?: () => void;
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
  scriptPlaying,
  scriptIndex,
  scriptTotal,
  speed,
  stageMode,
  focus,
  activeOverlay,
  activeChart,
  worldPresetId,
  worldPresets,
  worldStyleMode,
  isMuted,
  sfxEnabled,
  sfxGain = 0.38,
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
  onChangeSfxGain,
  onToggleCleanRecord,
  onStartRecordVideo,
  onStopRecordVideo,
  hudMode = 'full',
  onToggleHudMode,
  lightingPreset = 'dark',
  onToggleLightingPreset,
  showBottomDashboard = false,
  onToggleBottomDashboard,
  showSubtitles = false,
  onToggleSubtitles,
}: TopBarProps) {
  const [controlsOpen, setControlsOpen] = useState(false);
  const [renderMenuOpen, setRenderMenuOpen] = useState(false);
  const controlsRef = useRef<HTMLDivElement | null>(null);
  const renderMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!controlsOpen && !renderMenuOpen) return;
    const onPointerDown = (ev: PointerEvent) => {
      if (controlsRef.current && !controlsRef.current.contains(ev.target as Node)) {
        setControlsOpen(false);
      }
      if (renderMenuRef.current && !renderMenuRef.current.contains(ev.target as Node)) {
        setRenderMenuOpen(false);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setControlsOpen(false);
        setRenderMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [controlsOpen, renderMenuOpen]);

  const isGroundCutscene =
    stageMode === 'street' ||
    stageMode === 'port' ||
    stageMode === 'factory' ||
    stageMode === 'delta';

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <header className="relative z-20 flex items-center justify-between gap-3 px-4 py-1.5 bg-[#0b0f1c]/96 border-b border-slate-800/90">
      {/* Left: Title + Region Selector + Era Indicator */}
      <div className="flex items-center gap-3 min-w-0">
        <h1 className="font-[var(--font-display)] text-sm lg:text-base font-bold tracking-tight text-slate-50 truncate whitespace-nowrap">
          {episodeTitle}
        </h1>

        {!cleanRecordMode && regions.length > 0 && (
          <select
            aria-label="Active Region"
            value={regionId}
            onChange={(e) => onSelectRegionId(e.target.value)}
            title="Switch Region / State Config"
            className="hidden sm:block bg-[#141a29] border border-slate-700/80 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-200 focus:outline-none focus:border-amber-400/70 max-w-[200px] whitespace-nowrap cursor-pointer shrink-0"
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

        {voiceoverFileName && !cleanRecordMode && (
          <span
            title={`Loaded Master Audio: ${voiceoverFileName}`}
            className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300 max-w-[260px] whitespace-nowrap"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span className="whitespace-nowrap">{voiceoverFileName}</span>
          </span>
        )}
      </div>

      {/* Right: 3 Clean Primary Controls + Collapsible [ Controls ▾ ] Menu */}
      {!cleanRecordMode && (
        <div className="flex items-center gap-2 shrink-0">
          {/* Primary 1: Episode Pack (Script .json + Master Audio .mp3/.wav) */}
          <button
            type="button"
            onClick={() => onToggleOverlay('loadJson')}
            title="Open Episode Pack (Script .json + Master Audio .mp3/.wav)"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
              activeOverlay === 'loadJson'
                ? 'bg-amber-400/20 border-amber-400/70 text-amber-200'
                : 'bg-[#141a29] border-slate-700/80 text-slate-100 hover:bg-slate-800 hover:border-slate-500'
            }`}
          >
            <Package className="w-3.5 h-3.5 text-amber-300" />
            <span>Episode Pack</span>
          </button>

          {/* Primary 2: Unified [ Render ▾ ] split dropdown (Preview OR Render & Record) */}
          <div className="relative" ref={renderMenuRef}>
            {isRecordingVideo ? (
              <button
                type="button"
                onClick={onStopRecordVideo}
                title="Stop recording and save .webm"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-red-400/80 bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors whitespace-nowrap"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>
                  Stop &amp; Save {recordingTarget === 'script' ? '· ' + formatTimer(recordingElapsedSec) : ''}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setRenderMenuOpen((v) => !v)}
                aria-expanded={renderMenuOpen}
                aria-haspopup="menu"
                title="Preview playback or Render & Record current tab"
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap ${
                  scriptPlaying
                    ? 'bg-amber-400 border-amber-300 text-slate-950 hover:bg-amber-300'
                    : renderMenuOpen
                      ? 'bg-rose-500/30 border-rose-400/80 text-white'
                      : 'bg-rose-600/22 border-rose-400/65 text-rose-100 hover:bg-rose-600/35'
                }`}
              >
                {scriptPlaying ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Clapperboard className="w-3.5 h-3.5 text-rose-300" />
                )}
                <span>
                  {scriptPlaying ? `Preview ${scriptIndex + 1}/${scriptTotal}` : 'Render'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    renderMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}

            {renderMenuOpen && !isRecordingVideo && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-slate-700/90 bg-[#0d1322]/96 backdrop-blur-[2px] p-1.5 shadow-2xl z-50 space-y-1"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setRenderMenuOpen(false);
                    onToggleStoryScript();
                  }}
                  className="w-full flex items-start gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-slate-800/90 transition-colors"
                >
                  {scriptPlaying ? (
                    <Pause className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  ) : (
                    <Play className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">
                      {scriptPlaying ? 'Stop Preview' : 'Render (Preview)'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Play audio + script from 0:00 without recording.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setRenderMenuOpen(false);
                    onStartRecordVideo('script');
                  }}
                  className="w-full flex items-start gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-rose-500/15 border border-transparent hover:border-rose-500/40 transition-colors"
                >
                  <Clapperboard className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-rose-200">
                      Render &amp; Record
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Confirm tab capture first, then play from 0:00 &amp; save .webm.
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Collapsible [ Controls ▾ ] Dropdown containing all secondary tools & shortcuts */}
          <div className="relative" ref={controlsRef}>
            <button
              type="button"
              onClick={() => setControlsOpen((v) => !v)}
              aria-expanded={controlsOpen}
              aria-haspopup="menu"
              title="All views, overlays, playback, audio & recording tools"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                controlsOpen
                  ? 'bg-slate-700 border-slate-500 text-white'
                  : 'bg-[#141a29] border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Controls</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  controlsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {controlsOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 w-[310px] rounded-2xl border border-slate-700/90 bg-[#0d1322]/96 backdrop-blur-[2px] p-3 shadow-2xl z-50 space-y-3"
              >
                {/* Playback & Era Stepping */}
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 mb-1.5">
                    Playback &amp; Eras
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      onClick={onPrevEra}
                      disabled={eraIndex <= 0 && isTurnZero}
                      className="flex items-center justify-center p-1.5 rounded-lg border border-slate-700/70 bg-[#141c2e] text-slate-200 hover:bg-slate-800 disabled:opacity-35"
                      title="Previous Era (←)"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onTogglePlay}
                      className={`flex items-center justify-center gap-1 p-1.5 rounded-lg border text-xs font-semibold ${
                        isPlaying
                          ? 'bg-amber-400 border-amber-300 text-slate-950'
                          : 'border-slate-700/70 bg-[#141c2e] text-slate-200 hover:bg-slate-800'
                      }`}
                      title="Era Auto-Advance"
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={onNextEra}
                      disabled={eraIndex >= eras.length - 1}
                      className="flex items-center justify-center p-1.5 rounded-lg border border-slate-700/70 bg-[#141c2e] text-slate-200 hover:bg-slate-800 disabled:opacity-35"
                      title="Next Era (→)"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onToggleSpeed}
                      className="rounded-lg border border-slate-700/70 bg-[#141c2e] text-xs font-mono font-bold text-slate-200 hover:bg-slate-800"
                      title="Toggle Playback Speed"
                    >
                      {speed}x
                    </button>
                  </div>
                </div>

                {/* Views / Stage Modes */}
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 mb-1.5">
                    Views &amp; Stage Modes
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectStageMode('map')}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        stageMode === 'map'
                          ? 'bg-slate-700 border-slate-500 text-white'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <MapIcon className="w-3.5 h-3.5" />
                      <span>4 Slabs</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectStageMode(stageMode === 'world' ? 'map' : 'world')}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        stageMode === 'world'
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Globe2 className="w-3.5 h-3.5 text-emerald-400" />
                        Shared World
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400">W</kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectStageMode(isGroundCutscene ? 'map' : 'street')}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        isGroundCutscene
                          ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Car className="w-3.5 h-3.5" />
                        Street
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400">V</kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectStageMode(stageMode === 'offices' ? 'map' : 'offices')}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        stageMode === 'offices'
                          ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        Offices
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400">O</kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectStageMode('map');
                        onSelectFocus(focus === 'split' ? 'all' : 'split');
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        focus === 'split'
                          ? 'bg-slate-700 border-slate-500 text-white'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <Columns3 className="w-3.5 h-3.5" />
                      <span>Split Screen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectStageMode(stageMode === 'lineup' ? 'map' : 'lineup')}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        stageMode === 'lineup'
                          ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5 text-sky-300" />
                      <span>Lineup</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleMovieMode}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        movieMode && !moviePaused
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Film className="w-3.5 h-3.5" />
                        Movie
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400">M</kbd>
                    </button>
                  </div>

                  {stageMode === 'world' && (
                    <div className="mt-2 flex items-center gap-1.5">
                      {worldPresets.length > 0 && (
                        <select
                          aria-label="World Map Preset"
                          value={worldPresetId}
                          onChange={(e) => onSelectWorldPreset(e.target.value)}
                          className="flex-1 bg-[#141c2e] border border-emerald-500/40 rounded-lg px-2 py-1 text-[11px] text-emerald-100"
                        >
                          {worldPresets.map((p, idx) => {
                            const id = p.id ?? `preset_${idx}`;
                            return (
                              <option key={id} value={id} className="bg-[#0b0f1c]">
                                {p.name}
                              </option>
                            );
                          })}
                        </select>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onSelectWorldStyleMode(worldStyleMode === 'table' ? 'retro' : 'table')
                        }
                        className="px-2 py-1 rounded-lg border border-slate-700 bg-[#141c2e] text-[10px] font-mono text-slate-200 hover:bg-slate-800"
                      >
                        {worldStyleMode === 'table' ? '3D Table' : 'Retro'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Documentary Overlays & Shortcuts (B / D / N / Q / R / C / Families) */}
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 mb-1.5">
                    Overlays &amp; Shortcuts
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onToggleChart();
                        setControlsOpen(false);
                      }}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        activeChart
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <BarChart3 className="w-3.5 h-3.5" />
                        Charts
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400">B</kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleOverlay('families');
                        setControlsOpen(false);
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        activeOverlay === 'families'
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5 text-amber-300" />
                      <span>Families</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleOverlay('fateRoll');
                        setControlsOpen(false);
                      }}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        activeOverlay === 'fateRoll'
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Dices className="w-3.5 h-3.5" />
                        Dice
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400">D</kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleOverlay('newspaper');
                        setControlsOpen(false);
                      }}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        activeOverlay === 'newspaper'
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Newspaper className="w-3.5 h-3.5" />
                        Paper
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400">N</kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleOverlay('rawQuote');
                        setControlsOpen(false);
                      }}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        activeOverlay === 'rawQuote'
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Terminal className="w-3.5 h-3.5" />
                        Quotes
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400">Q</kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleOverlay('reportCard');
                        setControlsOpen(false);
                      }}
                      className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        activeOverlay === 'reportCard'
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5" />
                        Report
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400">R</kbd>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleOverlay('coldOpen');
                        setControlsOpen(false);
                      }}
                      className={`col-span-2 flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        activeOverlay === 'coldOpen'
                          ? 'bg-red-500/20 border-red-400/60 text-red-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                        Cold Open
                      </span>
                      <kbd className="text-[9px] font-mono text-slate-400">C</kbd>
                    </button>
                  </div>
                </div>

                {/* Audio, Clean Record & Capture */}
                <div className="pt-2 border-t border-slate-800/90 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleSfx}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                      sfxEnabled
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200'
                        : 'bg-[#141c2e] border-slate-700/70 text-slate-400'
                    }`}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>SFX {sfxEnabled ? 'On' : 'Off'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleMute}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                      isMuted
                        ? 'bg-red-500/15 border-red-500/40 text-red-200'
                        : 'bg-[#141c2e] border-slate-700/70 text-slate-300'
                    }`}
                  >
                    {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>{isMuted ? 'Muted' : 'Audio On'}</span>
                  </button>
                  <label className="col-span-2 flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-700/70 bg-[#141c2e] text-[11px] font-medium text-slate-300">
                    <span className="shrink-0 text-slate-400">SFX Gain</span>
                    <input
                      type="range"
                      min={0}
                      max={0.65}
                      step={0.01}
                      value={sfxGain}
                      disabled={!sfxEnabled}
                      onChange={(e) => onChangeSfxGain?.(Number(e.target.value))}
                      className="flex-1 h-1.5 accent-emerald-400 cursor-pointer disabled:opacity-40"
                    />
                    <span className="w-8 text-right font-mono tabular-nums text-[10px] text-emerald-300">
                      {sfxGain.toFixed(2)}
                    </span>
                  </label>
                  {onToggleSubtitles && (
                    <button
                      type="button"
                      onClick={onToggleSubtitles}
                      className={`col-span-2 flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        showSubtitles
                          ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span>Subtitles</span>
                      <span className="font-mono text-[10px]">{showSubtitles ? 'ON' : 'OFF'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onToggleCleanRecord();
                      setControlsOpen(false);
                    }}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-slate-700/70 bg-[#141c2e] text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <EyeOff className="w-3.5 h-3.5" />
                      Hide UI
                    </span>
                    <kbd className="text-[9px] font-mono text-slate-400">H</kbd>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onStartRecordVideo('era');
                      setControlsOpen(false);
                    }}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-rose-500/50 bg-rose-500/15 text-xs font-medium text-rose-200 hover:bg-rose-500/25"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Record Video</span>
                  </button>
                  {onToggleLightingPreset && (
                    <button
                      type="button"
                      onClick={onToggleLightingPreset}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        lightingPreset === 'daylight'
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      {lightingPreset === 'daylight' ? (
                        <Sun className="w-3.5 h-3.5 text-amber-300" />
                      ) : (
                        <Moon className="w-3.5 h-3.5 text-sky-300" />
                      )}
                      <span>{lightingPreset === 'daylight' ? 'Daylight' : 'Dark Set'}</span>
                    </button>
                  )}
                  {onToggleHudMode && (
                    <button
                      type="button"
                      onClick={onToggleHudMode}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        hudMode === 'minimal'
                          ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      {hudMode === 'minimal' ? (
                        <Maximize2 className="w-3.5 h-3.5" />
                      ) : (
                        <Minimize2 className="w-3.5 h-3.5" />
                      )}
                      <span>{hudMode === 'minimal' ? 'Minimal HUD' : 'Full HUD'}</span>
                    </button>
                  )}
                  {onToggleBottomDashboard && (
                    <button
                      type="button"
                      onClick={onToggleBottomDashboard}
                      className={`col-span-2 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        showBottomDashboard
                          ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                          : 'bg-[#141c2e] border-slate-700/70 text-slate-300 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>
                        {showBottomDashboard ? 'Stats Strip: Shown in Play' : 'Stats Strip: Hidden in Play'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
