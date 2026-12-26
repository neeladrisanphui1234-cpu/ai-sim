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
import { RegionControlLayer } from './RegionControlLayer';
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

interface ShotClockOverlayLayerProps {
  subscribeClock: (listener: () => void) => () => void;
  getClockSnapshot: () => ShotClockSnapshot;
  overlayPlan: OverlayVisibilityPlan;
  eraLabel: string;
  eraIndex: number;
  isTurnZero: boolean;
  models: ModelLane[];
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
 * external store so only the active 2D overlay re-renders on clock ticks while App.tsx
 * and the 3D WebGL stage avoid React re-render overhead.
 */
export function ShotClockOverlayLayer({
  subscribeClock,
  getClockSnapshot,
  overlayPlan,
  eraLabel,
  eraIndex,
  isTurnZero,
  models,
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
  activeRegionStates = null,
  activeClash = null,
  activeClashDomain = 'land',
  activeUtilityIcons = [],
  showGimbalSplit = false,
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

  return (
    <>
      {overlayPlan.showAtmosphere && activeAtmosphere && (
        <AtmosphereTint
          key={`atmo-${scriptPlaying ? scriptIndex : 'm'}-${activeAtmosphere}`}
          atmosphere={activeAtmosphere}
          shotProgress={shotProgress}
        />
      )}

      {overlayPlan.showRegionStates && activeRegionStates && (
        <RegionControlLayer
          key={`reg-${scriptPlaying ? scriptIndex : 'm'}-${Object.keys(activeRegionStates).length}`}
          regionStates={activeRegionStates}
          models={models}
          shotProgress={shotProgress}
        />
      )}

      {overlayPlan.showClash && activeClash && (
        <BorderClashOverlay
          key={`clash-${scriptPlaying ? scriptIndex : 'm'}-${activeClash.zone ?? activeClash.x}`}
          clash={activeClash}
          shotProgress={shotProgress}
        />
      )}

      {!overlayPlan.isFullTakeover &&
        (activeUtilityIcons.length > 0 || showGimbalSplit || (overlayPlan.showClash && Boolean(activeClash))) && (
          <NeonMicroGraphics
            key={`neon-${scriptPlaying ? scriptIndex : 'm'}-${activeClashDomain}-${activeUtilityIcons.join(',')}-${showGimbalSplit ? '1' : '0'}`}
            utilityKinds={activeUtilityIcons}
            showGimbalSplit={showGimbalSplit}
            clash={overlayPlan.showClash ? activeClash : null}
            clashDomain={activeClashDomain}
            shotProgress={shotProgress}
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
          shotProgress={shotProgress}
          shotElapsedSec={shotElapsedSec}
        />
      )}

      {overlayPlan.showChanceRoll && (activeVerdictCard || activeChanceRoll) && (
        <DecisionVerdictCard
          key={`verdict-${scriptPlaying ? scriptIndex : 'm'}-${activeVerdictCard?.title ?? activeChanceRoll?.title ?? 'v'}`}
          verdictCard={activeVerdictCard}
          roll={activeChanceRoll}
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
