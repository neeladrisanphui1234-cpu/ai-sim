import { Component, ErrorInfo, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Swords } from 'lucide-react';
import { BENGAL_1947_2026 } from './data/defaultEpisode';
import { BENGAL_STORY_SCRIPT } from './data/defaultSharedWorld';
import { WORLD_PRESETS } from './data/worldPresets';
import { buildFateVerdictForEra, generateNewspaperEdition } from './data/fateEngine';
import {
  ArcGaugeSpec,
  CameraFocus,
  ChanceRollSpec,
  ChatBubbleSpec,
  CompactScoreboardSpec,
  CutawayPlateSpec,
  DataSlideSpec,
  DeskIntroSpec,
  ClashDomain,
  ClashSpec,
  HairlineStampSpec,
  RegionStatesSpec,
  AtmosphereMode,
  BloodlineSpec,
  RankBadgeSpec,
  VerdictCardSpec,
  DocumentaryChartType,
  EpisodeData,
  EraFateVerdict,
  FlipCalendarSpec,
  FloatingCalloutSpec,
  ForkCueId,
  HeadlineCardSpec,
  HudMode,
  LightingPreset,
  MapEventSpec,
  OdometerBadgeSpec,
  OverlayType,
  PaperCardSpec,
  SlamStampSpec,
  SplitCompareSpec,
  SpotlightMetric,
  StageMode,
  StoryShot,
  WorldConfig,
  WorldConfigHotspot,
  WorldConflictEvent,
  WorldStyleMode,
  YearDialWipeSpec,
  inferClashDomain,
  resolveShotFactionId,
  normalizeStoryShot,
  computeFinalAverage,
} from './types/episode';
import { getDefaultEpisodeForRegion, resolveRegionConfig } from './regions';
import { RegionProvider, useRegion } from './regions/RegionContext';
import { DioramaStage } from './three/DioramaStage';
import { SharedWorldInspection } from './three/SharedWorldStage';
import { computeGroundInfraTier } from './three/StreetWorld';
import { SoundEngine } from './audio/SoundEngine';
import {
  DEFAULT_UI_SFX_GAIN,
  connectMasterAudioElement,
  getMixedRecordingAudioStream,
  playMapArrowLaunch,
  playUiSfx,
  resumeUiAudioContext,
  setUiSfxGain,
  setUiSfxMuted,
} from './audio/uiSfx';
import {
  CanvasVideoRecorder,
  RecordModeTarget,
  ShotEventLogEntry,
  downloadCompactEventLog,
} from './audio/VideoRecorder';
import { TopBar } from './components/TopBar';
import { ReasoningMemoOverlay } from './components/ReasoningMemoOverlay';
import { SpotlightZoomOverlay } from './components/SpotlightZoomOverlay';
import { HorizonEraClock } from './components/HorizonEraClock';
import { ForkCueOverlay } from './components/ForkCueOverlay';
import { FamiliesOverlay } from './components/FamiliesOverlay';
import { SilhouetteCutscene } from './components/SilhouetteCutscene';
import type { StoryCutsceneSpec } from './types/episode';
import { VIGNETTE_REGISTRY } from './vignettes/types';
import { RaceSparkline } from './components/RaceSparkline';
import { BottomStatStrips } from './components/BottomStatStrips';
import { ColdOpenOverlay } from './components/ColdOpenOverlay';
import { RawQuoteOverlay } from './components/RawQuoteOverlay';
import { ReportCardOverlay } from './components/ReportCardOverlay';
import { LoadEpisodeModal } from './components/LoadEpisodeModal';
import { FateRollOverlay } from './components/FateRollOverlay';
import { CornerDiceToast } from './components/CornerDiceToast';
import { JudgeVerdictBadge } from './components/JudgeVerdictBadge';
import { NewspaperSlamOverlay } from './components/NewspaperSlamOverlay';
import { TerritoryInspectorCard } from './components/TerritoryInspectorCard';
import { DocumentaryChartOverlay } from './components/DocumentaryChartOverlay';
import { MinimalTopHud } from './components/MinimalTopHud';
import { NarratorSubtitle } from './components/NarratorSubtitle';
import {
  ProjectedOverlayState,
  ShotClockOverlayLayer,
  ShotClockSnapshot,
} from './components/ShotClockOverlayLayer';
import { UtilityIconKind, detectUtilityIcons } from './components/NeonMicroGraphics';
import { resolveOverlayPriority } from './utils/overlayPriority';

const MOVIE_STEP_DURATIONS_MS = [3500, 5000, 3000, 4000, 5000] as const;

const GROUND_SCENES: { mode: StageMode; label: string }[] = [
  { mode: 'street', label: 'Street' },
  { mode: 'port', label: 'Port' },
  { mode: 'factory', label: 'Factory' },
  { mode: 'delta', label: 'Delta' },
];

class StageErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Scene recovery triggered' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('[StageErrorBoundary] Caught runtime warning:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen w-screen flex items-center justify-center bg-[#0b0f1c] text-slate-100 p-6">
          <div className="max-w-md rounded-xl border border-amber-500/40 bg-[#121826] p-6 text-center shadow-2xl">
            <h2 className="font-[var(--font-display)] text-lg font-bold text-white mb-2">
              Viewport Recovered
            </h2>
            <p className="text-xs text-slate-400 mb-4">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold"
            >
              Resume Simulation
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppInner() {
  const { activeRegionId, region, regions, setActiveRegionId } = useRegion();
  const [episode, setEpisode] = useState<EpisodeData>(BENGAL_1947_2026);
  const [eraIndex, setEraIndex] = useState(0);
  const [isTurnZero, setIsTurnZero] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [movieMode, setMovieMode] = useState(false);
  const [moviePaused, setMoviePaused] = useState(false);
  const [movieStep, setMovieStep] = useState(0);
  const [storyShots, setStoryShots] = useState<StoryShot[]>(
    () => BENGAL_1947_2026.storyScript ?? BENGAL_STORY_SCRIPT,
  );
  const [scriptPlaying, setScriptPlaying] = useState(false);
  const [scriptIndex, setScriptIndex] = useState(0);
  const [scriptCaption, setScriptCaption] = useState<string | null>(null);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [stageMode, setStageMode] = useState<StageMode>('map');
  const [focus, setFocus] = useState<CameraFocus>('all');
  const [overlay, setOverlay] = useState<OverlayType>('none');
  const [isMuted, setIsMuted] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [sfxGain, setSfxGain] = useState<number>(DEFAULT_UI_SFX_GAIN);
  const [cleanRecordMode, setCleanRecordMode] = useState(false);
  const [showMemo, setShowMemo] = useState(false);
  const [isEraLock, setIsEraLock] = useState(false);
  const [activeSpotlightMetric, setActiveSpotlightMetric] =
    useState<SpotlightMetric | null>(null);
  const [activeForkCue, setActiveForkCue] = useState<ForkCueId | null>(null);
  const [activeFamilyId, setActiveFamilyId] = useState<string | null>(null);
  const [activeCutscene, setActiveCutscene] = useState<StoryCutsceneSpec | null>(null);
  const [activeDataSlide, setActiveDataSlide] = useState<DataSlideSpec | null>(null);
  const [activeCallout, setActiveCallout] = useState<FloatingCalloutSpec | null>(null);
  const [hudMode, setHudMode] = useState<HudMode>('full');
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('dark');
  const [showBottomDashboard, setShowBottomDashboard] = useState(false);
  const [activeDeskIntro, setActiveDeskIntro] = useState<DeskIntroSpec | null>(null);
  const [activeHairlineStamp, setActiveHairlineStamp] = useState<HairlineStampSpec | null>(null);
  const [activeRegionStates, setActiveRegionStates] = useState<RegionStatesSpec | null>(null);
  const [activeClash, setActiveClash] = useState<ClashSpec | null>(null);
  const [activeClashDomain, setActiveClashDomain] = useState<ClashDomain>('land');
  const [activeUtilityIcons, setActiveUtilityIcons] = useState<UtilityIconKind[]>([]);
  const [activeFactionId, setActiveFactionId] = useState<string | null>(null);
  const [activeVerdictCard, setActiveVerdictCard] = useState<VerdictCardSpec | null>(null);
  const [activeBloodline, setActiveBloodline] = useState<BloodlineSpec | null>(null);
  const [activeRankBadge, setActiveRankBadge] = useState<RankBadgeSpec | null>(null);
  const [activeAtmosphere, setActiveAtmosphere] = useState<AtmosphereMode | null>(null);
  const [showSubtitles, setShowSubtitles] = useState<boolean>(false);
  const [activeYearDial, setActiveYearDial] = useState<YearDialWipeSpec | null>(null);
  const [activePaperCard, setActivePaperCard] = useState<PaperCardSpec | null>(null);
  const [activeChatBubble, setActiveChatBubble] = useState<ChatBubbleSpec | null>(null);
  const [activeArcGauge, setActiveArcGauge] = useState<ArcGaugeSpec | null>(null);
  const [activeChanceRoll, setActiveChanceRoll] = useState<ChanceRollSpec | null>(null);
  const [activeOdometer, setActiveOdometer] = useState<OdometerBadgeSpec | null>(null);
  const [activeFlipCalendar, setActiveFlipCalendar] = useState<FlipCalendarSpec | null>(null);
  const [activeSlamStamp, setActiveSlamStamp] = useState<SlamStampSpec | null>(null);
  const [activeScoreboard, setActiveScoreboard] = useState<CompactScoreboardSpec | null>(null);
  const [activeMapEvent, setActiveMapEvent] = useState<MapEventSpec | null>(null);
  const [activeCutawayPlate, setActiveCutawayPlate] = useState<CutawayPlateSpec | null>(null);
  const [activeHeadlineCard, setActiveHeadlineCard] = useState<HeadlineCardSpec | null>(null);
  const [activeSplitCompare, setActiveSplitCompare] = useState<SplitCompareSpec | null>(null);
  const [activeShotScores, setActiveShotScores] = useState<Record<string, number> | null>(null);
  const [coldOpenShotMeta, setColdOpenShotMeta] = useState<{
    headline?: string;
    sub?: string;
    borderEvent?: string;
    eraLabel?: string;
  } | null>(null);
  const [shotTextVisible, setShotTextVisible] = useState(true);
  const [ghostTransition, setGhostTransition] = useState<{ key: number; text: string } | null>(
    null,
  );
  const masterAudioRef = useRef<HTMLAudioElement | null>(null);
  const masterAudioUrlRef = useRef<string | null>(null);
  const mediaElementSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const isStartingRef = useRef(false);
  const [officeTypedChars, setOfficeTypedChars] = useState(0);
  const [fateVerdicts, setFateVerdicts] = useState<Record<number, EraFateVerdict>>({});
  const [rollTriggerKey, setRollTriggerKey] = useState(0);
  const [inspectedTerritory, setInspectedTerritory] =
    useState<SharedWorldInspection | null>(null);
  const [activeChart, setActiveChart] = useState<DocumentaryChartType | null>(null);
  const [worldPresetId, setWorldPresetId] = useState<string>(
    () => BENGAL_1947_2026.worldConfig?.id ?? 'bengal',
  );
  const [worldStyleMode, setWorldStyleMode] = useState<WorldStyleMode>('table');
  const [activeHotspots, setActiveHotspots] = useState<WorldConfigHotspot[]>([]);
  const [activeConflicts, setActiveConflicts] = useState<WorldConflictEvent[]>([]);
  const [cornerDiceState, setCornerDiceState] = useState<{
    verdict: EraFateVerdict;
    rollKey: number;
    visible: boolean;
    settled: boolean;
  } | null>(null);
  const [recordingTarget, setRecordingTarget] = useState<RecordModeTarget | null>(null);
  const [voiceoverFileName, setVoiceoverFileName] = useState<string | null>(null);
  const [webglError, setWebglError] = useState(false);

  const appRootRef = useRef<HTMLDivElement | null>(null);
  const subtitleProgressBarRef = useRef<HTMLDivElement | null>(null);
  const cutsceneProgressBarRef = useRef<HTMLDivElement | null>(null);
  const spotlightProgressBarRef = useRef<HTMLDivElement | null>(null);
  const forkProgressBarRef = useRef<HTMLDivElement | null>(null);
  const recTimerTextRef = useRef<HTMLSpanElement | null>(null);
  const isAudioSeekingRef = useRef(false);
  const suppressSfxDuringSeekRef = useRef(false);
  const audioPlayFailedRef = useRef(false);
  const lastAudioTickTimeRef = useRef(-1);
  const lastSfxShotIdxRef = useRef(-1);
  const chatReplySfxShotIdxRef = useRef(-1);
  const chanceLandSfxShotIdxRef = useRef(-1);
  const slamStampSfxShotIdxRef = useRef(-1);
  const deskIntroSfxStepRef = useRef<{ shotIdx: number; stepMask: number }>({
    shotIdx: -1,
    stepMask: 0,
  });
  const clashBoomStepRef = useRef<{ shotIdx: number; stepMask: number }>({
    shotIdx: -1,
    stepMask: 0,
  });
  const sfxEnabledRef = useRef(sfxEnabled);
  sfxEnabledRef.current = sfxEnabled;
  const isMutedRef = useRef(isMuted);
  isMutedRef.current = isMuted;
  const overlayPlanRef = useRef<ReturnType<typeof resolveOverlayPriority> | null>(null);
  const shotClockRef = useRef<ShotClockSnapshot>({
    progress: 1,
    elapsedSec: 10,
    durationSec: 4,
    clockActive: false,
  });
  const shotClockListenersRef = useRef<Set<() => void>>(new Set());
  const subscribeShotClock = useCallback((listener: () => void) => {
    shotClockListenersRef.current.add(listener);
    return () => {
      shotClockListenersRef.current.delete(listener);
    };
  }, []);
  const getShotClockSnapshot = useCallback(() => shotClockRef.current, []);
  const projectedOverlayRef = useRef<ProjectedOverlayState>({
    projectPct: null,
    clashPoint: null,
  });
  const getProjectedOverlay = useCallback(() => projectedOverlayRef.current, []);

  const syncShotProgressDom = useCallback(
    (prog: number, elapsedSec = 10, durationSec = 4, clockActive = false) => {
      const clamped = Math.max(0, Math.min(1, Number.isFinite(prog) ? prog : 0));
      const safeElapsed = Math.max(0, Number.isFinite(elapsedSec) ? elapsedSec : 0);
      const safeDur = Math.max(0.4, Number.isFinite(durationSec) ? durationSec : 4);
      const clampedStr = clamped.toFixed(4);
      const scaleStr = `scaleX(${clampedStr})`;
      if (appRootRef.current) {
        appRootRef.current.style.setProperty('--shot-progress', clampedStr);
        appRootRef.current.style.setProperty('--shot-elapsed', safeElapsed.toFixed(3));
      }
      if (subtitleProgressBarRef.current) {
        subtitleProgressBarRef.current.style.transform = scaleStr;
      }
      if (cutsceneProgressBarRef.current) {
        cutsceneProgressBarRef.current.style.transform = scaleStr;
      }
      if (spotlightProgressBarRef.current) {
        spotlightProgressBarRef.current.style.transform = scaleStr;
      }
      if (forkProgressBarRef.current) {
        forkProgressBarRef.current.style.transform = scaleStr;
      }
      const prev = shotClockRef.current;
      if (
        prev.clockActive !== clockActive ||
        Math.abs(prev.progress - clamped) > 0.0001 ||
        Math.abs(prev.elapsedSec - safeElapsed) > 0.001 ||
        Math.abs(prev.durationSec - safeDur) > 0.01
      ) {
        shotClockRef.current = {
          progress: clamped,
          elapsedSec: safeElapsed,
          durationSec: safeDur,
          clockActive,
        };
        shotClockListenersRef.current.forEach((cb) => cb());
      }
    },
    [],
  );

  const availableWorldPresets = useMemo<WorldConfig[]>(() => {
    const epWc = episode.worldConfig;
    if (epWc && !WORLD_PRESETS.some((p) => p.id && p.id === epWc.id)) {
      return [
        { ...epWc, id: epWc.id ?? 'episode_custom' },
        ...WORLD_PRESETS,
      ];
    }
    return WORLD_PRESETS;
  }, [episode.worldConfig]);

  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<DioramaStage | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [savedRecording, setSavedRecording] = useState<{
    filename: string;
    bytes: number;
    blobUrl: string;
  } | null>(null);
  const endStopTimerRef = useRef<number | null>(null);
  const lastTriggeredShotIdxRef = useRef<number>(-1);
  const [tabHiddenDuringRec, setTabHiddenDuringRec] = useState(false);
  const [recHasLiveAudio, setRecHasLiveAudio] = useState(false);
  const recorderRef = useRef<CanvasVideoRecorder | null>(null);
  const recordDelayTimerRef = useRef<number | null>(null);
  const recordEraStartIdxRef = useRef<number>(0);
  const recordPlaybackSeenRef = useRef<boolean>(false);
  const prevEraRef = useRef(0);
  const prevFocusRef = useRef<CameraFocus>('all');
  const shotSessionRef = useRef<{
    source: 'script' | 'record_script' | 'record_era';
    startPerfMs: number;
    shots: ShotEventLogEntry[];
  } | null>(null);
  const prevScriptPlayingRef = useRef(false);
  const worldStyleModeRef = useRef<WorldStyleMode>(worldStyleMode);
  worldStyleModeRef.current = worldStyleMode;
  const stageModeRef = useRef<StageMode>(stageMode);
  stageModeRef.current = stageMode;
  const speedRef = useRef<1 | 2>(speed);
  speedRef.current = speed;
  const cornerDiceTimersRef = useRef<number[]>([]);
  const cornerDiceHideDelayRef = useRef<number>(2100);
  const fateVerdictsRef = useRef<Record<number, EraFateVerdict>>(fateVerdicts);
  fateVerdictsRef.current = fateVerdicts;

  const currentEraLabel = episode.eras[eraIndex] ?? '';
  const isGroundCutscene =
    stageMode === 'street' ||
    stageMode === 'port' ||
    stageMode === 'factory' ||
    stageMode === 'delta';

  // Initialize procedural Web Audio engine
  useEffect(() => {
    const engine = new SoundEngine();
    soundRef.current = engine;

    const unlockOnce = () => {
      engine.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    window.addEventListener('keydown', unlockOnce);

    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      engine.dispose();
      soundRef.current = null;
    };
  }, []);

  useEffect(() => {
    soundRef.current?.setMuted(isMuted);
    setUiSfxMuted(isMuted || !sfxEnabled);
  }, [isMuted, sfxEnabled]);

  useEffect(() => {
    soundRef.current?.setSfxEnabled(sfxEnabled);
  }, [sfxEnabled]);

  useEffect(() => {
    setUiSfxGain(sfxGain);
  }, [sfxGain]);

  const initialEpisodeRef = useRef<EpisodeData>(episode);
  const stageMountedRef = useRef<boolean>(false);

  // Initialize Three.js WebGLRenderer ONCE on mount (reused across episodes & view switches)
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    try {
      const ep = initialEpisodeRef.current;
      const stage = new DioramaStage(
        host,
        ep.models,
        0,
        (slabId) => {
          setFocus((prev) => (prev === slabId ? 'all' : slabId));
        },
        ep.sharedWorld,
        (info) => {
          setInspectedTerritory(info);
        },
        ep.worldConfig,
        region,
      );
      stageRef.current = stage;
      stage.setProjectedOverlayCallback((projectPct, clashPoint) => {
        projectedOverlayRef.current = { projectPct, clashPoint };
      });
      stage.setWorldStyleMode(worldStyleModeRef.current);
      setActiveHotspots(stage.getActiveHotspots());
      setActiveConflicts(stage.getActiveConflicts());
      setWebglError(false);

      return () => {
        stage.setProjectedOverlayCallback(null);
        stage.dispose();
        stageRef.current = null;
      };
    } catch (err) {
      console.warn('[App] WebGL initialization warning:', err);
      setWebglError(true);
    }
  }, []);

  // Reuse the existing WebGLRenderer when switching episodes
  useEffect(() => {
    if (!stageMountedRef.current) {
      stageMountedRef.current = true;
      return;
    }
    const stage = stageRef.current;
    if (!stage) return;
    try {
      const targetRegion = resolveRegionConfig(episode.regionId ?? activeRegionId);
      stage.loadEpisode(
        episode.models,
        0,
        episode.sharedWorld,
        episode.worldConfig,
        targetRegion,
        episode.eras,
      );
      stage.setWorldStyleMode(worldStyleModeRef.current);
      setActiveHotspots(stage.getActiveHotspots());
      setActiveConflicts(stage.getActiveConflicts());
    } catch (err) {
      console.warn('[App] Episode reload warning:', err);
    }
  }, [episode, activeRegionId]);

  // Sync era stats into the 3D scene & trigger documentary audio cues
  useEffect(() => {
    stageRef.current?.setRegion(region);
    const baseline = episode.turnZeroBaseline ?? region.startingBaseline;
    const syncModels = isTurnZero
      ? episode.models.map((m) => {
          const baseEntry =
            episode.turnZeroBaseline ?? m.eras[0] ?? baseline;
          return {
            ...m,
            eras: m.eras.map((e, idx) => (idx === 0 ? (baseEntry ?? baseline) : e)),
          };
        })
      : episode.models;
    stageRef.current?.updateEpisodeEra(
      syncModels,
      isTurnZero ? 0 : eraIndex,
      isTurnZero
        ? `${baseline.label ?? region.startingBaseline.label} · Turn 0`
        : currentEraLabel,
      episode.eras,
    );
    setActiveHotspots(stageRef.current?.getActiveHotspots() ?? []);
    setActiveConflicts(stageRef.current?.getActiveConflicts() ?? []);

    setInspectedTerritory((prev) =>
      prev ? (stageRef.current?.getTerritoryInspection(prev.territoryId) ?? null) : null,
    );

    if (!isTurnZero && prevEraRef.current !== eraIndex) {
      const fromLabel =
        episode.eras[prevEraRef.current]?.split('–')[0] ?? region.startingBaseline.label;
      const toLabel =
        episode.eras[eraIndex]?.split('–')[1] ?? episode.eras[eraIndex] ?? '';
      prevEraRef.current = eraIndex;
      if (fromLabel && toLabel) {
        setGhostTransition({ key: Date.now(), text: `${fromLabel} → ${toLabel}` });
      }
      if (!suppressSfxDuringSeekRef.current && !isAudioSeekingRef.current) {
        soundRef.current?.playEraFlip();

        const hasCrisis = episode.models.some(
          (m) => m.eras[eraIndex]?.status === 'Crisis',
        );
        if (hasCrisis) {
          soundRef.current?.playDramaticBoom(0.95);
        }
      }
    }
  }, [episode, eraIndex, currentEraLabel, isTurnZero, region]);

  // Sync Shared World style mode (3D Table | Retro Tactical)
  useEffect(() => {
    stageRef.current?.setWorldStyleMode(worldStyleMode);
  }, [worldStyleMode]);

  // Sync speed multiplier into 3D stage (controls SharedWorld timelapse & route flow speed)
  useEffect(() => {
    stageRef.current?.setSpeedMultiplier(speed);
  }, [speed]);

  // Sync stageMode & ambience
  useEffect(() => {
    stageRef.current?.setStageMode(stageMode);
    soundRef.current?.setSceneAmbience(stageMode);
  }, [stageMode]);

  // Sync camera focus preset into the 3D scene + subtle zoom air whoosh
  useEffect(() => {
    stageRef.current?.setFocus(focus);
    if (prevFocusRef.current !== focus) {
      prevFocusRef.current = focus;
      if (
        overlay === 'none' &&
        !suppressSfxDuringSeekRef.current &&
        !isAudioSeekingRef.current
      ) {
        soundRef.current?.playTransitionSwoosh();
      }
    }
  }, [focus, overlay]);

  const currentFateVerdict = fateVerdicts[eraIndex];

  // Judge spotlight dimming when manual Fate Roll overlay OR settled Corner Dice Toast is active
  useEffect(() => {
    if (overlay === 'fateRoll' && currentFateVerdict?.spotlightModelId) {
      stageRef.current?.setSpotlight(currentFateVerdict.spotlightModelId);
    } else if (
      cornerDiceState?.visible &&
      cornerDiceState.settled &&
      cornerDiceState.verdict.spotlightModelId
    ) {
      stageRef.current?.setSpotlight(cornerDiceState.verdict.spotlightModelId);
    } else {
      stageRef.current?.setSpotlight(null);
    }
  }, [overlay, currentFateVerdict, cornerDiceState]);

  // Ensure a Fate verdict is created/updated for a given era
  const rollFateForEra = useCallback(
    (targetEraIdx: number, forceRandom = false): EraFateVerdict => {
      const label = episode.eras[targetEraIdx] ?? '';
      const next = buildFateVerdictForEra(
        episode.models,
        targetEraIdx,
        label,
        episode.fateShocks,
        { forceRandom },
      );
      setFateVerdicts((prev) => ({ ...prev, [targetEraIdx]: next }));
      setRollTriggerKey((k) => k + 1);
      return next;
    },
    [episode],
  );

  const clearCornerDiceChoreography = useCallback(() => {
    cornerDiceTimersRef.current.forEach((id) => clearTimeout(id));
    cornerDiceTimersRef.current = [];
    setCornerDiceState((prev) => (prev ? { ...prev, visible: false, settled: false } : null));
  }, []);

  useEffect(() => {
    return () => {
      cornerDiceTimersRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  const startCornerDiceChoreography = useCallback(
    (
      targetEraIdx: number,
      preserveWorldIfActive: boolean,
      explicitKey?: number,
      shotDurationMs?: number,
    ) => {
      cornerDiceTimersRef.current.forEach((id) => clearTimeout(id));
      cornerDiceTimersRef.current = [];

      const verdict = fateVerdictsRef.current[targetEraIdx] ?? rollFateForEra(targetEraIdx, false);
      const nextKey = explicitKey ?? Date.now();

      // Guarantee auto-close right as the shot's dur finishes (roll settles in ~1.33s)
      if (typeof shotDurationMs === 'number' && Number.isFinite(shotDurationMs)) {
        cornerDiceHideDelayRef.current = Math.max(300, Math.min(2200, shotDurationMs - 1400));
      } else {
        cornerDiceHideDelayRef.current = speedRef.current === 2 ? 1100 : 2100;
      }

      setActiveChart(null);
      setOverlay('none');

      // Zoom out to wide board while the corner die slides in and rolls
      if (preserveWorldIfActive && stageModeRef.current === 'world') {
        stageRef.current?.focusTerritory(null);
        setInspectedTerritory(null);
      } else {
        setStageMode('map');
        setFocus('all');
      }

      setCornerDiceState({
        verdict,
        rollKey: nextKey,
        visible: true,
        settled: false,
      });
    },
    [rollFateForEra],
  );

  const handleCornerDiceSettled = useCallback((verdict: EraFateVerdict) => {
    setCornerDiceState((prev) => (prev ? { ...prev, settled: true } : null));
    if (verdict.spotlightModelId) {
      soundRef.current?.playDramaticBoom(0.65);
    }

    // Smoothly zoom into the hit AI (or active hotspot in Shared World mode)
    if (stageModeRef.current === 'world') {
      const hs = stageRef.current?.getActiveHotspots()[0];
      if (hs) {
        stageRef.current?.focusHotspot(hs.id);
        if (hs.type === 'unrest' || hs.type === 'disaster') {
          soundRef.current?.playDramaticBoom(0.68);
        }
        if (hs.territoryId) {
          setInspectedTerritory(
            stageRef.current?.getTerritoryInspection(hs.territoryId) ?? null,
          );
        }
      } else {
        const cf = stageRef.current?.getActiveConflicts()[0];
        if (cf) {
          stageRef.current?.focusConflict(cf.id);
        }
      }
    } else if (verdict.spotlightModelId) {
      setFocus(verdict.spotlightModelId);
    }

    // Auto-dismiss corner dice toast cleanly when shot dur finishes
    const hideDelay = cornerDiceHideDelayRef.current;
    const hideTimer = window.setTimeout(() => {
      setCornerDiceState((prev) => (prev ? { ...prev, visible: false } : null));
    }, hideDelay);
    cornerDiceTimersRef.current.push(hideTimer);
  }, []);

  // Pick the most dramatic AI for Street Mode during Movie choreography
  const getFeaturedModelForEra = useCallback(
    (targetEraIdx: number, verdict?: EraFateVerdict): string => {
      if (verdict?.spotlightModelId) return verdict.spotlightModelId;
      let bestId = episode.models[targetEraIdx % episode.models.length]?.id ?? 'chatgpt';
      let bestScore = -1;
      for (const m of episode.models) {
        const e = m.eras[targetEraIdx] ?? m.eras[0];
        let s = 0;
        if (e.status === 'Crisis') s += 100;
        if (e.stab < 35) s += 50 - e.stab;
        if (e.wall) s += 15;
        if (s > bestScore) {
          bestScore = s;
          bestId = m.id;
        }
      }
      return bestId;
    },
    [episode.models],
  );

  // Offices Debate Mode subtle typing reveal
  const maxOfficeQuoteLen = Math.max(
    ...episode.models.map((m) => {
      const line = m.debateLines?.[eraIndex] ?? m.eras[eraIndex]?.quote ?? '';
      return line.length;
    }),
    1,
  );

  useEffect(() => {
    if (stageMode !== 'offices') return;
    setOfficeTypedChars(0);
  }, [stageMode, eraIndex, episode]);

  useEffect(() => {
    if (stageMode !== 'offices' || officeTypedChars >= maxOfficeQuoteLen) return;
    const t = window.setTimeout(() => {
      setOfficeTypedChars((c) => {
        const next = Math.min(maxOfficeQuoteLen, c + 2);
        if (next % 6 === 2) {
          soundRef.current?.playTypewriterTick((next % 12) / 12 - 0.5);
        }
        return next;
      });
    }, 22);
    return () => clearTimeout(t);
  }, [stageMode, officeTypedChars, maxOfficeQuoteLen]);

  // Standard Playback Timer (when not in Movie Mode or Story Script)
  useEffect(() => {
    if (movieMode || scriptPlaying || !isPlaying || overlay !== 'none') return;
    if (eraIndex >= episode.eras.length - 1) {
      setIsPlaying(false);
      return;
    }

    const intervalMs = speed === 1 ? 6500 : 3200;
    const timer = window.setTimeout(() => {
      setEraIndex((idx) => Math.min(episode.eras.length - 1, idx + 1));
    }, intervalMs);

    return () => clearTimeout(timer);
  }, [movieMode, scriptPlaying, isPlaying, speed, eraIndex, episode.eras.length, overlay]);

  const resolveSfxCue = useCallback((mode: string, isCrisis: boolean): string => {
    if (mode === 'newspaper') return 'paper_slam+marker_swipe';
    if (mode === 'offices' || mode === 'rawQuote') return 'typewriter_ticks';
    if (mode === 'dice' || mode === 'coldOpen' || mode === 'reportCard' || isCrisis) {
      return 'sub_boom';
    }
    if (mode === 'port') return 'port_ambience+air_whoosh';
    if (mode === 'street') return 'street_ambience+air_whoosh';
    if (mode === 'factory') return 'factory_ambience+air_whoosh';
    if (mode === 'delta') return 'delta_ambience+air_whoosh';
    return 'air_whoosh';
  }, []);

  const beginShotSession = useCallback(
    (source: 'script' | 'record_script' | 'record_era', startPerfMs?: number) => {
      shotSessionRef.current = {
        source,
        startPerfMs: startPerfMs ?? performance.now(),
        shots: [],
      };
    },
    [],
  );

  const pushShotLogEntry = useCallback(
    (entry: Omit<ShotEventLogEntry, 'tStart' | 'tEnd'>) => {
      const session = shotSessionRef.current;
      if (!session) return;
      const nowSec = Number(
        Math.max(0, (performance.now() - session.startPerfMs) / 1000).toFixed(3),
      );
      const prev = session.shots[session.shots.length - 1];
      if (prev) {
        prev.tEnd = Math.max(prev.tStart, nowSec);
      }
      session.shots.push({
        ...entry,
        tStart: nowSec,
        tEnd: nowSec,
      });
    },
    [],
  );

  const finalizeShotSession = useCallback(
    (autoDownload: boolean): ShotEventLogEntry[] => {
      const session = shotSessionRef.current;
      if (!session) return [];
      shotSessionRef.current = null;

      const endSec = Number(
        Math.max(0, (performance.now() - session.startPerfMs) / 1000).toFixed(3),
      );
      const last = session.shots[session.shots.length - 1];
      if (last) {
        last.tEnd = Math.max(last.tStart, endSec);
      }

      if (autoDownload && session.shots.length > 0) {
        downloadCompactEventLog({
          episodeTitle: episode.episodeTitle,
          recordedAt: new Date().toISOString(),
          source: session.source,
          durationSec: endSec,
          voiceoverFile: voiceoverFileName,
          shots: session.shots,
        });
      }
      return session.shots;
    },
    [episode.episodeTitle, voiceoverFileName],
  );

  const ensureMasterAudioMixerConnected = useCallback(() => {
    const audioEl = masterAudioRef.current;
    if (!audioEl || mediaElementSourceRef.current) return;
    const src = connectMasterAudioElement(audioEl);
    if (src) {
      mediaElementSourceRef.current = src;
    }
  }, []);

  const canPlayForwardSfx = useCallback(() => {
    if (suppressSfxDuringSeekRef.current || isAudioSeekingRef.current) return false;
    const audioEl = masterAudioRef.current;
    if (audioEl && masterAudioUrlRef.current) {
      if (audioEl.paused || audioEl.seeking) return false;
    }
    return true;
  }, []);

  // Story Script Shot Runner (supports mode: "world", "chart", "coldOpen", hotspotId + safe cam normalization)
  const applyStoryShot = useCallback(
    (rawShot: StoryShot, shotIdx = 0, allowSfx = true) => {
      const sfxReady = allowSfx && canPlayForwardSfx();
      try {
        const maxEra = Math.max(0, episode.eras.length - 1);
        const shot = normalizeStoryShot(rawShot, maxEra);
        const safeEra = shot.eraIndex;
        const eraLabel = episode.eras[safeEra] ?? '';
        const hasCrisis = episode.models.some(
          (m) => (m.eras[safeEra] ?? m.eras[0])?.status === 'Crisis',
        );

        const editionHeadline =
          shot.mode === 'newspaper'
            ? generateNewspaperEdition(
                episode.models,
                safeEra,
                eraLabel,
                fateVerdicts[safeEra],
              ).headline
            : '';
        const isValidModelFocus = (candidate: unknown): candidate is CameraFocus =>
          typeof candidate === 'string' &&
          (candidate === 'all' ||
            candidate === 'split' ||
            episode.models.some((m) => m.id === candidate));
        const activeFocus: CameraFocus = isValidModelFocus(shot.focus)
          ? shot.focus
          : shot.mode === 'map' || shot.mode === 'offices'
            ? 'all'
            : isValidModelFocus(focus)
              ? focus
              : 'all';
        const activeHeadline =
          shot.caption ||
          editionHeadline ||
          (episode.models.find((m) => m.id === activeFocus) ?? episode.models[0])?.eras[safeEra]
            ?.decision ||
          eraLabel;

        pushShotLogEntry({
          shotIndex: shotIdx,
          era: eraLabel,
          mode: shot.mode,
          focus: activeFocus,
          speaker: shot.speaker,
          cam: rawShot.cam ?? activeFocus,
          headline: activeHeadline,
          spotlightMetric: shot.spotlightMetric,
          textIn: shot.textIn,
          textOut: shot.textOut,
          sfxCue: resolveSfxCue(shot.mode, hasCrisis),
        });

        setEraIndex(safeEra);
        setActiveSpotlightMetric(shot.spotlightMetric ?? null);
        setActiveForkCue(shot.forkCue ?? null);
        setActiveCutscene(shot.cutscene ?? null);
        setActiveDataSlide(shot.dataSlide ?? null);
        setActiveCallout(shot.callout ?? shot.floatingCallout ?? null);
        setActiveDeskIntro(shot.deskIntro ?? null);
        setActiveHairlineStamp(shot.hairlineStamp ?? null);
        setActiveRegionStates(shot.regionStates ?? null);
        setActiveClash(shot.clash ?? null);
        setActiveVerdictCard(shot.verdictCard ?? null);
        setActiveBloodline(shot.bloodline ?? null);
        setActiveAtmosphere(shot.atmosphere ?? null);
        setActiveYearDial(shot.yearDial ?? null);
        setActivePaperCard(shot.paperCard ?? null);
        setActiveChatBubble(shot.chatBubble ?? null);
        setActiveArcGauge(shot.arcGauge ?? null);
        setActiveChanceRoll(shot.chanceRoll ?? null);
        setActiveOdometer(shot.odometer ?? null);
        setActiveFlipCalendar(shot.flipCalendar ?? null);
        setActiveSlamStamp(shot.slamStamp ?? null);
        setActiveScoreboard(shot.scoreboard ?? null);
        setActiveMapEvent(shot.mapEvent ?? null);
        setActiveCutawayPlate(shot.cutawayPlate ?? null);
        setActiveHeadlineCard(shot.headlineCard ?? null);
        setActiveSplitCompare(shot.splitCompare ?? null);
        let nextShotScores: Record<string, number> | null = shot.scores ?? null;
        if (!nextShotScores && shot.scoreboard?.rows && shot.scoreboard.rows.length > 0) {
          const derived: Record<string, number> = {};
          for (const row of shot.scoreboard.rows) {
            const lk = row.label.trim().toLowerCase();
            const matched = episode.models.find(
              (m) =>
                lk.includes(m.id.toLowerCase()) ||
                lk.includes(m.name.toLowerCase()) ||
                (m.id === 'real' && lk.includes('real')),
            );
            if (matched) derived[matched.id] = row.score;
          }
          if (Object.keys(derived).length > 0) nextShotScores = derived;
        }
        setActiveShotScores(nextShotScores);
        stageRef.current?.setLineupScoreOverrides(nextShotScores);

        // Strict ID-based faction resolution (NEVER by array index; prevents Grok <-> ChatGPT swaps)
        const matchedFactionId = resolveShotFactionId(shot, episode.models);
        setActiveFactionId(matchedFactionId);
        stageRef.current?.setIsolatedFaction(matchedFactionId, shot.mode === 'lineup');
        stageRef.current?.setRegionStates(shot.regionStates ?? null);

        // Derive crisp Beat A RankBadge telemetry (RANK | YEAR | POWER · STAB) if omitted
        const rankedForEra = episode.models
          .map((m) => {
            const e = m.eras[safeEra] ?? m.eras[0];
            const score =
              nextShotScores && typeof nextShotScores[m.id] === 'number'
                ? nextShotScores[m.id]
                : e
                  ? computeFinalAverage(e)
                  : 50;
            return { model: m, era: e, score };
          })
          .sort((a, b) => b.score - a.score);
        const focusFactionEntry =
          (matchedFactionId
            ? rankedForEra.find((r) => r.model.id === matchedFactionId)
            : undefined) ?? rankedForEra[0];
        const factionRank =
          focusFactionEntry
            ? rankedForEra.findIndex((r) => r.model.id === focusFactionEntry.model.id) + 1
            : 1;
        const eraYearMatch = eraLabel.match(/\b(19\d{2}|20\d{2}|21\d{2})\b/);
        const resolvedYear =
          shot.flipCalendar?.year ??
          shot.yearDial?.year ??
          (eraYearMatch ? eraYearMatch[1] : episode.yearStart);

        if (shot.rankBadge) {
          setActiveRankBadge({
            ...shot.rankBadge,
            year: shot.rankBadge.year ?? resolvedYear,
            factionColor: shot.rankBadge.factionColor ?? focusFactionEntry?.model.color,
          });
        } else if ((shot.mode === 'map' || shot.mode === 'lineup') && !shot.deskIntro?.enabled && focusFactionEntry) {
          setActiveRankBadge({
            rank: factionRank,
            power: Math.round(focusFactionEntry.score),
            stability: Math.round(focusFactionEntry.era?.stab ?? 60),
            yearsLeft: '',
            year: resolvedYear,
            factionColor: focusFactionEntry.model.color,
          });
        } else {
          setActiveRankBadge(null);
        }

        const resolvedClashDomain = inferClashDomain(shot);
        setActiveClashDomain(resolvedClashDomain);
        const utilityText = [
          shot.id ?? '',
          shot.headline ?? '',
          shot.caption ?? '',
          shot.subtitle ?? '',
          shot.verdictCard?.title ?? '',
          shot.verdictCard?.action ?? '',
          shot.clash?.zone ?? '',
          shot.clash?.label ?? '',
        ].join(' ');
        const detectedUtilities =
          shot.resources && shot.resources.length > 0
            ? shot.resources.slice(0, 3)
            : detectUtilityIcons(utilityText);
        setActiveUtilityIcons(detectedUtilities);
        if (sfxReady && detectedUtilities.length > 0) {
          playUiSfx('click');
        }
        stageRef.current?.setClashBattle(shot.clash ?? null, resolvedClashDomain);
        const shotDurationSec =
          shot.tStart !== undefined && shot.tEnd !== undefined && shot.tEnd > shot.tStart
            ? shot.tEnd - shot.tStart
            : (shot.durationMs ?? 4500) / 1000;
        if (shot.mode === 'map') {
          stageRef.current?.triggerShotCameraSwoop({
            durationSec: shotDurationSec,
            droneView: shot.clash?.droneView,
          });
        }
        if (shot.regionStates && Object.keys(shot.regionStates).length > 0) {
          stageRef.current?.triggerMicroShake(0.65);
        }
        if (sfxReady) {
          if (shot.yearDial) {
            playUiSfx('riser');
            playUiSfx('dial_wipe');
            playUiSfx('wash');
          } else if (shot.paperCard?.variant === 'report_card') {
            playUiSfx('riser');
          } else if (shot.deskIntro?.enabled) {
            playUiSfx('wash');
          } else if (
            (shot.flipCalendar || shot.headlineCard) &&
            !shot.dataSlide &&
            !shot.splitCompare &&
            !shot.cutawayPlate
          ) {
            playUiSfx('calendar_flip');
          }
          if (shot.clash) {
            playUiSfx('radar_lock');
          }
          if (shot.regionStates && Object.keys(shot.regionStates).length > 0) {
            playUiSfx('sonar_ping');
          }
          if (
            shot.mode === 'offices' ||
            shot.mode === 'lineup' ||
            (shot.speaker && shot.speaker !== 'narrator')
          ) {
            playUiSfx('swap');
          }
          if (
            shot.paperCard ||
            shot.dataSlide ||
            shot.scoreboard ||
            shot.splitCompare ||
            shot.cutawayPlate ||
            shot.forkCue
          ) {
            playUiSfx('push');
          }
          if (shot.odometer || shot.arcGauge || shot.callout || shot.floatingCallout) {
            playUiSfx('click');
          }
          if (
            shot.chatBubble &&
            !shot.yearDial &&
            !shot.dataSlide &&
            !shot.scoreboard &&
            !shot.chanceRoll &&
            !shot.paperCard &&
            !shot.forkCue &&
            !shot.cutscene
          ) {
            playUiSfx('chat_in');
          }
          const mapEventAllowed =
            (shot.mode === 'map' || shot.mode === 'lineup') &&
            !shot.yearDial &&
            !shot.dataSlide &&
            !shot.scoreboard &&
            shot.paperCard?.variant !== 'report_card';
          if (mapEventAllowed && shot.mapEvent && shot.mapEvent.events.length > 0) {
            const hasPing = shot.mapEvent.events.some(
              (ev) => ev.kind === 'pulse_ring' || ev.kind === 'region_highlight',
            );
            const hasArrow = shot.mapEvent.events.some((ev) => ev.kind === 'arrow_arc');
            const hasPin = shot.mapEvent.events.some((ev) => ev.kind === 'pin_pop');
            if (hasPing) playUiSfx('sonar_ping');
            if (hasArrow) playMapArrowLaunch();
            if (hasPin) playUiSfx('click');
          }
        }
        if (shot.hudMode) {
          setHudMode(shot.hudMode);
        }
        if (shot.lightingPreset) {
          setLightingPreset(shot.lightingPreset);
          stageRef.current?.setLightingPreset(shot.lightingPreset);
        }
        if (shot.familyId) {
          setActiveFamilyId(shot.familyId);
        }
        const hasDelayedText =
          shot.textIn !== undefined &&
          shot.tStart !== undefined &&
          shot.textIn > shot.tStart + 0.05;
        setShotTextVisible(!hasDelayedText);
        const rawCaption = shot.subtitle ?? shot.caption ?? null;
        setScriptCaption(!hasDelayedText ? rawCaption : null);

        if (shot.vignette && VIGNETTE_REGISTRY[shot.vignette]) {
          // Future-ready stub: keep active scene cleanly; reasoning_desk optionally toggles memo
          if (shot.vignette === 'reasoning_desk') {
            setShowMemo(true);
          }
        } else if (
          shot.mode === 'offices' ||
          Boolean(shot.cutscene) ||
          Boolean(shot.forkCue) ||
          Boolean(shot.spotlightMetric) ||
          Boolean(shot.dataSlide)
        ) {
          setShowMemo(false);
        }
        if (shot.mode !== 'world') {
          setInspectedTerritory(null);
        }

        if (shot.mode === 'lineup') {
          setFocus('all');
        } else if (matchedFactionId) {
          setFocus(matchedFactionId);
        } else if (isValidModelFocus(shot.focus)) {
          setFocus(shot.focus);
        } else if (shot.mode === 'map' || shot.mode === 'offices' || shot.focus !== undefined) {
          setFocus('all');
        }

        const isRewind = shot.borderEvent === 'rewind';
        if (shot.mode !== 'coldOpen') {
          stageRef.current?.clearColdOpenCamera();
          setColdOpenShotMeta(null);
        }
        if (isRewind) {
          stageRef.current?.triggerHorizonRewind(shot.durationMs);
        } else {
          stageRef.current?.clearHorizonRewind();
        }

        if (shot.mode === 'families' || shot.familyId) {
          clearCornerDiceChoreography();
          setActiveChart(null);
          setOverlay('families');
        } else if (shot.mode === 'dice') {
          const effectiveDurMs =
            speedRef.current === 2
              ? Math.round((shot.durationMs ?? 4000) * 0.55)
              : (shot.durationMs ?? 4000);
          startCornerDiceChoreography(safeEra, true, undefined, effectiveDurMs);
        } else if (shot.mode === 'coldOpen') {
          clearCornerDiceChoreography();
          setActiveChart(null);
          setStageMode('map');
          const stampFocus = isRewind ? 'all' : activeFocus;
          if (isRewind) {
            setFocus('all');
          }
          setColdOpenShotMeta({
            headline:
              shot.headline ||
              (shot.caption && !shot.subtitle ? shot.caption : undefined),
            sub: shot.sub,
            borderEvent: shot.borderEvent,
            eraLabel,
          });
          setOverlay('coldOpen');
          stageRef.current?.triggerColdOpenCamera(rawShot.cam, stampFocus, isRewind);
          if (sfxReady) {
            if (isRewind) {
              soundRef.current?.playEraFlip();
            } else {
              soundRef.current?.playDramaticBoom(0.75);
            }
          }
        } else if (shot.mode === 'rawQuote') {
          clearCornerDiceChoreography();
          setActiveChart(null);
          setOverlay('rawQuote');
        } else if (shot.mode === 'newspaper') {
          clearCornerDiceChoreography();
          setActiveChart(null);
          setOverlay('newspaper');
          if (sfxReady) {
            soundRef.current?.playNewspaperSlam();
          }
        } else if (shot.mode === 'reportCard') {
          clearCornerDiceChoreography();
          setActiveChart(null);
          setStageMode('map');
          setOverlay('reportCard');
          if (sfxReady) {
            soundRef.current?.playDramaticBoom(0.8);
          }
        } else if (shot.mode === 'chart') {
          clearCornerDiceChoreography();
          setOverlay('none');
          setActiveChart(shot.chartType ?? 'budget');
          if (sfxReady) {
            soundRef.current?.playTransitionSwoosh();
          }
        } else {
          clearCornerDiceChoreography();
          setOverlay('none');
          setActiveChart(null);
          if (shot.mode === 'lineup') {
            stageRef.current?.setLineupMetric(shot.lineupMetric ?? 'avg');
          }
          setStageMode(shot.mode);
          if (sfxReady) {
            soundRef.current?.playTransitionSwoosh();
          }
          if (shot.mode === 'world') {
            window.requestAnimationFrame(() => {
              try {
                if (!stageRef.current) return;
                if (shot.hotspotId) {
                  const hs = stageRef.current.focusHotspot(shot.hotspotId);
                  if (sfxReady && hs && (hs.type === 'unrest' || hs.type === 'disaster')) {
                    soundRef.current?.playDramaticBoom(0.65);
                  }
                  const tId = shot.territoryId ?? hs?.territoryId ?? null;
                  setInspectedTerritory(
                    tId ? stageRef.current.getTerritoryInspection(tId) : null,
                  );
                } else {
                  const info = stageRef.current.focusTerritory(shot.territoryId ?? null);
                  setInspectedTerritory(info);
                }
                setActiveHotspots(stageRef.current.getActiveHotspots());
                setActiveConflicts(stageRef.current.getActiveConflicts());
              } catch (innerErr) {
                console.warn('[StoryScript] World focus warning:', innerErr);
              }
            });
          }
        }
        if (shot.mode !== 'coldOpen' && shot.mode !== 'reportCard' && shot.mode !== 'newspaper') {
          if (sfxReady && (hasCrisis || shot.mode === 'dice')) {
            soundRef.current?.playDramaticBoom(0.65);
          }
        }
      } catch (err) {
        console.warn('[StoryScript] Shot transition warning:', err);
      }
    },
    [
      episode.eras,
      episode.models,
      fateVerdicts,
      focus,
      canPlayForwardSfx,
      pushShotLogEntry,
      resolveSfxCue,
      startCornerDiceChoreography,
      clearCornerDiceChoreography,
    ],
  );

  const applyStoryShotRef = useRef(applyStoryShot);
  applyStoryShotRef.current = applyStoryShot;

  // Audio-First Master Clock for Play Story Script (drives shots, subtitles, Spotlight, eraProgress)
  useEffect(() => {
    if (!scriptPlaying) {
      setActiveSpotlightMetric(null);
      setActiveDataSlide(null);
      setActiveCallout(null);
      setActiveDeskIntro(null);
      setActiveHairlineStamp(null);
      setActiveRegionStates(null);
      setActiveClash(null);
      setActiveUtilityIcons([]);
      setActiveFactionId(null);
      setActiveVerdictCard(null);
      setActiveBloodline(null);
      setActiveRankBadge(null);
      setActiveAtmosphere(null);
      setActiveYearDial(null);
      deskIntroSfxStepRef.current = { shotIdx: -1, stepMask: 0 };
      clashBoomStepRef.current = { shotIdx: -1, stepMask: 0 };
      setActivePaperCard(null);
      setActiveChatBubble(null);
      setActiveArcGauge(null);
      setActiveChanceRoll(null);
      setActiveOdometer(null);
      setActiveFlipCalendar(null);
      setActiveSlamStamp(null);
      setActiveScoreboard(null);
      setActiveMapEvent(null);
      setActiveCutawayPlate(null);
      setActiveHeadlineCard(null);
      setActiveSplitCompare(null);
      setColdOpenShotMeta(null);
      stageRef.current?.clearColdOpenCamera();
      stageRef.current?.clearHorizonRewind();
      setIsEraLock(false);
      syncShotProgressDom(1, 10, 4, false);
      stageRef.current?.setEraProgress(1);
      stageRef.current?.setShotProgress(null);
      const audioEl = masterAudioRef.current;
      if (audioEl && !audioEl.paused) {
        audioEl.pause();
      }
      return;
    }

    if (storyShots.length === 0) {
      clearCornerDiceChoreography();
      setScriptPlaying(false);
      setScriptCaption(null);
      return;
    }

    // Build normalized [tStart, tEnd] windows in seconds for every shot
    const windows: Array<{
      tStart: number;
      tEnd: number;
      textIn: number;
      textOut: number;
      shot: StoryShot;
    }> = [];
    let cursorSec = 0;
    for (const s of storyShots) {
      const start = s.tStart !== undefined ? s.tStart : cursorSec;
      const durSec = Math.max(0.4, (s.durationMs ?? 4000) / 1000);
      const end = s.tEnd !== undefined && s.tEnd > start ? s.tEnd : start + durSec;
      const textIn = s.textIn !== undefined ? s.textIn : start;
      const textOut = s.textOut !== undefined ? s.textOut : end;
      windows.push({ tStart: start, tEnd: end, textIn, textOut, shot: s });
      cursorSec = Math.max(cursorSec, end);
    }
    const totalDurationSec = Math.max(0.5, cursorSec);

    const audioEl = masterAudioRef.current;
    const useAudioClock = Boolean(audioEl && audioEl.src && masterAudioUrlRef.current);
    const prevSfxEnabled = sfxEnabled;
    audioPlayFailedRef.current = false;
    lastAudioTickTimeRef.current = -1;
    lastSfxShotIdxRef.current = -1;
    chatReplySfxShotIdxRef.current = -1;
    chanceLandSfxShotIdxRef.current = -1;
    slamStampSfxShotIdxRef.current = -1;
    deskIntroSfxStepRef.current = { shotIdx: -1, stepMask: 0 };
    if (useAudioClock && audioEl) {
      ensureMasterAudioMixerConnected();
      void resumeUiAudioContext();
      // Silence built-in WebAudio/SFX oscillator loops during master MP3/WAV playback
      soundRef.current?.setSfxEnabled(false);
      if (!isStartingRef.current) {
        isStartingRef.current = true;
        audioEl.pause();
        audioEl.currentTime = 0;
        audioEl.playbackRate = speed;
        audioEl.muted = false;
        void audioEl
          .play()
          .catch((err) => {
            audioPlayFailedRef.current = true;
            console.warn('[MasterClock] Audio play warning (falling back to rAF clock):', err);
          })
          .finally(() => {
            isStartingRef.current = false;
          });
      }
    }

    const firstWin = windows[0];
    let lastSubtitle: string | null = null;
    let lastTextVisible = !(firstWin && firstWin.textIn > firstWin.tStart + 0.05);
    let lastEraLock = false;
    let rafId = 0;
    let cancelled = false;
    const virtualStartPerf = performance.now();

    const tick = () => {
      if (cancelled) return;

      const t =
        useAudioClock &&
        audioEl &&
        !audioPlayFailedRef.current &&
        Number.isFinite(audioEl.currentTime)
          ? audioEl.currentTime
          : ((performance.now() - virtualStartPerf) / 1000) * speed;

      if (t >= totalDurationSec || (useAudioClock && audioEl?.ended)) {
        isStartingRef.current = false;
        lastTriggeredShotIdxRef.current = -1;
        lastSfxShotIdxRef.current = -1;
        chatReplySfxShotIdxRef.current = -1;
        chanceLandSfxShotIdxRef.current = -1;
        slamStampSfxShotIdxRef.current = -1;
        deskIntroSfxStepRef.current = { shotIdx: -1, stepMask: 0 };
        clashBoomStepRef.current = { shotIdx: -1, stepMask: 0 };
        clearCornerDiceChoreography();
        setColdOpenShotMeta(null);
        stageRef.current?.clearColdOpenCamera();
        stageRef.current?.clearHorizonRewind();
        setIsEraLock(false);
        syncShotProgressDom(1, 10, 4, false);
        stageRef.current?.setEraProgress(1);
        stageRef.current?.setShotProgress(null);
        setActiveSpotlightMetric(null);
        setActiveCutscene(null);
        setActiveForkCue(null);
        setActiveDataSlide(null);
        setActiveCallout(null);
        setActiveDeskIntro(null);
        setActiveHairlineStamp(null);
        setActiveRegionStates(null);
        setActiveClash(null);
        setActiveUtilityIcons([]);
        setActiveFactionId(null);
        setActiveVerdictCard(null);
        setActiveBloodline(null);
        setActiveRankBadge(null);
        setActiveAtmosphere(null);
        setActiveYearDial(null);
        setActivePaperCard(null);
        setActiveChatBubble(null);
        setActiveArcGauge(null);
        setActiveChanceRoll(null);
        setActiveOdometer(null);
        setActiveFlipCalendar(null);
        setActiveSlamStamp(null);
        setActiveScoreboard(null);
        setActiveMapEvent(null);
        setActiveCutawayPlate(null);
        setActiveHeadlineCard(null);
        setActiveSplitCompare(null);
        setActiveShotScores(null);
        stageRef.current?.setLineupScoreOverrides(null);
        stageRef.current?.setMapEventFocus(false);
        setShotTextVisible(true);
        setScriptPlaying(false);
        setScriptCaption(null);
        return;
      }

      // Find active shot strictly from master clock time t
      let activeIdx = 0;
      for (let i = 0; i < windows.length; i++) {
        if (t >= windows[i].tStart) activeIdx = i;
        else break;
      }

      const isForwardStep = t >= lastAudioTickTimeRef.current - 0.02;
      lastAudioTickTimeRef.current = t;
      const isActiveForwardPlayback =
        !useAudioClock ||
        audioPlayFailedRef.current ||
        (Boolean(audioEl) &&
          !audioEl!.paused &&
          !audioEl!.seeking &&
          !isAudioSeekingRef.current &&
          isForwardStep);

      const activeWin = windows[activeIdx];
      // Guard strictly once per shotIndex via ref so StrictMode/re-renders never double-load a chart
      if (activeIdx !== lastTriggeredShotIdxRef.current) {
        lastTriggeredShotIdxRef.current = activeIdx;
        lastTextVisible = !(activeWin.textIn > activeWin.tStart + 0.05);
        lastEraLock = false;
        lastSubtitle = null;
        setScriptCaption(null);
        setIsEraLock(false);
        setScriptIndex(activeIdx);
        const allowShotSfx =
          isActiveForwardPlayback && activeIdx > lastSfxShotIdxRef.current;
        if (allowShotSfx) {
          lastSfxShotIdxRef.current = activeIdx;
        }
        applyStoryShotRef.current(activeWin.shot, activeIdx, allowShotSfx);
      }

      // Strictly respect [textIn, textOut] for active overlay text cards & subtitle pill
      const isTextActive = t >= activeWin.textIn && t <= activeWin.textOut;
      if (isTextActive !== lastTextVisible) {
        lastTextVisible = isTextActive;
        setShotTextVisible(isTextActive);
      }

      const rawSub = activeWin.shot.subtitle ?? activeWin.shot.caption ?? null;
      const nextSub = rawSub && isTextActive ? rawSub : null;
      if (nextSub !== lastSubtitle) {
        lastSubtitle = nextSub;
        setScriptCaption(nextSub);
      }

      // Compute smooth 0..1 progress & elapsed seconds across active shot/era window
      const span = Math.max(0.5, activeWin.tEnd - activeWin.tStart);
      const elapsedSec = Math.max(0, t - activeWin.tStart);
      const prog = Math.max(0, Math.min(1, elapsedSec / span));

      // Forward-playback tactile overlay SFX transitions (never fires while paused or seeking)
      if (
        isActiveForwardPlayback &&
        !suppressSfxDuringSeekRef.current &&
        sfxEnabledRef.current &&
        !isMutedRef.current
      ) {
        const plan = overlayPlanRef.current;
        if (
          plan?.showSlamStamp &&
          activeWin.shot.slamStamp &&
          elapsedSec >= 0.06 &&
          slamStampSfxShotIdxRef.current !== activeIdx
        ) {
          slamStampSfxShotIdxRef.current = activeIdx;
          playUiSfx('stamp');
          stageRef.current?.triggerMicroShake(0.85);
        }
        if (plan?.showChatBubble && activeWin.shot.chatBubble) {
          const replyThreshold =
            activeWin.shot.chatBubble.replyDelayMs !== undefined
              ? Math.max(0.85, Math.min(2.6, activeWin.shot.chatBubble.replyDelayMs / 1000))
              : 1.8;
          if (elapsedSec >= 0.5 && elapsedSec < replyThreshold) {
            playUiSfx('typing_tick');
          } else if (
            elapsedSec >= replyThreshold &&
            chatReplySfxShotIdxRef.current !== activeIdx
          ) {
            chatReplySfxShotIdxRef.current = activeIdx;
            playUiSfx('chat_send');
          }
        }
        if (plan?.showChanceRoll && (activeWin.shot.verdictCard || activeWin.shot.chanceRoll)) {
          if (elapsedSec >= 0.22 && chanceLandSfxShotIdxRef.current !== activeIdx) {
            chanceLandSfxShotIdxRef.current = activeIdx;
            playUiSfx('stamp');
            stageRef.current?.triggerMicroShake(0.9);
          }
        }
        if (plan?.showOdometer && activeWin.shot.odometer && prog >= 0.06 && prog <= 0.78) {
          playUiSfx('odometer_tick');
        }
        if (plan?.showClash && activeWin.shot.clash) {
          if (clashBoomStepRef.current.shotIdx !== activeIdx) {
            clashBoomStepRef.current = { shotIdx: activeIdx, stepMask: 0 };
          }
          const cb = clashBoomStepRef.current;
          if (prog >= 0.12 && (cb.stepMask & 1) === 0) {
            cb.stepMask |= 1;
            playUiSfx('distant_boom');
            stageRef.current?.triggerMicroShake(1.0);
          }
          if (prog >= 0.34 && (cb.stepMask & 2) === 0) {
            cb.stepMask |= 2;
            playUiSfx('distant_boom');
            stageRef.current?.triggerMicroShake(1.0);
          }
          if (prog >= 0.58 && (cb.stepMask & 4) === 0) {
            cb.stepMask |= 4;
            playUiSfx('distant_boom');
            stageRef.current?.triggerMicroShake(1.0);
          }
          if (prog >= 0.78 && (cb.stepMask & 8) === 0) {
            cb.stepMask |= 8;
            playUiSfx('distant_boom');
            stageRef.current?.triggerMicroShake(1.0);
          }
        }
        if (plan?.showDeskIntro && activeWin.shot.deskIntro?.enabled) {
          if (deskIntroSfxStepRef.current.shotIdx !== activeIdx) {
            deskIntroSfxStepRef.current = { shotIdx: activeIdx, stepMask: 0 };
          }
          const ds = deskIntroSfxStepRef.current;
          if (prog >= 0.02 && (ds.stepMask & 1) === 0) {
            ds.stepMask |= 1;
            playUiSfx('paper_rustle');
          }
          if (prog >= 0.08 && (ds.stepMask & 2) === 0) {
            ds.stepMask |= 2;
            playUiSfx('paper_rustle');
          }
          if (prog >= 0.14 && (ds.stepMask & 4) === 0) {
            ds.stepMask |= 4;
            playUiSfx('paper_rustle');
          }
          if (prog >= 0.255 && (ds.stepMask & 8) === 0) {
            ds.stepMask |= 8;
            playUiSfx('mouse_click');
          }
          if (prog >= 0.425 && (ds.stepMask & 16) === 0) {
            ds.stepMask |= 16;
            playUiSfx('mouse_click');
          }
          if (prog >= 0.595 && (ds.stepMask & 32) === 0) {
            ds.stepMask |= 32;
            playUiSfx('mouse_click');
          }
          if (prog >= 0.81 && (ds.stepMask & 64) === 0) {
            ds.stepMask |= 64;
            playUiSfx('stamp');
          }
          if (prog >= 0.3 && (ds.stepMask & 128) === 0) {
            ds.stepMask |= 128;
            playUiSfx('highlight_sweep');
          }
          if (prog >= 0.47 && (ds.stepMask & 256) === 0) {
            ds.stepMask |= 256;
            playUiSfx('highlight_sweep');
          }
          if (prog >= 0.64 && (ds.stepMask & 512) === 0) {
            ds.stepMask |= 512;
            playUiSfx('highlight_sweep');
          }
          if (
            (prog >= 0.265 && prog <= 0.31) ||
            (prog >= 0.435 && prog <= 0.48) ||
            (prog >= 0.605 && prog <= 0.65)
          ) {
            playUiSfx('key_click');
          } else if (
            (prog >= 0.32 && prog <= 0.38) ||
            (prog >= 0.49 && prog <= 0.55) ||
            (prog >= 0.66 && prog <= 0.71)
          ) {
            playUiSfx('typing_tick');
          }
        }
      }

      const nextEraLock = prog >= 0.9;
      if (nextEraLock !== lastEraLock) {
        lastEraLock = nextEraLock;
        setIsEraLock(nextEraLock);
      }
      syncShotProgressDom(prog, elapsedSec, span, true);
      stageRef.current?.setEraProgress(prog);
      stageRef.current?.setShotClock(prog, elapsedSec, span);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      isStartingRef.current = false;
      window.cancelAnimationFrame(rafId);
      stageRef.current?.setShotProgress(null);
      setIsEraLock(false);
      setShotTextVisible(true);
      if (useAudioClock) {
        soundRef.current?.setSfxEnabled(prevSfxEnabled);
      }
      if (audioEl && !audioEl.paused) {
        audioEl.pause();
      }
    };
  }, [scriptPlaying, storyShots, speed, isMuted, sfxEnabled, clearCornerDiceChoreography, syncShotProgressDom]);

  // Auto-export <10 KB timestamped event_log.json when standalone Play Story Script finishes/stops
  useEffect(() => {
    if (scriptPlaying) {
      prevScriptPlayingRef.current = true;
      return;
    }
    if (prevScriptPlayingRef.current) {
      prevScriptPlayingRef.current = false;
      if (!recorderRef.current && shotSessionRef.current?.source === 'script') {
        finalizeShotSession(true);
      }
    }
  }, [scriptPlaying, finalizeShotSession]);

  const handleToggleStoryScript = useCallback(() => {
    soundRef.current?.unlock();
    ensureMasterAudioMixerConnected();
    void resumeUiAudioContext();
    soundRef.current?.stopVoiceover();
    isStartingRef.current = false;
    lastTriggeredShotIdxRef.current = -1;
    lastSfxShotIdxRef.current = -1;
    chatReplySfxShotIdxRef.current = -1;
    chanceLandSfxShotIdxRef.current = -1;
    slamStampSfxShotIdxRef.current = -1;
    deskIntroSfxStepRef.current = { shotIdx: -1, stepMask: 0 };
    lastAudioTickTimeRef.current = -1;
    audioPlayFailedRef.current = false;
    if (masterAudioRef.current) {
      masterAudioRef.current.pause();
      masterAudioRef.current.currentTime = 0;
      masterAudioRef.current.muted = false;
    }
    if (scriptPlaying) {
      clearCornerDiceChoreography();
      setScriptPlaying(false);
      setScriptCaption(null);
      return;
    }
    if (storyShots.length === 0) return;
    setMovieMode(false);
    setMoviePaused(false);
    setIsPlaying(false);
    beginShotSession('script');
    setScriptIndex(0);
    setScriptPlaying(true);
  }, [
    scriptPlaying,
    storyShots.length,
    clearCornerDiceChoreography,
    beginShotSession,
    ensureMasterAudioMixerConnected,
  ]);

  // Auto-Play Movie Mode Choreography (5 steps per era -> next era -> Report Card finale)
  const enterMovieStep = useCallback(
    (stepIdx: number, targetEraIdx: number) => {
      const eraLabel = episode.eras[targetEraIdx] ?? '';
      const hasCrisis = episode.models.some((m) => m.eras[targetEraIdx]?.status === 'Crisis');
      if (stepIdx === 0) {
        clearCornerDiceChoreography();
        setOverlay('none');
        setStageMode('map');
        setFocus('all');
        soundRef.current?.playTransitionSwoosh();
      } else if (stepIdx === 1) {
        startCornerDiceChoreography(targetEraIdx, false);
        soundRef.current?.playDramaticBoom(0.65);
      } else if (stepIdx === 2) {
        clearCornerDiceChoreography();
        setOverlay('newspaper');
        soundRef.current?.playNewspaperSlam();
      } else if (stepIdx === 3) {
        clearCornerDiceChoreography();
        setOverlay('none');
        const featured = getFeaturedModelForEra(targetEraIdx, fateVerdicts[targetEraIdx]);
        setFocus(featured);
        setStageMode('street');
        soundRef.current?.playTransitionSwoosh();
      } else if (stepIdx === 4) {
        clearCornerDiceChoreography();
        setOverlay('none');
        setFocus('all');
        setStageMode('offices');
        soundRef.current?.playTransitionSwoosh();
      }

      if (recorderRef.current && shotSessionRef.current?.source === 'record_era') {
        const modeName =
          stepIdx === 1
            ? 'dice'
            : stepIdx === 2
              ? 'newspaper'
              : stepIdx === 3
                ? 'street'
                : stepIdx === 4
                  ? 'offices'
                  : 'map';
        const stepFocus =
          stepIdx === 3
            ? getFeaturedModelForEra(targetEraIdx, fateVerdicts[targetEraIdx])
            : 'all';
        pushShotLogEntry({
          shotIndex: stepIdx,
          era: eraLabel,
          mode: modeName,
          focus: stepFocus,
          cam: stepFocus,
          headline:
            stepIdx === 2
              ? generateNewspaperEdition(
                  episode.models,
                  targetEraIdx,
                  eraLabel,
                  fateVerdicts[targetEraIdx],
                ).headline
              : `Movie Beat ${stepIdx + 1}/5 · ${eraLabel}`,
          sfxCue: resolveSfxCue(modeName, hasCrisis),
        });
      }

      setMovieStep(stepIdx);
    },
    [
      episode.eras,
      episode.models,
      fateVerdicts,
      getFeaturedModelForEra,
      clearCornerDiceChoreography,
      startCornerDiceChoreography,
      pushShotLogEntry,
      resolveSfxCue,
    ],
  );

  useEffect(() => {
    if (!movieMode || moviePaused) return;

    const rawMs = MOVIE_STEP_DURATIONS_MS[movieStep] ?? 4000;
    const waitMs = speed === 2 ? Math.round(rawMs * 0.55) : rawMs;

    const timer = window.setTimeout(() => {
      if (movieStep < 4) {
        enterMovieStep(movieStep + 1, eraIndex);
      } else if (eraIndex < episode.eras.length - 1) {
        const nextEra = eraIndex + 1;
        setEraIndex(nextEra);
        enterMovieStep(0, nextEra);
      } else {
        // Finale: Report Card
        setMovieMode(false);
        setMoviePaused(false);
        setStageMode('map');
        setFocus('all');
        setOverlay('reportCard');
        soundRef.current?.playDramaticBoom(1.0);
      }
    }, waitMs);

    return () => clearTimeout(timer);
  }, [movieMode, moviePaused, movieStep, eraIndex, episode.eras.length, speed, enterMovieStep]);

  const handleToggleMovieMode = useCallback(() => {
    soundRef.current?.unlock();
    setScriptPlaying(false);
    setScriptCaption(null);
    if (movieMode) {
      clearCornerDiceChoreography();
      setMovieMode(false);
      setMoviePaused(false);
      return;
    }
    setIsPlaying(false);
    setMoviePaused(false);
    setMovieMode(true);
    enterMovieStep(0, eraIndex);
  }, [movieMode, eraIndex, enterMovieStep, clearCornerDiceChoreography]);

  const handleToggleOverlay = useCallback(
    (next: OverlayType) => {
      soundRef.current?.unlock();
      if (next !== 'none') {
        clearCornerDiceChoreography();
      }
      if (next !== 'none' && movieMode) {
        setMovieMode(false);
        setMoviePaused(false);
      }
      if (next !== 'none' && scriptPlaying) {
        setScriptPlaying(false);
        setScriptCaption(null);
      }
      if (next === 'fateRoll') {
        if (!fateVerdicts[eraIndex]) {
          rollFateForEra(eraIndex, false);
        } else {
          setRollTriggerKey((k) => k + 1);
        }
      } else if (next === 'newspaper') {
        soundRef.current?.playNewspaperSlam();
      } else if (next === 'coldOpen' || next === 'reportCard') {
        soundRef.current?.playDramaticBoom(1.0);
      }
      setOverlay(next);
    },
    [movieMode, scriptPlaying, fateVerdicts, eraIndex, rollFateForEra, clearCornerDiceChoreography],
  );

  const handlePrevEra = useCallback(() => {
    soundRef.current?.unlock();
    clearCornerDiceChoreography();
    setMovieMode(false);
    setScriptPlaying(false);
    setScriptCaption(null);
    setIsPlaying(false);
    if (eraIndex === 0 && !isTurnZero) {
      setIsTurnZero(true);
      soundRef.current?.playEraFlip();
      return;
    }
    setEraIndex((i) => Math.max(0, i - 1));
  }, [clearCornerDiceChoreography, eraIndex, isTurnZero]);

  const handleNextEra = useCallback(() => {
    soundRef.current?.unlock();
    clearCornerDiceChoreography();
    setMovieMode(false);
    setScriptPlaying(false);
    setScriptCaption(null);
    setIsPlaying(false);
    if (isTurnZero) {
      setIsTurnZero(false);
      setEraIndex(0);
      soundRef.current?.playEraFlip();
      return;
    }
    setEraIndex((i) => Math.min(episode.eras.length - 1, i + 1));
  }, [episode.eras.length, clearCornerDiceChoreography, isTurnZero]);

  const handleTogglePlay = useCallback(() => {
    soundRef.current?.unlock();
    ensureMasterAudioMixerConnected();
    void resumeUiAudioContext();
    if (scriptPlaying) {
      clearCornerDiceChoreography();
      setScriptPlaying(false);
      setScriptCaption(null);
      return;
    }
    if (movieMode) {
      setMoviePaused((p) => !p);
      return;
    }
    if (isTurnZero) {
      setIsTurnZero(false);
    }
    setIsPlaying((playing) => {
      if (!playing && eraIndex >= episode.eras.length - 1) {
        setEraIndex(0);
      }
      return !playing;
    });
  }, [
    scriptPlaying,
    movieMode,
    eraIndex,
    episode.eras.length,
    clearCornerDiceChoreography,
    isTurnZero,
    ensureMasterAudioMixerConnected,
  ]);

  useEffect(() => {
    if ((movieMode || scriptPlaying) && isTurnZero) {
      setIsTurnZero(false);
    }
  }, [movieMode, scriptPlaying, isTurnZero]);

  const handleRewindAndPlay = useCallback(() => {
    soundRef.current?.unlock();
    soundRef.current?.playEraFlip();
    clearCornerDiceChoreography();
    setMovieMode(false);
    setScriptPlaying(false);
    setScriptCaption(null);
    setOverlay('none');
    setStageMode('map');
    setFocus('all');
    setEraIndex(0);
    setIsPlaying(true);
  }, [clearCornerDiceChoreography]);

  const handleLoadEpisode = useCallback(
    (nextEpisode: EpisodeData) => {
      ensureMasterAudioMixerConnected();
      void resumeUiAudioContext();
      clearCornerDiceChoreography();
      chatReplySfxShotIdxRef.current = -1;
      chanceLandSfxShotIdxRef.current = -1;
      slamStampSfxShotIdxRef.current = -1;
      deskIntroSfxStepRef.current = { shotIdx: -1, stepMask: 0 };
      clashBoomStepRef.current = { shotIdx: -1, stepMask: 0 };
      setActiveDeskIntro(null);
      setActiveHairlineStamp(null);
      setActiveRegionStates(null);
      setActiveClash(null);
      setActiveUtilityIcons([]);
      setActiveFactionId(null);
      setActiveVerdictCard(null);
      setActiveBloodline(null);
      setActiveRankBadge(null);
      setActiveAtmosphere(null);
      setMovieMode(false);
      setMoviePaused(false);
      setScriptPlaying(false);
      setScriptCaption(null);
      setScriptIndex(0);
      setIsPlaying(false);
      setFateVerdicts({});
      setInspectedTerritory(null);
      setActiveChart(null);
      prevEraRef.current = 0;
      setEraIndex(0);
      setStageMode('map');
      setFocus('all');
      stageRef.current?.setIsolatedFaction(null, false);
      stageRef.current?.setRegionStates(null);
      stageRef.current?.setClashBattle(null, 'land');
      setWorldPresetId(nextEpisode.worldConfig?.id ?? 'episode_custom');
      const resolvedRegion = resolveRegionConfig(nextEpisode.regionId);
      setActiveRegionId(resolvedRegion.id);
      const maxEra = Math.max(0, nextEpisode.eras.length - 1);
      const rawShots = nextEpisode.storyScript ?? BENGAL_STORY_SCRIPT;
      setStoryShots(rawShots.map((s) => normalizeStoryShot(s, maxEra)));
      setEpisode(nextEpisode);
    },
    [clearCornerDiceChoreography, setActiveRegionId, ensureMasterAudioMixerConnected],
  );

  const handleLoadStoryScript = useCallback(
    (shots: StoryShot[]) => {
      ensureMasterAudioMixerConnected();
      void resumeUiAudioContext();
      clearCornerDiceChoreography();
      isStartingRef.current = false;
      lastTriggeredShotIdxRef.current = -1;
      lastSfxShotIdxRef.current = -1;
      chatReplySfxShotIdxRef.current = -1;
      chanceLandSfxShotIdxRef.current = -1;
      slamStampSfxShotIdxRef.current = -1;
      deskIntroSfxStepRef.current = { shotIdx: -1, stepMask: 0 };
      clashBoomStepRef.current = { shotIdx: -1, stepMask: 0 };
      setActiveDeskIntro(null);
      setActiveHairlineStamp(null);
      setActiveRegionStates(null);
      setActiveClash(null);
      setActiveUtilityIcons([]);
      setActiveFactionId(null);
      setActiveVerdictCard(null);
      setActiveBloodline(null);
      setActiveRankBadge(null);
      setActiveAtmosphere(null);
      stageRef.current?.setIsolatedFaction(null, false);
      stageRef.current?.setRegionStates(null);
      stageRef.current?.setClashBattle(null, 'land');
      soundRef.current?.stopVoiceover();
      if (masterAudioRef.current) {
        masterAudioRef.current.pause();
        masterAudioRef.current.currentTime = 0;
        masterAudioRef.current.muted = false;
      }
      setMovieMode(false);
      setMoviePaused(false);
      setIsPlaying(false);
      setScriptPlaying(false);
      setScriptCaption(null);
      setOverlay('none');
      setActiveChart(null);
      setActiveSpotlightMetric(null);
      setActiveForkCue(null);
      setActiveCutscene(null);
      setActiveDataSlide(null);
      setActiveCallout(null);
      setActiveDeskIntro(null);
      setActiveYearDial(null);
      setActivePaperCard(null);
      setActiveChatBubble(null);
      setActiveArcGauge(null);
      setActiveChanceRoll(null);
      setActiveOdometer(null);
      setActiveFlipCalendar(null);
      setActiveSlamStamp(null);
      setActiveScoreboard(null);
      setActiveMapEvent(null);
      setActiveCutawayPlate(null);
      setActiveHeadlineCard(null);
      setActiveSplitCompare(null);
      setActiveShotScores(null);
      stageRef.current?.setLineupScoreOverrides(null);
      stageRef.current?.setMapEventFocus(false);
      const maxEra = Math.max(
        0,
        episode.eras.length - 1,
        ...shots.map((s) => (typeof s.eraIndex === 'number' && Number.isFinite(s.eraIndex) ? s.eraIndex : 0)),
      );
      setStoryShots(shots.map((s) => normalizeStoryShot(s, maxEra)));
      setScriptIndex(0);
      setEraIndex(0);
      setIsEraLock(false);
      syncShotProgressDom(0);
      stageRef.current?.setEraProgress(0);
    },
    [
      clearCornerDiceChoreography,
      episode.eras.length,
      syncShotProgressDom,
      ensureMasterAudioMixerConnected,
    ],
  );

  const handleSelectStageMode = useCallback(
    (mode: StageMode) => {
      clearCornerDiceChoreography();
      setMovieMode(false);
      setScriptPlaying(false);
      setScriptCaption(null);
      setStageMode(mode);
    },
    [clearCornerDiceChoreography],
  );

  const handleSelectFocus = useCallback((nextFocus: CameraFocus) => {
    setFocus(nextFocus);
    if (nextFocus === 'split') {
      setStageMode('map');
    }
  }, []);

  const handleToggleChart = useCallback(() => {
    setActiveChart((prev) => {
      if (prev === null) return 'budget';
      if (prev === 'budget') return 'compare';
      if (prev === 'compare') return 'race';
      return null;
    });
  }, []);

  const handleSelectWorldPreset = useCallback(
    (presetId: string) => {
      const preset = availableWorldPresets.find(
        (p, idx) => (p.id ?? `preset_${idx}`) === presetId,
      );
      if (!preset) return;
      setWorldPresetId(presetId);
      setInspectedTerritory(null);
      stageRef.current?.loadWorldConfig(preset);
      stageRef.current?.setWorldStyleMode(worldStyleModeRef.current);
      setActiveHotspots(stageRef.current?.getActiveHotspots() ?? []);
      setActiveConflicts(stageRef.current?.getActiveConflicts() ?? []);
    },
    [availableWorldPresets],
  );

  const handleSelectRegionId = useCallback(
    (nextRegionId: string) => {
      const resolved = resolveRegionConfig(nextRegionId);
      setActiveRegionId(resolved.id);
      clearCornerDiceChoreography();
      setMovieMode(false);
      setMoviePaused(false);
      setIsPlaying(false);
      setScriptPlaying(false);
      setScriptCaption(null);
      setOverlay('none');
      setActiveChart(null);
      setActiveCutscene(null);
      setActiveForkCue(null);
      setActiveSpotlightMetric(null);
      setActiveDataSlide(null);
      setActiveCallout(null);
      setActiveDeskIntro(null);
      setActiveYearDial(null);
      setActivePaperCard(null);
      setActiveChatBubble(null);
      setActiveArcGauge(null);
      setActiveChanceRoll(null);
      setActiveOdometer(null);
      setActiveFlipCalendar(null);
      setActiveSlamStamp(null);
      setActiveScoreboard(null);
      setActiveMapEvent(null);
      setActiveCutawayPlate(null);
      setActiveHeadlineCard(null);
      setActiveSplitCompare(null);
      setColdOpenShotMeta(null);
      setShowMemo(false);
      setInspectedTerritory(null);

      const nextEp = getDefaultEpisodeForRegion(resolved.id);
      setEpisode(nextEp);
      setStoryShots(nextEp.storyScript ?? []);
      setEraIndex(0);
      setIsTurnZero(true);
      prevEraRef.current = 0;
      setStageMode('map');
      setFocus('all');
      setWorldPresetId(
        nextEp.worldConfig?.id ?? resolved.defaultWorldPresetId ?? 'bengal',
      );
    },
    [setActiveRegionId, clearCornerDiceChoreography],
  );

  const clearSavedRecording = useCallback(() => {
    setSavedRecording((prev) => {
      if (prev?.blobUrl) {
        try {
          URL.revokeObjectURL(prev.blobUrl);
        } catch {
          // Ignore revoke failure
        }
      }
      return null;
    });
  }, []);

  const stopVideoRecording = useCallback(() => {
    if (recordDelayTimerRef.current !== null) {
      window.clearTimeout(recordDelayTimerRef.current);
      recordDelayTimerRef.current = null;
    }
    if (endStopTimerRef.current !== null) {
      window.clearTimeout(endStopTimerRef.current);
      endStopTimerRef.current = null;
    }
    setCleanRecordMode(false);
    stageRef.current?.setRecordingCaptureMode(false);
    const rec = recorderRef.current;
    if (!rec) return;
    recorderRef.current = null;
    soundRef.current?.stopVoiceover();
    setRecordingTarget(null);
    const finalizedShots = finalizeShotSession(false);
    void rec.stopAndDownload(finalizedShots).then((res) => {
      if (res?.saved && res.blobUrl) {
        setSavedRecording((prev) => {
          if (prev?.blobUrl && prev.blobUrl !== res.blobUrl) {
            try {
              URL.revokeObjectURL(prev.blobUrl);
            } catch {
              // Ignore revoke failure
            }
          }
          return {
            filename: res.filename || 'recording.webm',
            bytes: res.bytes,
            blobUrl: res.blobUrl!,
          };
        });
      }
    });
  }, [finalizeShotSession]);

  const scheduleNaturalStop = useCallback(() => {
    // Do NOT clear chunks or reset recording state early — wait 500ms and stop cleanly once
    if (!recorderRef.current || endStopTimerRef.current !== null) return;
    endStopTimerRef.current = window.setTimeout(() => {
      endStopTimerRef.current = null;
      stopVideoRecording();
    }, 500);
  }, [stopVideoRecording]);

  const handleStopRecordVideo = useCallback(() => {
    clearCornerDiceChoreography();
    setMovieMode(false);
    setMoviePaused(false);
    setScriptPlaying(false);
    setScriptCaption(null);
    stopVideoRecording();
  }, [clearCornerDiceChoreography, stopVideoRecording]);

  const handleSelectVoiceoverFile = useCallback(
    async (file: File | null) => {
      if (masterAudioUrlRef.current) {
        URL.revokeObjectURL(masterAudioUrlRef.current);
        masterAudioUrlRef.current = null;
      }
      isStartingRef.current = false;
      soundRef.current?.clearVoiceover();
      if (!file) {
        if (masterAudioRef.current) {
          masterAudioRef.current.pause();
          masterAudioRef.current.removeAttribute('src');
          masterAudioRef.current.load();
        }
        setVoiceoverFileName(null);
        return;
      }
      try {
        soundRef.current?.unlock();
        ensureMasterAudioMixerConnected();
        await resumeUiAudioContext();
        const objUrl = URL.createObjectURL(file);
        masterAudioUrlRef.current = objUrl;
        if (masterAudioRef.current) {
          masterAudioRef.current.pause();
          masterAudioRef.current.src = objUrl;
          masterAudioRef.current.currentTime = 0;
          masterAudioRef.current.load();
        }
        setVoiceoverFileName(file.name);
      } catch {
        setVoiceoverFileName(null);
      }
    },
    [ensureMasterAudioMixerConnected],
  );

  const handleStartRecordVideo = useCallback(
    async (target: RecordModeTarget) => {
      setRecordError(null);
      soundRef.current?.unlock();
      ensureMasterAudioMixerConnected();
      await resumeUiAudioContext();
      if (target === 'script' && storyShots.length === 0) {
        setRecordError('Error: No Story Script shots are loaded to record.');
        return;
      }

      if (recorderRef.current) {
        stopVideoRecording();
      }

      // Cleanly pause & reset single <audio> element before requesting capture
      isStartingRef.current = false;
      lastTriggeredShotIdxRef.current = -1;
      lastSfxShotIdxRef.current = -1;
      chatReplySfxShotIdxRef.current = -1;
      chanceLandSfxShotIdxRef.current = -1;
      slamStampSfxShotIdxRef.current = -1;
      deskIntroSfxStepRef.current = { shotIdx: -1, stepMask: 0 };
      soundRef.current?.stopVoiceover();
      if (masterAudioRef.current) {
        masterAudioRef.current.pause();
        masterAudioRef.current.currentTime = 0;
        masterAudioRef.current.muted = false;
      }

      try {
        // FIRST await getDisplayMedia (inside user gesture); attach shared MediaStreamDestination mixed audio track
        const mixedAudioStream = getMixedRecordingAudioStream();
        const recorder = await CanvasVideoRecorder.start(
          mixedAudioStream,
          {
            episodeTitle: episode.episodeTitle,
            recordTarget: target,
            voiceoverFile: voiceoverFileName,
          },
          () => {
            // Browser native "Stop sharing" bar clicked -> cleanly stop & restore full UI
            handleStopRecordVideo();
          },
        );
        if (recorder.getState() !== 'recording') {
          await recorder.stopAndDownload([]);
          throw new Error(`MediaRecorder did not enter recording state (got "${recorder.getState()}").`);
        }

        // Only clear/replace previous saved blob once a NEW recording is actively running
        clearSavedRecording();
        setTabHiddenDuringRec(false);
        setRecHasLiveAudio(recorder.hasLiveAudio());
        recorderRef.current = recorder;
        recordPlaybackSeenRef.current = false;
        stageRef.current?.setRecordingCaptureMode(true);
        setCleanRecordMode(true);
        setRecordingTarget(target);

        beginShotSession(
          target === 'script' ? 'record_script' : 'record_era',
          recorder.getStartPerfMs(),
        );

        if (target === 'script') {
          setMovieMode(false);
          setMoviePaused(false);
          setIsPlaying(false);
          setOverlay('none');
          setActiveChart(null);
          if (recordDelayTimerRef.current !== null) {
            window.clearTimeout(recordDelayTimerRef.current);
          }
          // Wait ~300ms so the first captured frame is clean before Shot 1 fires from 0:00
          recordDelayTimerRef.current = window.setTimeout(() => {
            recordDelayTimerRef.current = null;
            if (!recorderRef.current || recorderRef.current.getState() !== 'recording') return;
            setScriptIndex(0);
            setScriptPlaying(true);
          }, 300);
        } else {
          recordEraStartIdxRef.current = eraIndex;
          setScriptPlaying(false);
          setScriptCaption(null);
          setIsPlaying(false);
          setMoviePaused(false);
          setMovieMode(true);
          enterMovieStep(0, eraIndex);
        }
      } catch (err) {
        const errName =
          err instanceof Error && err.name ? err.name : 'RecordingError';
        const errMessage =
          err instanceof Error && err.message
            ? err.message
            : String(err ?? 'Tab capture failed or was cancelled.');
        console.warn(`[RecordVideo] ${errName}: ${errMessage}`, err);
        setRecordError(`${errName}: ${errMessage}`);
        recorderRef.current = null;
        stageRef.current?.setRecordingCaptureMode(false);
        setRecHasLiveAudio(false);
        setCleanRecordMode(false);
        setRecordingTarget(null);
        shotSessionRef.current = null;
      }
    },
    [
      episode.episodeTitle,
      voiceoverFileName,
      eraIndex,
      storyShots.length,
      stopVideoRecording,
      handleStopRecordVideo,
      clearSavedRecording,
      beginShotSession,
      enterMovieStep,
      ensureMasterAudioMixerConnected,
    ],
  );

  // Elapsed timer (direct DOM textContent ref), live audio track check & tab-visibility check while recording
  useEffect(() => {
    if (!recordingTarget) {
      setTabHiddenDuringRec(false);
      setRecHasLiveAudio(false);
      return;
    }
    let cursorSec = 0;
    for (const s of storyShots) {
      const start = s.tStart !== undefined ? s.tStart : cursorSec;
      const durSec = Math.max(0.4, (s.durationMs ?? 4000) / 1000);
      const end = s.tEnd !== undefined && s.tEnd > start ? s.tEnd : start + durSec;
      cursorSec = Math.max(cursorSec, end);
    }
    const totalSec = Math.max(0, Math.round(cursorSec));
    const fmt = (sec: number) =>
      `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, '0')}`;

    const onVisChange = () => {
      if (document.hidden) {
        setTabHiddenDuringRec(true);
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    const prevTitle = document.title;
    const t = window.setInterval(() => {
      const rec = recorderRef.current;
      if (!rec) return;
      const elapsedStr = `REC ${fmt(rec.getElapsedSec())} / ${fmt(totalSec)}`;
      if (recTimerTextRef.current) {
        recTimerTextRef.current.textContent = elapsedStr;
      }
      const live = rec.hasLiveAudio();
      document.title = `● ${elapsedStr}${live ? ' · AUDIO LIVE' : ' · NO AUDIO'} — ${prevTitle}`;
      setRecHasLiveAudio((prev) => (prev === live ? prev : live));
    }, 250);
    return () => {
      document.removeEventListener('visibilitychange', onVisChange);
      clearInterval(t);
      document.title = prevTitle;
    };
  }, [recordingTarget, storyShots]);

  // Auto-stop recording when Era or Story Script reaches its natural end (ref-backed 0.5s tail)
  useEffect(() => {
    if (!recordingTarget) return;
    if (recordingTarget === 'script') {
      if (scriptPlaying) {
        recordPlaybackSeenRef.current = true;
      } else if (recordPlaybackSeenRef.current) {
        scheduleNaturalStop();
      }
    } else if (recordingTarget === 'era') {
      if (movieMode) {
        recordPlaybackSeenRef.current = true;
      }
      if (
        recordPlaybackSeenRef.current &&
        (!movieMode || eraIndex !== recordEraStartIdxRef.current)
      ) {
        setMovieMode(false);
        setMoviePaused(false);
        setOverlay('none');
        setEraIndex(recordEraStartIdxRef.current);
        scheduleNaturalStop();
      }
    }
  }, [recordingTarget, scriptPlaying, movieMode, eraIndex, scheduleNaturalStop]);

  // Cleanup active recorder & timers on unmount
  useEffect(() => {
    return () => {
      if (endStopTimerRef.current !== null) {
        window.clearTimeout(endStopTimerRef.current);
      }
      if (recorderRef.current) {
        soundRef.current?.stopVoiceover();
        const shots = finalizeShotSession(false);
        void recorderRef.current.stopAndDownload(shots);
        recorderRef.current = null;
      }
    };
  }, [finalizeShotSession]);

  // Documentary keyboard shortcuts:
  // W (Shared World), B (Charts), M (Movie Mode), D (Fate Die), N (Newspaper Slam), C, Q, R, S, V, O, H, A (Audio Mute), Space, Arrows, 0-3, Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Never trigger global play/zoom on accidental Enter presses outside explicit inputs/buttons
      if (e.key === 'Enter') {
        const isButton = Boolean(target && (target.tagName === 'BUTTON' || target.getAttribute('role') === 'button' || target.getAttribute('role') === 'menuitem'));
        if (!isButton) {
          e.preventDefault();
        }
        return;
      }

      // Prevent global Space shortcut from firing while focused on a button
      if (e.key === ' ' && target && (target.tagName === 'BUTTON' || target.getAttribute('role') === 'menuitem')) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'w' && overlay === 'none') {
        e.preventDefault();
        clearCornerDiceChoreography();
        setMovieMode(false);
        setScriptPlaying(false);
        setScriptCaption(null);
        setStageMode((prev) => (prev === 'world' ? 'map' : 'world'));
      } else if (key === 't' && overlay === 'none' && stageMode === 'world') {
        e.preventDefault();
        setWorldStyleMode((prev) => (prev === 'table' ? 'retro' : 'table'));
      } else if (key === 'b' && overlay === 'none') {
        e.preventDefault();
        handleToggleChart();
      } else if (key === 'm') {
        e.preventDefault();
        handleToggleMovieMode();
      } else if (key === 'd') {
        e.preventDefault();
        handleToggleOverlay(overlay === 'fateRoll' ? 'none' : 'fateRoll');
      } else if (key === 'n') {
        e.preventDefault();
        handleToggleOverlay(overlay === 'newspaper' ? 'none' : 'newspaper');
      } else if (key === 'c') {
        e.preventDefault();
        handleToggleOverlay(overlay === 'coldOpen' ? 'none' : 'coldOpen');
      } else if (key === 'q') {
        e.preventDefault();
        handleToggleOverlay(overlay === 'rawQuote' ? 'none' : 'rawQuote');
      } else if (key === 'r') {
        e.preventDefault();
        handleToggleOverlay(overlay === 'reportCard' ? 'none' : 'reportCard');
      } else if (key === 'f') {
        e.preventDefault();
        handleToggleOverlay(overlay === 'families' ? 'none' : 'families');
      } else if (key === 'h' && recordingTarget === null) {
        e.preventDefault();
        setCleanRecordMode((prev) => !prev);
      } else if (key === 'i' && overlay === 'none') {
        e.preventDefault();
        setShowMemo((prev) => !prev);
      } else if (key === 'v' && overlay === 'none') {
        e.preventDefault();
        clearCornerDiceChoreography();
        setMovieMode(false);
        setScriptPlaying(false);
        setScriptCaption(null);
        setStageMode((prev) =>
          prev === 'street' || prev === 'port' || prev === 'factory' || prev === 'delta'
            ? 'map'
            : 'street',
        );
      } else if (key === 'o' && overlay === 'none') {
        e.preventDefault();
        clearCornerDiceChoreography();
        setMovieMode(false);
        setScriptPlaying(false);
        setScriptCaption(null);
        setStageMode((prev) => (prev === 'offices' ? 'map' : 'offices'));
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && key === 's') {
        if (recordingTarget !== null) {
          e.preventDefault();
          handleStopRecordVideo();
        }
      } else if (key === 's' && overlay === 'none') {
        e.preventDefault();
        clearCornerDiceChoreography();
        setMovieMode(false);
        setScriptPlaying(false);
        setScriptCaption(null);
        setStageMode('map');
        setFocus((prev) => (prev === 'split' ? 'all' : 'split'));
      } else if (key === 'a') {
        e.preventDefault();
        setIsMuted((m) => !m);
      } else if (e.key === 'Escape') {
        if (recordingTarget !== null) {
          handleStopRecordVideo();
        } else if (cleanRecordMode) {
          setCleanRecordMode(false);
        } else if (scriptPlaying) {
          clearCornerDiceChoreography();
          setScriptPlaying(false);
          setScriptCaption(null);
          setOverlay('none');
          setActiveChart(null);
        } else if (movieMode) {
          clearCornerDiceChoreography();
          setMovieMode(false);
          setMoviePaused(false);
          setOverlay('none');
        } else if (overlay !== 'none') {
          setOverlay('none');
        } else if (activeChart !== null) {
          setActiveChart(null);
        } else if (stageMode === 'world' && inspectedTerritory) {
          stageRef.current?.focusTerritory(null);
          setInspectedTerritory(null);
        } else if (stageMode !== 'map') {
          setStageMode('map');
        } else if (focus !== 'all') {
          setFocus('all');
        }
      } else if (e.key === ' ' && (movieMode || scriptPlaying || overlay === 'none')) {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowLeft' && overlay === 'none') {
        e.preventDefault();
        handlePrevEra();
      } else if (e.key === 'ArrowRight' && overlay === 'none') {
        e.preventDefault();
        handleNextEra();
      } else if (e.key === '0' && overlay === 'none') {
        if (stageMode !== 'offices') {
          setStageMode('map');
        }
        setFocus('all');
      } else if (key === '1' && overlay === 'none' && episode.models[0]) {
        setFocus(episode.models[0].id);
      } else if (key === '2' && overlay === 'none' && episode.models[1]) {
        setFocus(episode.models[1].id);
      } else if (key === '3' && overlay === 'none' && episode.models[2]) {
        setFocus(episode.models[2].id);
      } else if (key === '4' && overlay === 'none' && episode.models[3]) {
        setFocus(episode.models[3].id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    overlay,
    activeChart,
    movieMode,
    scriptPlaying,
    cleanRecordMode,
    recordingTarget,
    stageMode,
    focus,
    inspectedTerritory,
    episode.models,
    handleToggleChart,
    handleToggleMovieMode,
    handleToggleOverlay,
    handleTogglePlay,
    handlePrevEra,
    handleNextEra,
    handleStopRecordVideo,
    clearCornerDiceChoreography,
  ]);

  const newspaperEdition = useMemo(
    () =>
      generateNewspaperEdition(
        episode.models,
        eraIndex,
        currentEraLabel,
        currentFateVerdict,
      ),
    [episode.models, eraIndex, currentEraLabel, currentFateVerdict],
  );

  const focusedModel = episode.models.find((m) => m.id === focus);
  const focusedEra = focusedModel?.eras[eraIndex];

  const streetModel =
    episode.models.find((m) => m.id === focus) || episode.models[0];
  const streetEra = streetModel?.eras[eraIndex] || streetModel?.eras[0];

  const activeChartShot = scriptPlaying ? storyShots[scriptIndex] : null;
  const chartContextCaption =
    activeChartShot?.headline && activeChartShot?.sub
      ? `${activeChartShot.headline} — ${activeChartShot.sub}`
      : activeChartShot?.headline || activeChartShot?.sub || scriptCaption || null;

  const overlayPlan = resolveOverlayPriority({
    overlay,
    stageMode,
    hudMode,
    scriptPlaying,
    shotTextVisible,
    scriptCaption,
    activeChart,
    activeForkCue,
    activeCutscene,
    activeSpotlightMetric,
    activeDeskIntro,
    activeYearDial,
    activeDataSlide,
    activeScoreboard,
    activeSplitCompare,
    activeCutawayPlate,
    activeChanceRoll,
    activePaperCard,
    activeHeadlineCard,
    activeChatBubble,
    activeCallout,
    activeArcGauge,
    activeFlipCalendar,
    activeOdometer,
    activeSlamStamp,
    activeMapEvent,
    activeHairlineStamp,
    activeRegionStates,
    activeClash,
    activeVerdictCard,
    activeBloodline,
    activeRankBadge,
    activeAtmosphere,
    activeUtilityIcons,
    showSubtitlesEnabled: showSubtitles,
  });
  overlayPlanRef.current = overlayPlan;
  const hideSecondaryLowerFrame = overlayPlan.hideSecondaryLowerFrame;

  // Pause & resume WebGL loop automatically during Beat B / DeskIntro takeovers (zero GPU contention)
  useEffect(() => {
    stageRef.current?.setRenderPaused(overlayPlan.pauseWebGL);
  }, [overlayPlan.pauseWebGL]);

  // Keep WebGL renderer sized cleanly to 100% of <main> whenever dashboard/top chrome toggles
  useEffect(() => {
    stageRef.current?.resize();
    const raf = window.requestAnimationFrame(() => {
      stageRef.current?.resize();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [
    cleanRecordMode,
    scriptPlaying,
    showBottomDashboard,
    hideSecondaryLowerFrame,
    hudMode,
    voiceoverFileName,
    stageMode,
  ]);

  // Hide 3D lineup bar labels when CompactScoreboard or full takeover is active
  useEffect(() => {
    stageRef.current?.setHideLineupLabels(overlayPlan.showScoreboard || overlayPlan.isFullTakeover);
  }, [overlayPlan.showScoreboard, overlayPlan.isFullTakeover]);

  // Single centered hero map focus on map shots with mapEvent, and hide colliding horizon arch
  useEffect(() => {
    const wantHeroMap = stageMode === 'map' && overlayPlan.showMapEvent;
    stageRef.current?.setMapEventFocus(wantHeroMap, focus);
    stageRef.current?.setHideHorizonArch(
      wantHeroMap || overlayPlan.isFocalOverlay || overlayPlan.showScoreboard,
    );
  }, [stageMode, overlayPlan.showMapEvent, overlayPlan.isFocalOverlay, overlayPlan.showScoreboard, focus]);

  return (
    <div
      ref={appRootRef}
      className={`h-screen w-screen flex flex-col overflow-hidden studio-backdrop text-slate-100 select-none ${
        recordingTarget !== null ? 'recording-capture' : ''
      }`}
    >
      {/* Minimal Top Bar (automatically hidden when cleanRecordMode / Record Video is active) */}
      {!cleanRecordMode && (
        <TopBar
          episodeTitle={episode.episodeTitle}
          regionId={activeRegionId}
          regions={regions}
          onSelectRegionId={handleSelectRegionId}
          eras={episode.eras}
          eraIndex={eraIndex}
          isTurnZero={isTurnZero}
          isPlaying={isPlaying}
          movieMode={movieMode}
          moviePaused={moviePaused}
          movieStep={movieStep}
          scriptPlaying={scriptPlaying}
          scriptIndex={scriptIndex}
          scriptTotal={storyShots.length}
          speed={speed}
          stageMode={stageMode}
          focus={focus}
          models={episode.models}
          activeOverlay={overlay}
          activeChart={activeChart}
          worldPresetId={worldPresetId}
          worldPresets={availableWorldPresets}
          worldStyleMode={worldStyleMode}
          isMuted={isMuted}
          sfxEnabled={sfxEnabled}
          sfxGain={sfxGain}
          cleanRecordMode={cleanRecordMode}
          isRecordingVideo={recordingTarget !== null}
          recordingTarget={recordingTarget}
          recordingElapsedSec={0}
          voiceoverFileName={voiceoverFileName}
          onTogglePlay={handleTogglePlay}
          onToggleMovieMode={handleToggleMovieMode}
          onToggleStoryScript={handleToggleStoryScript}
          onPrevEra={handlePrevEra}
          onNextEra={handleNextEra}
          onToggleSpeed={() => setSpeed((s) => (s === 1 ? 2 : 1))}
          onSelectStageMode={handleSelectStageMode}
          onSelectFocus={handleSelectFocus}
          onToggleOverlay={handleToggleOverlay}
          onToggleChart={handleToggleChart}
          onSelectWorldPreset={handleSelectWorldPreset}
          onSelectWorldStyleMode={setWorldStyleMode}
          onToggleMute={() => setIsMuted((m) => !m)}
          onToggleSfx={() => setSfxEnabled((s) => !s)}
          onChangeSfxGain={setSfxGain}
          onToggleCleanRecord={() => setCleanRecordMode((prev) => !prev)}
          onStartRecordVideo={handleStartRecordVideo}
          onStopRecordVideo={handleStopRecordVideo}
          onSelectVoiceoverFile={handleSelectVoiceoverFile}
          hudMode={hudMode}
          onToggleHudMode={() => setHudMode((m) => (m === 'minimal' ? 'full' : 'minimal'))}
          lightingPreset={lightingPreset}
          onToggleLightingPreset={() => {
            setLightingPreset((prev) => {
              const next: LightingPreset = prev === 'dark' ? 'daylight' : 'dark';
              stageRef.current?.setLightingPreset(next);
              return next;
            });
          }}
          showBottomDashboard={showBottomDashboard}
          onToggleBottomDashboard={() => setShowBottomDashboard((v) => !v)}
          showSubtitles={showSubtitles}
          onToggleSubtitles={() => setShowSubtitles((v) => !v)}
        />
      )}

      {/* Zero in-viewport REC / AUDIO / Stop chrome during active capture so nothing bakes into .webm.
          Stop remains reachable via Esc, Ctrl/Cmd+Shift+S, or the browser's native Stop sharing button.
          Live elapsed status is reflected strictly in the Chrome tab title (outside the captured frame). */}

      {/* Tiny transparent hover-only corner pill when UI is hidden manually (not recording) */}
      {cleanRecordMode && recordingTarget === null && (
        <div className="fixed top-2 right-2.5 z-50 group p-1.5">
          <button
            type="button"
            onClick={() => setCleanRecordMode(false)}
            title="Show UI (H / Esc)"
            className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity duration-200 cursor-pointer flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0b0f1c]/70 backdrop-blur-[2px] border border-slate-600/50 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 shadow-lg"
          >
            <span>Show UI (H)</span>
          </button>
        </div>
      )}

      {/* Clear on-screen recording error banner (only outside active capture) */}
      {recordingTarget === null && recordError && (
        <div
          role="alert"
          className="fixed top-14 left-1/2 -translate-x-1/2 z-50 max-w-xl w-[92%] flex items-start justify-between gap-3 rounded-xl border border-rose-500/70 bg-[#1c0d12]/95 backdrop-blur-[2px] px-4 py-2.5 text-xs text-rose-100 shadow-2xl"
        >
          <div className="min-w-0">
            <span className="font-mono font-bold uppercase tracking-wider text-rose-300 mr-2">
              Recording Failed
            </span>
            <span className="break-words">{recordError}</span>
          </div>
          <button
            type="button"
            onClick={() => setRecordError(null)}
            className="shrink-0 rounded-md border border-rose-400/40 px-2 py-0.5 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25 transition-colors"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Persistent green Saved Recording toast (only after recording stops) */}
      {recordingTarget === null && savedRecording && (() => {
        const sizeLabel =
          savedRecording.bytes >= 1024 * 1024
            ? `${(savedRecording.bytes / (1024 * 1024)).toFixed(1)} MB`
            : `${Math.max(1, Math.round(savedRecording.bytes / 1024))} KB`;
        return (
          <div
            role="status"
            className="fixed top-14 left-1/2 -translate-x-1/2 z-50 max-w-xl w-[92%] flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/75 bg-[#0b1f17]/96 backdrop-blur-[2px] px-4 py-3 text-xs text-emerald-100 shadow-2xl"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="font-semibold text-emerald-200 truncate">
                  Recording ready · {sizeLabel}
                </div>
                <div className="font-mono text-[10px] text-emerald-300/80 truncate">
                  {savedRecording.filename}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={savedRecording.blobUrl}
                download={savedRecording.filename}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 transition-colors cursor-pointer"
              >
                Download .webm
              </a>
              <button
                type="button"
                onClick={clearSavedRecording}
                className="rounded-lg border border-emerald-400/40 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/20 transition-colors cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        );
      })()}

      {/* Master Audio Clock Bar (visible when MP3/WAV is loaded; hidden during Clean Record Mode) */}
      <div
        className={
          voiceoverFileName && !cleanRecordMode
            ? 'relative z-20 flex items-center gap-3 px-4 py-1 bg-[#05080f]/96 border-b border-sky-500/30'
            : 'hidden'
        }
      >
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-sky-300 shrink-0 whitespace-nowrap max-w-[280px] overflow-hidden">
          Clock: {voiceoverFileName}
        </span>
        <audio
          ref={masterAudioRef}
          controls
          preload="auto"
          className="h-7 flex-1 min-w-0"
          onPlay={() => {
            ensureMasterAudioMixerConnected();
            void resumeUiAudioContext();
          }}
          onEnded={() => {
            if (recorderRef.current) {
              scheduleNaturalStop();
            }
          }}
          onSeeking={() => {
            isAudioSeekingRef.current = true;
            suppressSfxDuringSeekRef.current = true;
          }}
          onSeeked={(ev) => {
            const t = ev.currentTarget.currentTime;
            if (!Number.isFinite(t) || storyShots.length === 0) {
              isAudioSeekingRef.current = false;
              suppressSfxDuringSeekRef.current = false;
              return;
            }
            let cursor = 0;
            let activeIdx = 0;
            let activeStart = 0;
            let activeEnd = 4;
            let activeTextIn = 0;
            let activeTextOut = 4;
            for (let i = 0; i < storyShots.length; i++) {
              const s = storyShots[i];
              const start = s.tStart !== undefined ? s.tStart : cursor;
              const end =
                s.tEnd !== undefined && s.tEnd > start
                  ? s.tEnd
                  : start + Math.max(0.4, (s.durationMs ?? 4000) / 1000);
              if (t >= start) {
                activeIdx = i;
                activeStart = start;
                activeEnd = end;
                activeTextIn = s.textIn !== undefined ? s.textIn : start;
                activeTextOut = s.textOut !== undefined ? s.textOut : end;
              }
              cursor = Math.max(cursor, end);
            }
            const shot = storyShots[activeIdx];
            if (shot) {
              suppressSfxDuringSeekRef.current = true;
              lastTriggeredShotIdxRef.current = activeIdx;
              lastSfxShotIdxRef.current = activeIdx;
              chatReplySfxShotIdxRef.current = activeIdx;
              chanceLandSfxShotIdxRef.current = activeIdx;
              slamStampSfxShotIdxRef.current = activeIdx;
              deskIntroSfxStepRef.current = { shotIdx: activeIdx, stepMask: 0b1111111 };
              clashBoomStepRef.current = { shotIdx: activeIdx, stepMask: 0b1111 };
              lastAudioTickTimeRef.current = t;
              setScriptIndex(activeIdx);
              applyStoryShotRef.current(shot, activeIdx, false);
              const rawSub = shot.subtitle ?? shot.caption ?? null;
              setScriptCaption(
                rawSub && t >= activeTextIn && t <= activeTextOut ? rawSub : null,
              );
              const span = Math.max(0.5, activeEnd - activeStart);
              const elapsedSec = Math.max(0, t - activeStart);
              const prog = Math.max(0, Math.min(1, elapsedSec / span));
              setIsEraLock(prog >= 0.9);
              syncShotProgressDom(prog, elapsedSec, span, true);
              stageRef.current?.setEraProgress(prog);
              stageRef.current?.setShotProgress(prog);
            }
            window.requestAnimationFrame(() => {
              isAudioSeekingRef.current = false;
              suppressSfxDuringSeekRef.current = false;
            });
          }}
        />
      </div>

      {/* Center Stage: Unobstructed Three.js 16:9 Canvas */}
      <main className={`relative flex-1 min-h-0 h-full w-full overflow-hidden bg-[#05080f] ${recordingTarget ? 'cursor-none' : ''}`}>
        <div
          ref={canvasHostRef}
          className="absolute inset-0 w-full h-full"
          style={{ visibility: overlayPlan.pauseWebGL ? 'hidden' : 'visible' }}
        />
        <div aria-hidden="true" className="warroom-vignette" />
        <div aria-hidden="true" className="warroom-grain" />

        {/* Horizon Era Half-Clock Dial Arc behind slabs (manual mode only) */}
        {!scriptPlaying &&
          stageMode === 'map' &&
          overlay === 'none' &&
          hudMode === 'full' &&
          !overlayPlan.isFocalOverlay &&
          !overlayPlan.showMapEvent &&
          !overlayPlan.showFlipCalendar && (
            <HorizonEraClock
              eraLabel={currentEraLabel}
              isEraLock={isEraLock}
              isTurnZero={isTurnZero}
            />
          )}

        {/* Minimal single top pill strip when hudMode === 'minimal' */}
        {overlayPlan.showMinimalTopHud && (
          <MinimalTopHud
            models={episode.models}
            eraIndex={eraIndex}
            isTurnZero={isTurnZero}
            onSelectFocus={(modelId) => {
              if (
                modelId === 'chatgpt' ||
                modelId === 'claude' ||
                modelId === 'grok' ||
                modelId === 'real'
              ) {
                handleSelectFocus(focus === modelId ? 'all' : modelId);
              }
            }}
          />
        )}

        {/* Clock-locked 2D Documentary Overlays (Beat A HUD / Beat B Dark Data Cards) */}
        {(overlayPlan.showCallout ||
          overlayPlan.showMapEvent ||
          overlayPlan.showDataSlide ||
          overlayPlan.showPaperCard ||
          overlayPlan.showHeadlineCard ||
          overlayPlan.showCutawayPlate ||
          overlayPlan.showSplitCompare ||
          overlayPlan.showScoreboard ||
          overlayPlan.showFlipCalendar ||
          overlayPlan.showOdometer ||
          overlayPlan.showArcGauge ||
          overlayPlan.showChatBubble ||
          overlayPlan.showChanceRoll ||
          overlayPlan.showSlamStamp ||
          overlayPlan.showDeskIntro ||
          overlayPlan.showYearDial ||
          overlayPlan.showHairlineStamp ||
          overlayPlan.showClash ||
          overlayPlan.showBloodline ||
          overlayPlan.showRankBadge ||
          overlayPlan.showAtmosphere ||
          overlayPlan.showUtilityIcons) && (
          <ShotClockOverlayLayer
            subscribeClock={subscribeShotClock}
            getClockSnapshot={getShotClockSnapshot}
            getProjectedOverlay={getProjectedOverlay}
            overlayPlan={overlayPlan}
            eraLabel={currentEraLabel}
            eraIndex={eraIndex}
            isTurnZero={isTurnZero}
            models={episode.models}
            activeFactionId={activeFactionId}
            scriptPlaying={scriptPlaying}
            scriptIndex={scriptIndex}
            activeDataSlide={activeDataSlide}
            activeFlipCalendar={activeFlipCalendar}
            activeOdometer={activeOdometer}
            activeArcGauge={activeArcGauge}
            activeChatBubble={activeChatBubble}
            activeChanceRoll={activeChanceRoll}
            activeSlamStamp={activeSlamStamp}
            activeDeskIntro={activeDeskIntro}
            activeYearDial={activeYearDial}
            activeMapEvent={activeMapEvent}
            activeCallout={activeCallout}
            activePaperCard={activePaperCard}
            activeScoreboard={activeScoreboard}
            activeCutawayPlate={activeCutawayPlate}
            activeHeadlineCard={activeHeadlineCard}
            activeSplitCompare={activeSplitCompare}
            activeHairlineStamp={activeHairlineStamp}
            activeRegionStates={activeRegionStates}
            activeClash={activeClash}
            activeClashDomain={activeClashDomain}
            activeUtilityIcons={activeUtilityIcons}
            activeVerdictCard={activeVerdictCard}
            activeBloodline={activeBloodline}
            activeRankBadge={activeRankBadge}
            activeAtmosphere={activeAtmosphere}
            storyMeta={{
              title: episode.episodeTitle,
              regionId: episode.regionId ?? activeRegionId,
              yearStart: episode.yearStart,
              yearEnd: episode.yearEnd,
              baselineOverall: episode.turnZeroBaseline
                ? computeFinalAverage(episode.turnZeroBaseline)
                : undefined,
              baselineLabel: episode.turnZeroBaseline?.label,
              baselineStability: episode.turnZeroBaseline?.stab,
              baselineRank: activeRankBadge?.rank,
              factions: episode.models,
            }}
            activeShotScores={activeShotScores}
            onCloseDataSlide={() => setActiveDataSlide(null)}
            onClosePaperCard={() => setActivePaperCard(null)}
          />
        )}

        {/* GPU-friendly Spotlight Focus Zoom Overlay */}
        {overlayPlan.showSpotlight && activeSpotlightMetric && (
          <SpotlightZoomOverlay
            metric={activeSpotlightMetric}
            models={episode.models}
            eras={episode.eras}
            eraIndex={eraIndex}
            isTurnZero={isTurnZero}
            progressBarRef={spotlightProgressBarRef}
            onClose={() => setActiveSpotlightMetric(null)}
          />
        )}

        {/* Non-graphic Tactical Fork Cue Overlay */}
        {overlayPlan.showForkCue && activeForkCue && (
          <ForkCueOverlay
            key={`${activeForkCue}-${eraIndex}`}
            cueId={activeForkCue}
            progressBarRef={forkProgressBarRef}
            onClose={() => setActiveForkCue(null)}
          />
        )}

        {/* Optional Story JSON Editorial Silhouette Cutscene (1971 Refugee / Border Crossing at z-40) */}
        {overlayPlan.showCutscene && activeCutscene && (
          <div
            key={`cutscene-${scriptPlaying ? scriptIndex : 'manual'}-${activeCutscene.sceneType}`}
            role="region"
            aria-label={`Cutscene: ${activeCutscene.label ?? activeCutscene.sceneType}`}
            className="pointer-events-none fixed top-[14%] left-1/2 -translate-x-1/2 z-40 w-[min(600px,92vw)] fork-card-enter"
          >
            <div className="pointer-events-auto relative overflow-hidden rounded-2xl border border-slate-700/80 bg-[#090f1d]/90 backdrop-blur-[2px] p-3 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
              {/* Thin shot progress bar synced to audio.currentTime via DOM ref */}
              <div className="pointer-events-none absolute top-0 left-0 right-0 h-[2.5px] bg-white/10">
                <div
                  ref={cutsceneProgressBarRef}
                  className="h-full w-full origin-left bg-gradient-to-r from-amber-300 via-amber-400 to-sky-400"
                  style={{ transform: 'scaleX(var(--shot-progress, 0))' }}
                />
              </div>
              <SilhouetteCutscene
                sceneType={activeCutscene.sceneType}
                leftCount={activeCutscene.leftCount}
                rightCount={activeCutscene.rightCount}
                outcome={activeCutscene.outcome}
                label={activeCutscene.label}
                sublabel={activeCutscene.sublabel}
                era={currentEraLabel}
                accentColor={activeCutscene.accentColor}
              />
            </div>
          </div>
        )}

        {/* V2 Shared-World Civ Mode Territory & Chokepoint Inspector */}
        {stageMode === 'world' && overlay === 'none' && !hideSecondaryLowerFrame && (
          <>
            <TerritoryInspectorCard
              worldName={
                availableWorldPresets.find(
                  (p, idx) => (p.id ?? `preset_${idx}`) === worldPresetId,
                )?.name ??
                episode.sharedWorld?.name ??
                region.geo.sceneLabels.sharedWorldFallbackName
              }
              eraLabel={currentEraLabel}
              inspection={inspectedTerritory}
              onResetView={() => {
                stageRef.current?.focusTerritory(null);
                setInspectedTerritory(null);
              }}
            />

            {/* Active Era Hotspot & Conflict FX Swoop Pills */}
            {!cleanRecordMode && (activeHotspots.length > 0 || activeConflicts.length > 0) && (
              <div className="pointer-events-auto absolute top-4 right-5 z-10 flex flex-col items-end gap-1.5">
                {activeHotspots.map((hs) => (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => {
                      const focused = stageRef.current?.focusHotspot(hs.id);
                      if (focused?.territoryId) {
                        setInspectedTerritory(
                          stageRef.current?.getTerritoryInspection(focused.territoryId) ??
                            null,
                        );
                      }
                    }}
                    title={hs.caption ?? `Swoop camera to ${hs.name}`}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold shadow-lg transition-colors ${
                      hs.type === 'unrest' || hs.type === 'disaster'
                        ? 'bg-[#1a1016]/95 border-red-500/60 text-red-200 hover:bg-red-950/80'
                        : hs.type === 'boom'
                          ? 'bg-[#0e1a18]/95 border-emerald-500/60 text-emerald-200 hover:bg-emerald-950/80'
                          : 'bg-[#1a140e]/95 border-amber-500/60 text-amber-200 hover:bg-amber-950/80'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5 shrink-0" />
                    <span>Hotspot: {hs.name}</span>
                  </button>
                ))}

                {activeConflicts.map((cf) => (
                  <button
                    key={cf.id}
                    type="button"
                    onClick={() => {
                      const focused = stageRef.current?.focusConflict(cf.id);
                      if (focused?.territoryId) {
                        setInspectedTerritory(
                          stageRef.current?.getTerritoryInspection(focused.territoryId) ??
                            null,
                        );
                      }
                    }}
                    title={`Swoop camera to ${cf.type.replace('_', ' ')} event`}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold shadow-lg transition-colors ${
                      cf.type === 'merge'
                        ? 'bg-[#1a160c]/95 border-amber-400/70 text-amber-200 hover:bg-amber-950/80'
                        : 'bg-[#1d1016]/95 border-rose-500/65 text-rose-200 hover:bg-rose-950/80'
                    }`}
                  >
                    <Swords className="w-3.5 h-3.5 shrink-0" />
                    <span>{cf.label ?? cf.type.replace('_', ' ').toUpperCase()}</span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* Split-Screen Close-Up Mode Overlay Frames (Map Mode) */}
        {stageMode === 'map' && focus === 'split' && (
          <div
            className={`pointer-events-none absolute inset-0 z-10 grid ${
              episode.models.length >= 4 ? 'grid-cols-4' : 'grid-cols-3'
            }`}
          >
            {episode.models.map((m) => {
              const mEra = m.eras[eraIndex] ?? m.eras[0];
              if (!mEra) return null;
              return (
                <div
                  key={m.id}
                  className="relative h-full border-x-2"
                  style={{ borderColor: m.color }}
                >
                  <div className="absolute top-3 left-3 rounded-md bg-[#090e18]/92 backdrop-blur-[12px] border border-white/15 px-2.5 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_16px_40px_rgba(0,0,0,0.65)]">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-sm"
                        style={{ backgroundColor: m.color }}
                      />
                      <span className="font-[var(--font-display)] text-xs font-bold text-white">
                        {m.name}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        · {m.archetype}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5 truncate max-w-[220px]">
                      {mEra.map}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Map Mode single-slab zoom callout (manual explore only; suppressed during Beat A/B script playback) */}
        {!scriptPlaying &&
          stageMode === 'map' &&
          overlay === 'none' &&
          !overlayPlan.isFullTakeover &&
          !overlayPlan.showMinimalTopHud &&
          !(overlayPlan.showFlipCalendar && (activeFlipCalendar?.position ?? 'top-left') === 'top-left') &&
          !(overlayPlan.showOdometer && overlayPlan.odometerPosition === 'top-left') &&
          !(overlayPlan.showArcGauge && activeArcGauge?.position === 'top-left') &&
          overlayPlan.primaryKind !== 'chanceRoll' &&
          overlayPlan.primaryKind !== 'paperCard' &&
          overlayPlan.primaryKind !== 'cutscene' &&
          overlayPlan.primaryKind !== 'forkCue' &&
          focusedModel &&
          focusedEra && (
          <div className="pointer-events-none absolute top-4 left-5 z-10 max-w-md rounded-lg border border-white/15 bg-[#090e18]/92 backdrop-blur-[12px] px-3.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_16px_40px_rgba(0,0,0,0.68)]">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-slate-400">
              <span
                className="w-2 h-2 rounded-sm"
                style={{ backgroundColor: focusedModel.color }}
              />
              <span>
                {focusedModel.name} · {currentEraLabel}
              </span>
            </div>
            <p className="text-xs text-slate-200 mt-0.5">{focusedEra.map}</p>
          </div>
        )}

        {/* Subtle Archival Sepia Tone Overlay when viewing Real History in ground scenes */}
        {isGroundCutscene && streetModel?.id === 'real' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[5] bg-[#78716c]/18 mix-blend-color"
          />
        )}

        {/* Ground Cutscene HUD (Street / Port / Factory / Delta) */}
        {isGroundCutscene && streetModel && streetEra && (
          <div className="absolute top-4 left-5 right-5 z-10 flex items-start justify-between gap-4 pointer-events-none">
            <div
              className={`rounded-lg border px-4 py-2.5 max-w-lg ${
                streetModel.id === 'real'
                  ? 'border-stone-500/70 bg-[#171512]/92'
                  : 'border-slate-700/80 bg-[#0b101c]/92'
              }`}
            >
              <div
                className={`flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider ${
                  streetModel.id === 'real' ? 'text-stone-300' : 'text-amber-300'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-sm"
                  style={{ backgroundColor: streetModel.color }}
                />
                <span>
                  {stageMode === 'port'
                    ? region.geo.sceneLabels.portTitle
                    : stageMode === 'factory'
                      ? region.geo.sceneLabels.factoryTitle
                      : stageMode === 'delta'
                        ? region.geo.sceneLabels.deltaTitle
                        : region.geo.sceneLabels.streetTitle}{' '}
                  · {streetModel.name} · {currentEraLabel}
                </span>
                {stageMode !== 'street' && (
                  <span className="ml-1 rounded bg-amber-400/15 border border-amber-400/50 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                    Lvl {computeGroundInfraTier(streetEra)}
                  </span>
                )}
              </div>
              <div className="text-sm font-bold text-white mt-0.5">
                {streetEra.decision}
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                {streetModel.id === 'real'
                  ? `${streetEra.map} — Historical benchmark (relative est.)`
                  : streetEra.map}
              </p>
            </div>

            {!cleanRecordMode && (
              <div className="pointer-events-auto flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-1 bg-[#0b101c]/92 border border-slate-700/80 rounded-lg p-1">
                  {episode.models.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setFocus(m.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                        streetModel.id === m.id
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: m.color }}
                      />
                      <span>{m.name}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 bg-[#0b101c]/92 border border-slate-700/80 rounded-lg p-1">
                  {GROUND_SCENES.map((gs) => (
                    <button
                      key={gs.mode}
                      type="button"
                      onClick={() => handleSelectStageMode(gs.mode)}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                        stageMode === gs.mode
                          ? 'bg-amber-400/20 text-amber-200 border border-amber-400/50'
                          : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      {gs.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Offices / Debate Mode 3 or 4-Panel Leader Rooms (dynamically expands activeOffice) */}
        {stageMode === 'offices' && (
          <div className="pointer-events-none absolute inset-0 z-10 flex w-full h-full">
            {episode.models.map((m) => {
              const era = m.eras[eraIndex] ?? m.eras[0];
              if (!era) return null;
              const fullLine = m.debateLines?.[eraIndex] ?? era.quote;
              const revealed = fullLine.slice(0, officeTypedChars);
              const typing = officeTypedChars < fullLine.length;
              const hasSpeakerFocus =
                focus === 'chatgpt' ||
                focus === 'claude' ||
                focus === 'grok' ||
                focus === 'real';
              const isSpeaker = !hasSpeakerFocus || focus === m.id;
              const isReal = m.id === 'real';
              const flexGrow = hasSpeakerFocus ? (isSpeaker ? 4.2 : 1.0) : 1.0;

              return (
                <div
                  key={m.id}
                  onClick={() => {
                    if (cleanRecordMode) return;
                    setFocus((prev) => (prev === m.id ? 'all' : m.id));
                  }}
                  className={`relative h-full min-w-0 border-x-2 flex flex-col justify-between p-3.5 transition-[flex-grow,opacity,background-color] duration-500 ease-out overflow-hidden ${
                    cleanRecordMode ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'
                  } ${
                    hasSpeakerFocus && isSpeaker
                      ? 'opacity-100 ring-1 ring-inset ring-amber-400/50 bg-transparent'
                      : isSpeaker
                        ? 'opacity-100'
                        : 'opacity-30 bg-[#04070f]/45'
                  }`}
                  style={{ flexGrow, flexBasis: 0, borderColor: m.color }}
                >
                  {/* Top Office Nameplate */}
                  <div
                    className={`self-start max-w-full rounded-md border px-2.5 py-1 transition-all ${
                      isReal ? 'bg-[#1a1816]/92' : 'bg-[#0a0e18]/92'
                    } ${
                      hasSpeakerFocus && isSpeaker
                        ? 'border-amber-300/80 shadow-lg'
                        : 'border-slate-700/80'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-sm shrink-0"
                        style={{ backgroundColor: m.color }}
                      />
                      <span className="font-[var(--font-display)] text-xs font-bold text-white truncate">
                        {m.name}
                      </span>
                      {m.doctrine && !isReal && (!hasSpeakerFocus || isSpeaker) && (
                        <span className="text-[9.5px] font-mono uppercase tracking-wider text-slate-300/85 hidden md:inline truncate">
                          · {m.doctrine}
                        </span>
                      )}
                      {(!hasSpeakerFocus || isSpeaker) && (
                        <span className="text-[10px] text-slate-400 truncate hidden xl:inline">
                          · {isReal ? 'Benchmark' : m.archetype}
                        </span>
                      )}
                      {hasSpeakerFocus && isSpeaker && (
                        <span className="text-[9px] font-mono uppercase tracking-wider text-amber-300 ml-0.5 shrink-0">
                          {isReal ? 'ARCHIVE' : 'SPEAKING'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Office Quote Boxes: shown only when overlayPlan allows (auto-suppresses narrator subtitle) */}
                  {overlayPlan.showOfficeQuoteBoxes && (!hasSpeakerFocus || isSpeaker) && (
                    <div
                      className={`rounded-lg backdrop-blur-[2px] border px-3 py-2 shadow-xl transition-all mb-8 ${
                        isReal ? 'bg-[#161411]/86' : 'bg-[#080b14]/86'
                      } ${
                        hasSpeakerFocus && isSpeaker
                          ? 'border-amber-400/70'
                          : 'border-slate-700/75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[9px] font-mono uppercase tracking-wider text-slate-400 mb-0.5">
                        <span style={{ color: m.color }}>
                          {m.name} · {currentEraLabel}
                        </span>
                        <span className="truncate">{era.decision}</span>
                      </div>
                      <blockquote className="text-[11px] md:text-xs font-medium leading-snug text-slate-50 min-h-[34px]">
                        &ldquo;{revealed}
                        {typing && (
                          <span className="inline-block w-1 h-3 ml-0.5 bg-amber-400 align-middle" />
                        )}
                        {!typing && <>&rdquo;</>}
                      </blockquote>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Subtle Razor-Thin Ghost Year Watermark on Era Transitions */}
        {ghostTransition && overlay === 'none' && (
          <div
            key={ghostTransition.key}
            aria-hidden="true"
            className="ghost-year-watermark pointer-events-none fixed left-1/2 top-1/2 z-[15] select-none font-mono font-extralight tracking-[0.26em] text-5xl md:text-7xl lg:text-8xl text-slate-100 whitespace-nowrap"
          >
            {ghostTransition.text}
          </div>
        )}

        {/* Highlighted Reasoning Memo Overlay (suppressed during offices/cutscene/spotlight beats) */}
        {showMemo &&
          !hideSecondaryLowerFrame &&
          (!scriptPlaying || shotTextVisible) &&
          overlay === 'none' &&
          (focusedModel || streetModel) &&
          (() => {
            const memoModel = focusedModel || streetModel!;
            const modelMemos = region.decisionMemos?.[memoModel.id];
            const memoEntry =
              modelMemos?.find((m) => m.era === eraIndex + 1) ??
              modelMemos?.[eraIndex] ??
              null;
            return (
              <ReasoningMemoOverlay
                model={memoModel}
                eraLabel={currentEraLabel}
                eraIndex={eraIndex}
                memoEntry={memoEntry}
                onClose={() => setShowMemo(false)}
              />
            );
          })()}

        {/* 16:9 Documentary Chart Overlay Card (suppressed by priority manager during takeovers/offices/popups) */}
        {overlayPlan.showChart && activeChart && !hideSecondaryLowerFrame && (
          <DocumentaryChartOverlay
            chartType={activeChart}
            models={episode.models}
            eras={episode.eras}
            eraIndex={eraIndex}
            contextCaption={chartContextCaption}
            onSelectChartType={(t) => setActiveChart(t)}
            onClose={() => setActiveChart(null)}
          />
        )}

        {/* YouTube-ready lower-third narrator subtitle pill (safe bottom margin, clean wrap, clock-locked highlight) */}
        {overlayPlan.showSubtitle && scriptCaption && (
          <NarratorSubtitle
            caption={scriptCaption}
            dockTop={overlayPlan.showChart}
            subscribeClock={subscribeShotClock}
            getClockSnapshot={getShotClockSnapshot}
          />
        )}

        {/* Compact Bottom-Right Corner Dice Toast (suppressed during offices/cutscene/spotlight beats) */}
        <CornerDiceToast
          verdict={cornerDiceState?.verdict ?? null}
          rollTriggerKey={cornerDiceState?.rollKey ?? 0}
          visible={Boolean(
            cornerDiceState?.visible &&
              overlay === 'none' &&
              !hideSecondaryLowerFrame,
          )}
          soundEngine={soundRef.current}
          onSettled={handleCornerDiceSettled}
        />

        {/* Compact Bottom-Center JUDGE VERDICT Badge after each roll */}
        {currentFateVerdict &&
          overlay === 'none' &&
          !cornerDiceState?.visible &&
          !overlayPlan.showChart &&
          !hideSecondaryLowerFrame &&
          !overlayPlan.showSubtitle && (
            <JudgeVerdictBadge
              verdict={currentFateVerdict}
              cleanRecordMode={cleanRecordMode}
              onOpenFate={() => handleToggleOverlay('fateRoll')}
              onReroll={() => {
                soundRef.current?.unlock();
                rollFateForEra(eraIndex, true);
                setOverlay('fateRoll');
              }}
            />
          )}

        {/* WebGL unavailable fallback */}
        {webglError && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0b0f1c] p-6">
            <div className="max-w-md rounded-xl border border-slate-800 bg-[#121826] p-6 text-center">
              <h2 className="font-[var(--font-display)] text-lg font-bold text-white mb-2">
                3D Viewport Unavailable
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                WebGL graphics acceleration could not be initialized in this browser context.
                You can still inspect all era statistics, Shared World territories, Fate rolls (D),
                newspaper dispatches (N), raw AI quotes (Q), and the final report card (R).
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Secondary lower-frame race sparkline & stat strips (hidden by default during story playback for full-frame 3D capture) */}
      {!hideSecondaryLowerFrame && hudMode === 'full' && (!scriptPlaying || showBottomDashboard) && (
        <>
          <RaceSparkline
            eras={episode.eras}
            models={episode.models}
            eraIndex={eraIndex}
            isTurnZero={isTurnZero}
          />

          <BottomStatStrips
            models={episode.models}
            eraIndex={eraIndex}
            isTurnZero={isTurnZero}
            focus={focus}
            onSelectFocus={handleSelectFocus}
          />
        </>
      )}

      {/* Documentary Overlays */}
      {overlay === 'fateRoll' && currentFateVerdict && (
        <FateRollOverlay
          verdict={currentFateVerdict}
          rollTriggerKey={rollTriggerKey}
          soundEngine={soundRef.current}
          onReroll={() => {
            soundRef.current?.unlock();
            rollFateForEra(eraIndex, true);
          }}
          onClose={() => setOverlay('none')}
        />
      )}

      {overlay === 'newspaper' && (
        <NewspaperSlamOverlay
          edition={newspaperEdition}
          fateVerdict={currentFateVerdict}
          onMarkerSwipe={() => soundRef.current?.playMarkerSwipe()}
          onClose={() => setOverlay('none')}
        />
      )}

      {overlay === 'coldOpen' && (!scriptPlaying || shotTextVisible) && (
        <ColdOpenOverlay
          episodeTitle={episode.episodeTitle}
          coldOpen={episode.coldOpen}
          isScriptMode={scriptPlaying}
          shotHeadline={coldOpenShotMeta?.headline}
          shotSub={coldOpenShotMeta?.sub}
          eraLabel={coldOpenShotMeta?.eraLabel ?? currentEraLabel}
          borderEvent={coldOpenShotMeta?.borderEvent}
          onRewindAndPlay={handleRewindAndPlay}
          onClose={() => setOverlay('none')}
        />
      )}

      {overlay === 'rawQuote' && (
        <RawQuoteOverlay
          models={episode.models}
          eraLabel={currentEraLabel}
          eraIndex={eraIndex}
          soundEngine={soundRef.current}
          onClose={() => setOverlay('none')}
        />
      )}

      {overlay === 'reportCard' && (
        <ReportCardOverlay
          key={`report-${scriptPlaying ? scriptIndex : 'manual'}`}
          episodeTitle={episode.episodeTitle}
          eras={episode.eras}
          models={episode.models}
          autoScroll={scriptPlaying}
          autoScrollDurationMs={
            speed === 2
              ? Math.round((storyShots[scriptIndex]?.durationMs ?? 6000) * 0.55)
              : (storyShots[scriptIndex]?.durationMs ?? 6000)
          }
          onClose={() => setOverlay('none')}
        />
      )}

      {overlay === 'families' && (!scriptPlaying || shotTextVisible) && (
        <FamiliesOverlay
          models={episode.models}
          eras={episode.eras}
          eraIndex={eraIndex}
          initialFamilyId={activeFamilyId}
          onClose={() => setOverlay('none')}
        />
      )}

      {overlay === 'loadJson' && (
        <LoadEpisodeModal
          currentEpisode={episode}
          currentAudioName={voiceoverFileName}
          onLoadEpisode={handleLoadEpisode}
          onLoadStoryScript={handleLoadStoryScript}
          onLoadAudioFile={handleSelectVoiceoverFile}
          onClose={() => setOverlay('none')}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <StageErrorBoundary>
      <RegionProvider>
        <AppInner />
      </RegionProvider>
    </StageErrorBoundary>
  );
}
