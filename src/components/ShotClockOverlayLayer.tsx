import { useSyncExternalStore } from 'react';
import {
  ArcGaugeSpec,
  AtmosphereMode,
  BloodlineSpec,
  ChanceRollSpec,
  ChatBubbleSpec,
  ClashDomain,
  ClashSpec,
  CompactScoreboardSpec,
  CutawayPlateSpec,
  DataSlideSpec,
  DeskIntroSpec,
  FlipCalendarSpec,
  FloatingCalloutSpec,
  HairlineStampSpec,
  HeadlineCardSpec,
  MapEventSpec,
  ModelLane,
  OdometerBadgeSpec,
  PaperCardSpec,
  RankBadgeSpec,
  RegionStatesSpec,
  SlamStampSpec,
  SplitCompareSpec,
  VerdictCardSpec,
  YearDialWipeSpec,
  computeFinalAverage,
} from '../types/episode';
import { OverlayVisibilityPlan } from '../utils/overlayPriority';
import { DataSlideOverlay } from './DataSlideOverlay';
import { FlipCalendarBadge } from './FlipCalendarBadge';
import { OdometerBadge } from './OdometerBadge';
import { ArcGaugeOverlay } from './ArcGaugeOverlay';
import { ChatBubbleOverlay } from './ChatBubbleOverlay';
import { DecisionVerdictCard } from './ChanceRollOverlay';
import { SlamStampOverlay } from './SlamStampOverlay';
import { YearDialWipe } from './YearDialWipe';
import { MapEventOverlay } from './MapEventOverlay';
import { FloatingCalloutCard } from './FloatingCalloutCard';
import { PaperCardOverlay } from './PaperCardOverlay';
import { CompactScoreboard } from './CompactScoreboard';
import { CutawayPlateOverlay } from './CutawayPlateOverlay';
import { HeadlineCardOverlay } from './HeadlineCardOverlay';
import { SplitCompareOverlay } from './SplitCompareOverlay';
import { DeskIntroOverlay, DeskIntroStoryMeta } from './DeskIntroOverlay';
import { HairlineStamp } from './HairlineStamp';
import { BorderClashOverlay } from './BorderClashOverlay';
import { BloodlineCard } from './BloodlineCard';
import { RankBadge } from './RankBadge';
import { AtmosphereTint } from './AtmosphereTint';
import { NeonMicroGraphics, UtilityIconKind } from './NeonMicroGraphics';

export interface ShotClockSnapshot {
  progress: number;
  elapsedSec: number;
  durationSec: number;
  clockActive: boolean;
}

export interface ProjectedOverlayState {
  projectPct: ((px: number, py: number, liftY?: number) => { x: number; y: number; visible: boolean }) | null;
  clashPoint: { x: number; y: number; visible: boolean } | null;
}

interface ShotClockOverlayLayerProps {
  subscribeClock: (listener: () => void) => () => void;
  getClockSnapshot: () => ShotClockSnapshot;
  getProjectedOverlay?: () => ProjectedOverlayState;
  overlayPlan: OverlayVisibilityPlan;
  eraLabel: string;
  eraIndex: number;
  isTurnZero: boolean;
  models: ModelLane[];
  activeFactionId?: string | null;
  scriptPlaying: boolean;
  scriptIndex: number;
  activeDataSlide: DataSlideSpec | null;
  activeFlipCalendar: FlipCalendarSpec | null;
  activeOdometer: OdometerBadgeSpec | null;
  activeArcGauge: ArcGaugeSpec | null;
  activeChatBubble: ChatBubbleSpec | null;
  activeChanceRoll: ChanceRollSpec | null;
  activeSlamStamp: SlamStampSpec | null;
  activeDeskIntro: DeskIntroSpec | null;
  activeYearDial: YearDialWipeSpec | null;
  activeMapEvent: MapEventSpec | null;
  activeCallout: FloatingCalloutSpec | null;
  activePaperCard: PaperCardSpec | null;
  activeScoreboard: CompactScoreboardSpec | null;
  activeCutawayPlate: CutawayPlateSpec | null;
  activeHeadlineCard: HeadlineCardSpec | null;
  activeSplitCompare: SplitCompareSpec | null;
  activeHairlineStamp?: HairlineStampSpec | null;
  activeRegionStates?: RegionStatesSpec | null;
  activeClash?: ClashSpec | null;
  activeClashDomain?: ClashDomain;
  activeUtilityIcons?: UtilityIconKind[];
  showGimbalSplit?: boolean;
  activeVerdictCard?: VerdictCardSpec | null;
  activeBloodline?: BloodlineSpec | null;
  activeRankBadge?: RankBadgeSpec | null;
  activeAtmosphere?: AtmosphereMode | null;
  storyMeta?: DeskIntroStoryMeta;
  activeShotScores?: Record<string, number> | null;
  onCloseDataSlide: () => void;
  onClosePaperCard: () => void;
}

/**
 * Isolated clock-locked overlay host. Subscribes directly to the <audio>.currentTime
 * external store so Beat A world-projected HUDs and Beat B opaque dark data stages
 * animate cleanly at 60fps without re-rendering App.tsx.
 */
export function ShotClockOverlayLayer({
  subscribeClock,
  getClockSnapshot,
  getProjectedOverlay,
  overlayPlan,
  eraLabel,
  eraIndex,
  isTurnZero,
  models,
  activeFactionId = null,
  scriptPlaying,
  scriptIndex,
  activeDataSlide,
  activeFlipCalendar,
  activeOdometer,
  activeArcGauge,
  activeChatBubble,
  activeChanceRoll,
  activeSlamStamp,
  activeDeskIntro,
  activeYearDial,
  activeMapEvent,
  activeCallout,
  activePaperCard,
  activeScoreboard,
  activeCutawayPlate,
  activeHeadlineCard,
  activeSplitCompare,
  activeHairlineStamp = null,
  activeClash = null,
  activeUtilityIcons = [],
  activeVerdictCard = null,
  activeBloodline = null,
  activeRankBadge = null,
  activeAtmosphere = null,
  storyMeta,
  activeShotScores = null,
  onCloseDataSlide,
  onClosePaperCard,
}: ShotClockOverlayLayerProps) {
  const clock = useSyncExternalStore(subscribeClock, getClockSnapshot, getClockSnapshot);
  const shotProgress = clock.clockActive ? clock.progress : 1;
  const shotElapsedSec = clock.clockActive ? clock.elapsedSec : 10;
  const dialProgress = clock.clockActive ? clock.progress : 0.5;
  const projected = getProjectedOverlay ? getProjectedOverlay() : null;

  const focusModel =
    (activeFactionId ? models.find((m) => m.id === activeFactionId) : undefined) ?? models[0];
  const focusEra = focusModel?.eras[eraIndex] ?? focusModel?.eras[0];
  const badgePowerNum = Number(activeRankBadge?.power);
  const powerVal = Number.isFinite(badgePowerNum)
    ? badgePowerNum
    : focusEra
      ? Math.round(computeFinalAverage(focusEra))
      : undefined;
  const stabilityVal =
    activeRankBadge && Number.isFinite(activeRankBadge.stability)
      ? activeRankBadge.stability
      : focusEra?.stab;

  return (
    <>
      {overlayPlan.showAtmosphere && activeAtmosphere && (
        <AtmosphereTint
          key={`atmo-${scriptPlaying ? scriptIndex : 'm'}-${activeAtmosphere}`}
          atmosphere={activeAtmosphere}
          shotProgress={shotProgress}
        />
      )}

      {overlayPlan.showClash && activeClash && (
        <BorderClashOverlay
          key={`clash-${scriptPlaying ? scriptIndex : 'm'}-${activeClash.zone ?? activeClash.x}`}
          clash={activeClash}
          projectedPoint={projected?.clashPoint ?? null}
          shotProgress={shotProgress}
        />
      )}

      {overlayPlan.showUtilityIcons && activeUtilityIcons.length > 0 && (
        <NeonMicroGraphics
          key={`neon-${scriptPlaying ? scriptIndex : 'm'}-${activeUtilityIcons.join(',')}`}
          utilityKinds={activeUtilityIcons}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showHairlineStamp && activeHairlineStamp && (
        <HairlineStamp
          key={`hairline-${scriptPlaying ? scriptIndex : 'm'}-${activeHairlineStamp.left}-${activeHairlineStamp.right}`}
          stamp={activeHairlineStamp}
          shotProgress={shotProgress}
        />
      )}

      {overlayPlan.showRankBadge && activeRankBadge && (
        <RankBadge
          key={`rank-${scriptPlaying ? scriptIndex : 'm'}-${activeRankBadge.rank}-${activeRankBadge.power}`}
          rankBadge={activeRankBadge}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showBloodline && activeBloodline && (
        <BloodlineCard
          key={`bloodline-${scriptPlaying ? scriptIndex : 'm'}-${activeBloodline.name}-${activeBloodline.year}`}
          bloodline={activeBloodline}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showCallout && activeCallout && (
        <FloatingCalloutCard
          key={`callout-${scriptPlaying ? scriptIndex : 'm'}-${activeCallout.title}`}
          callout={activeCallout}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showMapEvent && activeMapEvent && (
        <MapEventOverlay
          key={`map-ev-${scriptPlaying ? scriptIndex : 'm'}-${activeMapEvent.events.length}`}
          mapEvent={activeMapEvent}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
          projectPoint={projected?.projectPct ?? null}
        />
      )}

      {overlayPlan.showDataSlide && activeDataSlide && (
        <DataSlideOverlay
          slide={activeDataSlide}
          eraLabel={eraLabel}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
          onClose={onCloseDataSlide}
        />
      )}

      {overlayPlan.showPaperCard && activePaperCard && (
        <PaperCardOverlay
          key={`paper-${scriptPlaying ? scriptIndex : 'm'}-${activePaperCard.title}`}
          card={activePaperCard}
          eraLabel={eraLabel}
          utilityKinds={activeUtilityIcons}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
          onClose={onClosePaperCard}
        />
      )}

      {overlayPlan.showScoreboard && activeScoreboard && (
        <CompactScoreboard
          key={`board-${scriptPlaying ? scriptIndex : 'm'}-${activeScoreboard.title ?? eraIndex}`}
          scoreboard={activeScoreboard}
          models={models}
          eraIndex={eraIndex}
          isTurnZero={isTurnZero}
          scoreOverrides={activeShotScores}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showFlipCalendar && activeFlipCalendar && (
        <FlipCalendarBadge
          key={`cal-${scriptPlaying ? scriptIndex : 'm'}-${activeFlipCalendar.month}-${activeFlipCalendar.year}`}
          calendar={activeFlipCalendar}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showOdometer && activeOdometer && (
        <OdometerBadge
          key={`odo-${scriptPlaying ? scriptIndex : 'm'}-${activeOdometer.label}-${activeOdometer.value}`}
          odometer={{ ...activeOdometer, position: overlayPlan.odometerPosition }}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showArcGauge && activeArcGauge && (
        <ArcGaugeOverlay
          key={`gauge-${scriptPlaying ? scriptIndex : 'm'}-${activeArcGauge.label}-${activeArcGauge.value}`}
          gauge={activeArcGauge}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showChatBubble && activeChatBubble && (
        <ChatBubbleOverlay
          key={`chat-${scriptPlaying ? scriptIndex : 'm'}-${activeChatBubble.prompt}`}
          chat={activeChatBubble}
          eraLabel={eraLabel}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showChanceRoll && (activeVerdictCard || activeChanceRoll) && (
        <DecisionVerdictCard
          key={`verdict-${scriptPlaying ? scriptIndex : 'm'}-${activeVerdictCard?.title ?? activeChanceRoll?.title ?? 'v'}`}
          verdictCard={activeVerdictCard}
          roll={activeChanceRoll}
          eraLabel={eraLabel}
          powerVal={powerVal}
          stabilityVal={stabilityVal}
          utilityKinds={activeUtilityIcons}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showSlamStamp && activeSlamStamp && (
        <SlamStampOverlay
          key={`stamp-${scriptPlaying ? scriptIndex : 'm'}-${activeSlamStamp.text}`}
          stamp={activeSlamStamp}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showHeadlineCard && activeHeadlineCard && (
        <HeadlineCardOverlay
          key={`headline-${scriptPlaying ? scriptIndex : 'm'}-${activeHeadlineCard.headline}`}
          card={activeHeadlineCard}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showCutawayPlate && activeCutawayPlate && (
        <CutawayPlateOverlay
          key={`plate-${scriptPlaying ? scriptIndex : 'm'}-${activeCutawayPlate.imageUrl ?? activeCutawayPlate.plate ?? activeCutawayPlate.captionTag ?? 'p'}`}
          plate={activeCutawayPlate}
          eraLabel={eraLabel}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showSplitCompare && activeSplitCompare && (
        <SplitCompareOverlay
          key={`split-${scriptPlaying ? scriptIndex : 'm'}-${activeSplitCompare.title}`}
          compare={activeSplitCompare}
          eraLabel={eraLabel}
          scoreOverrides={activeShotScores}
          utilityKinds={activeUtilityIcons}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showYearDial && activeYearDial && (
        <YearDialWipe
          key={`dial-${scriptPlaying ? scriptIndex : 'm'}-${activeYearDial.year}-${activeYearDial.title}`}
          year={activeYearDial.year}
          title={activeYearDial.title}
          subtitle={activeYearDial.subtitle}
          color={activeYearDial.color}
          shotProgress={dialProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showDeskIntro && activeDeskIntro?.enabled && (
        <DeskIntroOverlay
          key={`desk-intro-${scriptPlaying ? scriptIndex : 'm'}-${activeDeskIntro.slamTitle ?? 'default'}`}
          spec={activeDeskIntro}
          storyMeta={storyMeta}
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}
    </>
  );
}
