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
  SlamStampSpec,
  SplitCompareSpec,
  SpotlightMetric,
  StageMode,
  StoryCutsceneSpec,
  VerdictCardSpec,
  YearDialWipeSpec,
} from '../types/episode';

/**
 * Explicit primary focal-card priority order (strictly at most ONE active at once):
 *   0. deskIntro    (DeskIntroOverlay — full-screen cold-open takeover)
 *   1. yearDial     (YearDialWipe — full-screen takeover)
 *   2. dataSlide    (DataSlideOverlay — full-screen takeover)
 *   3. scoreboard   (CompactScoreboard — full-screen takeover)
 *   4. splitCompare (SplitCompareOverlay — full focal 3-column comparison)
 *   5. cutawayPlate (CutawayPlateOverlay — full-bleed comic cutaway plate)
 *   6. chanceRoll   (ChanceRollOverlay — primary interactive popup)
 *   7. paperCard    (PaperCardOverlay; variant === 'report_card' is also a full-screen takeover)
 *   8. headlineCard (HeadlineCardOverlay — vintage newspaper front-page card)
 *   9. forkCue      (ForkCueOverlay — interactive historical pivot card)
 *  10. cutscene     (SilhouetteCutscene — narrative cutscene card)
 *  11. chatBubble   (ChatBubbleOverlay — interactive SMS dialogue popup)
 *  12. spotlight    (SpotlightZoomOverlay — metric spotlight focus)
 *  13. chart        (DocumentaryChartOverlay — 16:9 chart card)
 *  14. callout      (FloatingCalloutCard — micro-character margin tooltip)
 *  15. arcGauge     (ArcGaugeOverlay — corner SVG gauge)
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
  | 'forkCue'
  | 'cutscene'
  | 'chatBubble'
  | 'spotlight'
  | 'chart'
  | 'callout'
  | 'arcGauge'
  | 'none';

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
  showSubtitlesEnabled?: boolean;
}

export interface OverlayVisibilityPlan {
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
  showBloodline: boolean;
  showRankBadge: boolean;
  showAtmosphere: boolean;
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
  const hasForkCue = stageClear && Boolean(input.activeForkCue) && textGate;
  const hasCutscene = stageClear && Boolean(input.activeCutscene) && textGate;
  const hasChatBubble = stageClear && Boolean(input.activeChatBubble) && textGate;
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
  else if (hasForkCue) primaryKind = 'forkCue';
  else if (hasCutscene) primaryKind = 'cutscene';
  else if (hasChatBubble) primaryKind = 'chatBubble';
  else if (hasSpotlight) primaryKind = 'spotlight';
  else if (hasChart) primaryKind = 'chart';
  else if (hasCallout) primaryKind = 'callout';
  else if (hasArcGauge) primaryKind = 'arcGauge';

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
  const showForkCue = primaryKind === 'forkCue';
  const showCutscene = primaryKind === 'cutscene';
  const showChatBubble = primaryKind === 'chatBubble';
  const showSpotlight = primaryKind === 'spotlight';
  const showChart = primaryKind === 'chart';
  const showCallout = primaryKind === 'callout';
  const showArcGauge = primaryKind === 'arcGauge';

  const isFocalOverlay = isFullTakeover || showSplitCompare || showCutawayPlate;

  // Offices mode: suppress narrator subtitle whenever office quote boxes are visible
  const showOfficeQuoteBoxes =
    input.stageMode === 'offices' &&
    !isFocalOverlay &&
    !showChanceRoll &&
    !showPaperCard &&
    !showHeadlineCard &&
    !showChatBubble &&
    (!input.scriptPlaying || !input.scriptCaption);

  // Hide narrator subtitle during full-screen takeovers, active ChatBubble, or visible office quote boxes;
  // cutawayPlate & splitCompare coordinate cleanly with narrator subtitles at bottom margin.
  const showSubtitle =
    stageClear &&
    (input.showSubtitlesEnabled !== false) &&
    Boolean(input.scriptPlaying && input.scriptCaption) &&
    !isFullTakeover &&
    !showOfficeQuoteBoxes &&
    !showChatBubble;

  // Ambient corner badges & momentary stamps may sit alongside primary 3D shots
  // (never collide with full-screen/focal beats YearDialWipe, DataSlideOverlay, CompactScoreboard, report_card, SplitCompare, CutawayPlate)
  const showClash = stageClear && !isFocalOverlay && Boolean(input.activeClash);
  const ambientAllowed = stageClear && !isFocalOverlay && !showClash;
  const showMinimalTopHud =
    ambientAllowed && input.hudMode === 'minimal' && input.stageMode !== 'offices';
  const showFlipCalendar = ambientAllowed && Boolean(input.activeFlipCalendar);
  const showOdometer = ambientAllowed && Boolean(input.activeOdometer);

  // Prevent FlipCalendar & Odometer from stacking on the same top-left corner,
  // and keep Odometer out of bottom-left when NarratorSubtitle is shown.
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
    stageClear &&
    !showDeskIntro &&
    !showYearDial &&
    !showDataSlide &&
    !showCutawayPlate &&
    !showSplitCompare &&
    Boolean(input.activeSlamStamp);
  const showMapEvent =
    stageClear &&
    !isFocalOverlay &&
    !showClash &&
    (input.stageMode === 'map' || input.stageMode === 'lineup') &&
    Boolean(input.activeMapEvent && input.activeMapEvent.events.length > 0);
  const showHairlineStamp =
    stageClear && !showDeskIntro && !showYearDial && Boolean(input.activeHairlineStamp);
  const showRegionStates =
    stageClear &&
    !isFocalOverlay &&
    !showClash &&
    (input.stageMode === 'map' || input.stageMode === 'lineup' || input.stageMode === 'world') &&
    Boolean(input.activeRegionStates && Object.keys(input.activeRegionStates).length > 0);
  const showBloodline =
    stageClear &&
    !isFocalOverlay &&
    !showChatBubble &&
    !showYearDial &&
    Boolean(input.activeBloodline);
  const showRankBadge =
    stageClear &&
    !isFocalOverlay &&
    !showDeskIntro &&
    !showYearDial &&
    Boolean(input.activeRankBadge);
  const showAtmosphere =
    stageClear &&
    Boolean(input.activeAtmosphere && input.activeAtmosphere !== 'clean');

  const isLegacyOverlayTakeover =
    input.overlay === 'families' ||
    input.overlay === 'coldOpen' ||
    input.overlay === 'newspaper' ||
    input.overlay === 'rawQuote' ||
    input.overlay === 'reportCard';

  const hideSecondaryLowerFrame =
    input.stageMode === 'offices' ||
    isFocalOverlay ||
    isLegacyOverlayTakeover ||
    showForkCue ||
    showCutscene ||
    showSpotlight ||
    showChanceRoll ||
    showPaperCard ||
    showHeadlineCard;

  return {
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
    showBloodline,
    showRankBadge,
    showAtmosphere,
    hideSecondaryLowerFrame,
  };
}
