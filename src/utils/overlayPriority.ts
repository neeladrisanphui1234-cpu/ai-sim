import {
  ArcGaugeSpec,
  AtmosphereMode,
  BloodlineSpec,
  ChanceRollSpec,
  ChatBubbleSpec,
  ClashSpec,
  CompactScoreboardSpec,
  CutawayPlateSpec,
  DataSlideSpec,
  DeskIntroSpec,
  DocumentaryChartType,
  FlipCalendarSpec,
  FloatingCalloutSpec,
  ForkCueId,
  HairlineStampSpec,
  HeadlineCardSpec,
  HudMode,
  MapEventSpec,
  OdometerBadgeSpec,
  OverlayType,
  PaperCardSpec,
  RankBadgeSpec,
  RegionStatesSpec,
  ResourceUtilityKind,
  SlamStampSpec,
  SplitCompareSpec,
  SpotlightMetric,
  StageMode,
  StoryCutsceneSpec,
  VerdictCardSpec,
  YearDialWipeSpec,
} from '../types/episode';

/**
 * Explicit Beat A vs Beat B Cinema Priority Engine:
 *   0. deskIntro    (Cold-Open Interactive Desktop Takeover)
 *   1. yearDial     (Beat B — Chapter Dial Wipe)
 *   2. dataSlide    (Beat B — Full-Screen Data Slide)
 *   3. scoreboard   (Beat B — Compact Standing Card)
 *   4. splitCompare (Beat B — 3-Column Ideology Comparison)
 *   5. cutawayPlate (Beat B — Graphic-Novel Plate)
 *   6. chanceRoll   (Beat B — Decision Verdict Card)
 *   7. paperCard    (Beat B — Archival Field Dossier)
 *   8. headlineCard (Beat B — Front-Page Dispatch)
 *   9. chatBubble   (Beat B — War-Room Dispatch Console)
 *  10. bloodline    (Beat B — Human Lineage Portrait)
 *  11. forkCue      (Beat B — Historical Fork Card)
 *  12. cutscene     (Beat B — Editorial Cutscene)
 *  13. spotlight    (Beat B — Metric Spotlight)
 *  14. chart        (Beat B — Documentary Chart)
 *  15. callout      (Beat A/Ambient — Micro Callout)
 *  16. arcGauge     (Beat A/Ambient — Corner Arc Gauge)
 */
export type PrimaryOverlayKind =
  | 'deskIntro'
  | 'yearDial'
  | 'dataSlide'
  | 'scoreboard'
  | 'splitCompare'
  | 'cutawayPlate'
  | 'chanceRoll'
  | 'paperCard'
  | 'headlineCard'
  | 'chatBubble'
  | 'bloodline'
  | 'forkCue'
  | 'cutscene'
  | 'spotlight'
  | 'chart'
  | 'callout'
  | 'arcGauge'
  | 'none';

export type CinemaBeatMode = 'intro' | 'beat_a' | 'beat_b';

export interface OverlayPriorityInput {
  overlay: OverlayType;
  stageMode: StageMode;
  hudMode: HudMode;
  scriptPlaying: boolean;
  shotTextVisible: boolean;
  scriptCaption: string | null;
  activeChart: DocumentaryChartType | null;
  activeForkCue: ForkCueId | null;
  activeCutscene: StoryCutsceneSpec | null;
  activeSpotlightMetric: SpotlightMetric | null;
  activeDeskIntro?: DeskIntroSpec | null;
  activeYearDial: YearDialWipeSpec | null;
  activeDataSlide: DataSlideSpec | null;
  activeScoreboard: CompactScoreboardSpec | null;
  activeSplitCompare?: SplitCompareSpec | null;
  activeCutawayPlate?: CutawayPlateSpec | null;
  activeChanceRoll: ChanceRollSpec | null;
  activePaperCard: PaperCardSpec | null;
  activeHeadlineCard?: HeadlineCardSpec | null;
  activeChatBubble: ChatBubbleSpec | null;
  activeCallout: FloatingCalloutSpec | null;
  activeArcGauge: ArcGaugeSpec | null;
  activeFlipCalendar: FlipCalendarSpec | null;
  activeOdometer: OdometerBadgeSpec | null;
  activeSlamStamp: SlamStampSpec | null;
  activeMapEvent?: MapEventSpec | null;
  activeHairlineStamp?: HairlineStampSpec | null;
  activeRegionStates?: RegionStatesSpec | null;
  activeClash?: ClashSpec | null;
  activeVerdictCard?: VerdictCardSpec | null;
  activeBloodline?: BloodlineSpec | null;
  activeRankBadge?: RankBadgeSpec | null;
  activeAtmosphere?: AtmosphereMode | null;
  activeUtilityIcons?: ResourceUtilityKind[];
  showSubtitlesEnabled?: boolean;
}

export interface OverlayVisibilityPlan {
  beatMode: CinemaBeatMode;
  pauseWebGL: boolean;
  primaryKind: PrimaryOverlayKind;
  isFullTakeover: boolean;
  isFocalOverlay: boolean;
  showDeskIntro: boolean;
  showYearDial: boolean;
  showDataSlide: boolean;
  showScoreboard: boolean;
  showSplitCompare: boolean;
  showCutawayPlate: boolean;
  showChanceRoll: boolean;
  showPaperCard: boolean;
  showHeadlineCard: boolean;
  showForkCue: boolean;
  showCutscene: boolean;
  showChatBubble: boolean;
  showBloodline: boolean;
  showSpotlight: boolean;
  showChart: boolean;
  showCallout: boolean;
  showArcGauge: boolean;
  showMinimalTopHud: boolean;
  showFlipCalendar: boolean;
  showOdometer: boolean;
  odometerPosition: OdometerBadgeSpec['position'];
  showSlamStamp: boolean;
  showOfficeQuoteBoxes: boolean;
  showSubtitle: boolean;
  showMapEvent: boolean;
  showHairlineStamp: boolean;
  showRegionStates: boolean;
  showClash: boolean;
  showRankBadge: boolean;
  showAtmosphere: boolean;
  showUtilityIcons: boolean;
  hideSecondaryLowerFrame: boolean;
}

export function resolveOverlayPriority(input: OverlayPriorityInput): OverlayVisibilityPlan {
  const stageClear = input.overlay === 'none';
  const textGate = !input.scriptPlaying || input.shotTextVisible;

  const hasDeskIntro = stageClear && Boolean(input.activeDeskIntro?.enabled);
  const hasYearDial = stageClear && Boolean(input.activeYearDial);
  const hasDataSlide = stageClear && Boolean(input.activeDataSlide);
  const hasScoreboard = stageClear && Boolean(input.activeScoreboard);
  const hasSplitCompare = stageClear && Boolean(input.activeSplitCompare);
  const hasCutawayPlate = stageClear && Boolean(input.activeCutawayPlate);
  const hasChanceRoll =
    stageClear && Boolean(input.activeVerdictCard || input.activeChanceRoll);
  const hasPaperCard = stageClear && Boolean(input.activePaperCard);
  const hasHeadlineCard = stageClear && Boolean(input.activeHeadlineCard) && textGate;
  const hasChatBubble = stageClear && Boolean(input.activeChatBubble) && textGate;
  const hasBloodline = stageClear && Boolean(input.activeBloodline) && textGate;
  const hasForkCue = stageClear && Boolean(input.activeForkCue) && textGate;
  const hasCutscene = stageClear && Boolean(input.activeCutscene) && textGate;
  const hasSpotlight = stageClear && Boolean(input.activeSpotlightMetric) && textGate;
  const hasChart =
    stageClear &&
    Boolean(input.activeChart) &&
    textGate &&
    input.stageMode !== 'offices';
  const hasCallout = stageClear && Boolean(input.activeCallout) && textGate;
  const hasArcGauge = stageClear && Boolean(input.activeArcGauge);

  let primaryKind: PrimaryOverlayKind = 'none';
  if (hasDeskIntro) primaryKind = 'deskIntro';
  else if (hasYearDial) primaryKind = 'yearDial';
  else if (hasDataSlide) primaryKind = 'dataSlide';
  else if (hasScoreboard) primaryKind = 'scoreboard';
  else if (hasSplitCompare) primaryKind = 'splitCompare';
  else if (hasCutawayPlate) primaryKind = 'cutawayPlate';
  else if (hasChanceRoll) primaryKind = 'chanceRoll';
  else if (hasPaperCard) primaryKind = 'paperCard';
  else if (hasHeadlineCard) primaryKind = 'headlineCard';
  else if (hasChatBubble) primaryKind = 'chatBubble';
  else if (hasBloodline) primaryKind = 'bloodline';
  else if (hasForkCue) primaryKind = 'forkCue';
  else if (hasCutscene) primaryKind = 'cutscene';
  else if (hasSpotlight) primaryKind = 'spotlight';
  else if (hasChart) primaryKind = 'chart';
  else if (hasCallout) primaryKind = 'callout';
  else if (hasArcGauge) primaryKind = 'arcGauge';

  const isLegacyOverlayTakeover =
    input.overlay === 'families' ||
    input.overlay === 'coldOpen' ||
    input.overlay === 'newspaper' ||
    input.overlay === 'rawQuote' ||
    input.overlay === 'reportCard' ||
    input.overlay === 'fateRoll';

  const isBeatBPrimary =
    primaryKind === 'yearDial' ||
    primaryKind === 'dataSlide' ||
    primaryKind === 'scoreboard' ||
    primaryKind === 'splitCompare' ||
    primaryKind === 'cutawayPlate' ||
    primaryKind === 'chanceRoll' ||
    primaryKind === 'paperCard' ||
    primaryKind === 'headlineCard' ||
    primaryKind === 'chatBubble' ||
    primaryKind === 'bloodline' ||
    primaryKind === 'forkCue' ||
    primaryKind === 'cutscene' ||
    primaryKind === 'spotlight' ||
    primaryKind === 'chart';

  const beatMode: CinemaBeatMode =
    primaryKind === 'deskIntro'
      ? 'intro'
      : isBeatBPrimary || isLegacyOverlayTakeover
        ? 'beat_b'
        : 'beat_a';

  // Pause & hide Three.js WebGL stage whenever Intro or Beat B opaque card owns the screen
  const pauseWebGL = beatMode !== 'beat_a';

  const isFullTakeover =
    primaryKind === 'deskIntro' ||
    primaryKind === 'yearDial' ||
    primaryKind === 'dataSlide' ||
    primaryKind === 'scoreboard' ||
    (primaryKind === 'paperCard' && input.activePaperCard?.variant === 'report_card');

  const showDeskIntro = primaryKind === 'deskIntro';
  const showYearDial = primaryKind === 'yearDial';
  const showDataSlide = primaryKind === 'dataSlide';
  const showScoreboard = primaryKind === 'scoreboard';
  const showSplitCompare = primaryKind === 'splitCompare';
  const showCutawayPlate = primaryKind === 'cutawayPlate';
  const showChanceRoll = primaryKind === 'chanceRoll';
  const showPaperCard = primaryKind === 'paperCard';
  const showHeadlineCard = primaryKind === 'headlineCard';
  const showChatBubble = primaryKind === 'chatBubble';
  const showBloodline = primaryKind === 'bloodline';
  const showForkCue = primaryKind === 'forkCue';
  const showCutscene = primaryKind === 'cutscene';
  const showSpotlight = primaryKind === 'spotlight';
  const showChart = primaryKind === 'chart';
  const showCallout = beatMode === 'beat_a' && !input.scriptPlaying && primaryKind === 'callout';
  const showArcGauge = beatMode === 'beat_a' && !input.scriptPlaying && primaryKind === 'arcGauge';

  const isFocalOverlay = isFullTakeover || showSplitCompare || showCutawayPlate || beatMode === 'beat_b';

  const showOfficeQuoteBoxes =
    beatMode === 'beat_a' &&
    input.stageMode === 'offices' &&
    !isFocalOverlay &&
    (!input.scriptPlaying || !input.scriptCaption);

  const showSubtitle =
    stageClear &&
    (input.showSubtitlesEnabled !== false) &&
    Boolean(input.scriptPlaying && input.scriptCaption) &&
    !isFullTakeover &&
    !showOfficeQuoteBoxes &&
    !showChatBubble;

  // Beat A HUD: ultra-minimal top-center RankBadge pill + corner HairlineStamp + world-projected Clash / MapEvent
  const isBeatA = beatMode === 'beat_a' && stageClear;
  const showClash = isBeatA && Boolean(input.activeClash);
  const showMapEvent =
    isBeatA &&
    !showClash &&
    (input.stageMode === 'map' || input.stageMode === 'lineup') &&
    Boolean(input.activeMapEvent && input.activeMapEvent.events.length > 0);
  const showRankBadge = isBeatA && Boolean(input.activeRankBadge);
  const showHairlineStamp = isBeatA && Boolean(input.activeHairlineStamp);

  // Eliminate 2D flat polygon sticker overlay; 3D AsianTheater handles territory shading in world space
  const showRegionStates = false;

  // Secondary/ambient widgets suppressed during Beat A script playback so the 3D scene stays pristine
  const ambientAllowed = isBeatA && !input.scriptPlaying && !showClash;
  const showMinimalTopHud =
    ambientAllowed && input.hudMode === 'minimal' && input.stageMode !== 'offices';
  const showFlipCalendar = ambientAllowed && Boolean(input.activeFlipCalendar);
  const showOdometer = ambientAllowed && Boolean(input.activeOdometer);

  const flipPos = input.activeFlipCalendar?.position ?? 'top-left';
  let odometerPosition: OdometerBadgeSpec['position'] =
    input.activeOdometer?.position ?? 'top-right';
  if (showOdometer && showSubtitle && odometerPosition === 'bottom-left') {
    odometerPosition = 'top-right';
  }
  if (showFlipCalendar && showOdometer && odometerPosition === flipPos) {
    odometerPosition = flipPos === 'top-left' ? 'top-right' : 'top-left';
  }

  const showSlamStamp =
    beatMode === 'beat_a' && stageClear && Boolean(input.activeSlamStamp);
  const showAtmosphere =
    isBeatA && Boolean(input.activeAtmosphere && input.activeAtmosphere !== 'clean');

  // 1 -> 2 -> 3 Resource Shut-Off Icons live strictly on Beat B
  const inlineResourceCards = showChanceRoll || showSplitCompare || showPaperCard;
  const showUtilityIcons =
    beatMode === 'beat_b' &&
    !inlineResourceCards &&
    Boolean(input.activeUtilityIcons && input.activeUtilityIcons.length > 0);

  const hideSecondaryLowerFrame =
    input.stageMode === 'offices' ||
    beatMode !== 'beat_a' ||
    isFocalOverlay ||
    isLegacyOverlayTakeover ||
    input.scriptPlaying;

  return {
    beatMode,
    pauseWebGL,
    primaryKind,
    isFullTakeover,
    isFocalOverlay,
    showDeskIntro,
    showYearDial,
    showDataSlide,
    showScoreboard,
    showSplitCompare,
    showCutawayPlate,
    showChanceRoll,
    showPaperCard,
    showHeadlineCard,
    showForkCue,
    showCutscene,
    showChatBubble,
    showBloodline,
    showSpotlight,
    showChart,
    showCallout,
    showArcGauge,
    showMinimalTopHud,
    showFlipCalendar,
    showOdometer,
    odometerPosition,
    showSlamStamp,
    showOfficeQuoteBoxes,
    showSubtitle,
    showMapEvent,
    showHairlineStamp,
    showRegionStates,
    showClash,
    showRankBadge,
    showAtmosphere,
    showUtilityIcons,
    hideSecondaryLowerFrame,
  };
}
