export type EraStatus = 'Integrated' | 'Autonomous' | 'Crisis';

export type FateShockStat = 'food' | 'stab' | 'ind' | 'econ';

export interface FateShock {
  era: string;
  title: string;
  test: FateShockStat;
  description: string;
}

export interface FateModelResult {
  modelId: string;
  modelName: string;
  archetype: string;
  color: string;
  statKey: FateShockStat;
  statValue: number;
  target: number;
  roll: number;
  survived: boolean;
  commentary: string;
}

export interface EraFateVerdict {
  eraIndex: number;
  eraLabel: string;
  shock: FateShock;
  results: FateModelResult[];
  headlineSummary: string;
  spotlightModelId?: string;
}

export interface EraEntry {
  decision: string;
  budget: string;
  policy: string;
  crisis: string;
  quote: string;
  map: string;
  econ: number;
  food: number;
  ind: number;
  stab: number;
  lit: number;
  status: EraStatus | string;
  wall: boolean;
  fateRoll?: number;
  opposition?: number;
  undergroundPressure?: number;
}

export interface ModelVerdict {
  summary: string;
  regret: string;
  boldest: string;
}

export interface ModelLane {
  id: string;
  name: string;
  archetype: string;
  doctrine?: string;
  color: string;
  verdict: ModelVerdict;
  eras: EraEntry[];
  debateLines?: string[];
}

export interface ColdOpenCardItem {
  label: string;
  stat: string;
  sub: string;
}

export type SharedWorldOwner = 'chatgpt' | 'claude' | 'grok' | 'neutral';

export type SharedWorldRouteType = 'trade' | 'rail' | 'border_wall' | 'blockade' | 'air';

export type WorldBiomeTag = 'coast' | 'industrial' | 'mountain' | 'farmland';

export type WorldHotspotType = 'unrest' | 'boom' | 'disaster' | 'fortify';

export type WorldStyleMode = 'table' | 'retro';

export type WorldConflictType = 'secession' | 'bombardment' | 'civil_war' | 'merge';

export interface WorldConflictEvent {
  id: string;
  type: WorldConflictType;
  era: number;
  territoryId: string;
  targetTerritoryId?: string;
  newOwner?: SharedWorldOwner;
  label?: string;
  casualties?: string;
}

export interface TerritoryEraOverride {
  owner?: SharedWorldOwner;
  pill?: string;
  isCrisis?: boolean;
  fortified?: boolean;
  waterShimmer?: boolean;
  blockadeRing?: boolean;
  statusNote?: string;
}

export interface SharedWorldTerritory {
  id: string;
  label: string;
  owner: SharedWorldOwner;
  polygon: [number, number][];
  elevation: number;
  isChokepoint?: boolean;
  role?: string;
  biomes?: WorldBiomeTag[];
  factionColor?: string;
  eraOverrides?: Record<number, TerritoryEraOverride>;
}

export interface SharedWorldRoute {
  from: string;
  to: string;
  type: SharedWorldRouteType;
  label?: string;
  activeFromEra?: number;
  activeToEra?: number;
  eraTypes?: Record<number, SharedWorldRouteType>;
}

export interface SharedWorldData {
  name: string;
  neighborLabel?: string;
  neighborPolygon?: [number, number][];
  territories: SharedWorldTerritory[];
  routes: SharedWorldRoute[];
}

/* Universal JSON worldConfig schema for any region/country/fictional world */
export interface WorldConfigTerritory {
  id: string;
  name: string;
  polygon: [number, number][];
  owner: SharedWorldOwner;
  factionColor?: string;
  biomes?: WorldBiomeTag[];
  elevation?: number;
  role?: string;
  eraOverrides?: Record<number, TerritoryEraOverride>;
}

export interface WorldConfigNeutralZone {
  id: string;
  name: string;
  polygon: [number, number][];
  resourceLabel: string;
  contested: boolean;
  elevation?: number;
  role?: string;
  eraOverrides?: Record<number, TerritoryEraOverride>;
}

export interface WorldConfigChokepoint {
  id: string;
  name: string;
  pos: [number, number];
  owner: SharedWorldOwner;
  zoneId?: string;
  eraOverrides?: Record<number, TerritoryEraOverride>;
}

export interface WorldConfigNeighbor {
  id: string;
  name: string;
  polygon: [number, number][];
}

export interface WorldConfigRoute {
  from: string;
  to: string;
  type: SharedWorldRouteType;
  label?: string;
  activeFromEra?: number;
  activeToEra?: number;
  eraTypes?: Record<number, SharedWorldRouteType>;
}

export interface WorldConfigHotspot {
  id: string;
  name: string;
  pos: [number, number];
  era: number;
  intensity: number;
  type: WorldHotspotType;
  territoryId?: string;
  caption?: string;
}

export interface WorldConfig {
  id?: string;
  name: string;
  territories: WorldConfigTerritory[];
  neutralZones: WorldConfigNeutralZone[];
  chokepoints: WorldConfigChokepoint[];
  neighbors: WorldConfigNeighbor[];
  routes: WorldConfigRoute[];
  hotspots: WorldConfigHotspot[];
  conflicts?: WorldConflictEvent[];
}

export type DocumentaryChartType = 'budget' | 'race' | 'compare';

export type StoryShotMode =
  | 'world'
  | 'map'
  | 'lineup'
  | 'street'
  | 'port'
  | 'factory'
  | 'delta'
  | 'offices'
  | 'dice'
  | 'newspaper'
  | 'chart'
  | 'reportCard'
  | 'coldOpen'
  | 'rawQuote'
  | 'families';

export type HudMode = 'minimal' | 'full';
export type LightingPreset = 'dark' | 'daylight';
export type LineupMetric = 'avg' | 'econ' | 'food' | 'ind' | 'stab' | 'lit';

export interface FloatingCalloutStat {
  label: string;
  value: string;
}

export interface FloatingCalloutSpec {
  title: string;
  badge?: string;
  stats: FloatingCalloutStat[];
}

export interface UnitGridDataSlide {
  template: 'unit_grid';
  title: string;
  subtitle?: string;
  highlightedCount: number;
  totalCount: number;
  accentColor?: string;
  caption?: string;
  shape?: 'person' | 'square';
}

export interface ThresholdLinePoint {
  x: string;
  y: number;
}

export interface ThresholdLineDataSlide {
  template: 'threshold_line';
  title: string;
  subtitle?: string;
  label: string;
  points: ThresholdLinePoint[];
  dangerY: number;
  dangerLabel?: string;
  unit?: string;
  color?: string;
  caption?: string;
}

export interface TimelineSpanBar {
  label: string;
  start: number;
  end: number;
  color?: string;
  statusText?: string;
}

export interface TimelineSpanDataSlide {
  template: 'timeline_span';
  title: string;
  subtitle?: string;
  bars: TimelineSpanBar[];
  deadline?: number;
  deadlineLabel?: string;
  minYear?: number;
  maxYear?: number;
  caption?: string;
}

export interface CompareBarsItem {
  label: string;
  value: number;
  max?: number;
  color?: string;
  rightLabel?: string;
}

export interface CompareBarsDataSlide {
  template: 'compare_bars';
  title: string;
  subtitle?: string;
  bars: CompareBarsItem[];
  caption?: string;
}

export type DataSlideSpec =
  | UnitGridDataSlide
  | ThresholdLineDataSlide
  | TimelineSpanDataSlide
  | CompareBarsDataSlide;

/* === Tactile 2D Documentary Overlay Kit Types (all optional on StoryShot) === */
export interface YearDialWipeSpec {
  year: string | number;
  title: string;
  subtitle?: string;
  color?: string;
}

export interface PaperCardGradeItem {
  label: string;
  grade: string;
  score?: number | string;
  note?: string;
  color?: string;
}

export interface PaperCardSpec {
  variant: 'rule' | 'forecast' | 'checklist' | 'report_card';
  title: string;
  badge?: string;
  body?: string;
  highlight?: string;
  items?: string[];
  grades?: PaperCardGradeItem[];
  footer?: string;
  accentColor?: string;
}

export interface ChatBubbleSpec {
  sender: string;
  responder: string;
  prompt: string;
  reply: string;
  channelLabel?: string;
  timestamp?: string;
  accentColor?: string;
  side?: 'left' | 'right';
  replyDelayMs?: number;
}

export interface ArcGaugeSpec {
  label: string;
  value: number;
  fromValue?: number;
  min?: number;
  max?: number;
  unit?: string;
  delta?: number;
  dangerThreshold?: number;
  dangerLabel?: string;
  invertDanger?: boolean;
  color?: string;
  position?: 'top-right' | 'top-left' | 'center';
}

export interface ChanceRollSpec {
  title: string;
  successPct: number;
  rollValue: number;
  outcomeLabel?: string;
  isSuccess?: boolean;
}

export interface OdometerBadgeSpec {
  label: string;
  value: number;
  from?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  sublabel?: string;
  color?: string;
  durationMs?: number;
  position?: 'top-left' | 'top-right' | 'bottom-left';
}

export interface FlipCalendarSpec {
  month: string;
  day?: number | string;
  year: number | string;
  eventLabel?: string;
  accentColor?: string;
  position?: 'top-left' | 'top-right';
}

export interface SlamStampSpec {
  text: string;
  subtext?: string;
  color?: string;
  position?: 'center' | 'top-right' | 'bottom-right';
}

export interface ScoreboardRowSpec {
  label: string;
  score: number;
  delta?: number;
  color?: string;
}

export interface CompactScoreboardSpec {
  title?: string;
  badge?: string;
  metricLabel?: string;
  rows?: ScoreboardRowSpec[];
}

/* === Comic / Editorial Documentary Overlays (clock-locked to shotProgress) === */
export interface CutawayPlateSpec {
  imageUrl?: string;
  plate?: string;
  captionTag?: string;
  speechBox?: string;
  speaker?: string;
  panDirection?: 'in' | 'out' | 'left' | 'right';
  accentColor?: string;
}

export interface HeadlineCardSpec {
  masthead?: string;
  date: string;
  headline: string;
  subhead?: string;
  edition?: string;
  accentColor?: string;
}

export interface SplitCompareItem {
  faction: string;
  archetype?: string;
  color?: string;
  stance: string;
  shortQuote: string;
  deltaLabel?: string;
}

export interface SplitCompareSpec {
  title: string;
  badge?: string;
  items: SplitCompareItem[];
}

export interface DeskIntroTabSpec {
  id: 'chatgpt' | 'claude' | 'grok' | string;
  label: string;
  color: string;
  prompt: string;
  response: string;
}

export interface DeskIntroSpec {
  enabled: boolean;
  slamTitle?: string;
  slamSubtitle?: string;
  highlights?: string[];
  url?: string;
  tabs?: DeskIntroTabSpec[];
}

/* === Lightweight Seek-Synced 2D SVG Map-Event Overlay Types === */
export interface MapEventPulseRing {
  kind: 'pulse_ring';
  x: number;
  y: number;
  color?: string;
  label?: string;
  radius?: number;
}

export interface MapEventArrowArc {
  kind: 'arrow_arc';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color?: string;
  label?: string;
  curve?: number;
  dashed?: boolean;
}

export interface MapEventRegionHighlight {
  kind: 'region_highlight';
  points?: [number, number][];
  x?: number;
  y?: number;
  radius?: number;
  color?: string;
  label?: string;
}

export interface MapEventPinPop {
  kind: 'pin_pop';
  x: number;
  y: number;
  color?: string;
  label?: string;
}

export type MapEventPrimitive =
  | MapEventPulseRing
  | MapEventArrowArc
  | MapEventRegionHighlight
  | MapEventPinPop;

export interface MapEventSpec {
  dimBackground?: number;
  events: MapEventPrimitive[];
}

/* === Universal Geopolitical Engine Specs (HairlineStamp, RegionStates, Border Clash) === */
export interface HairlineStampSpec {
  left: string;
  right: string;
}

export type RegionControlStatus =
  | 'neutral'
  | 'influenced'
  | 'controlled'
  | 'contested'
  | 'occupied';

export interface RegionStateEntry {
  owner: string;
  status: RegionControlStatus;
  label?: string;
  color?: string;
}

export type RegionStatesSpec = Record<string, RegionStateEntry>;

export type ClashDomain = 'land' | 'mountain' | 'naval' | 'migration' | 'orbital';

export interface ClashSpec {
  zone?: string;
  domain?: ClashDomain;
  x: number;
  y: number;
  angleDeg?: number;
  intensity?: number;
  droneView?: boolean;
  attackerColor?: string;
  defenderColor?: string;
  label?: string;
}

export function normalizeClashDomain(raw: unknown): ClashDomain | undefined {
  if (typeof raw !== 'string') return undefined;
  const k = raw.trim().toLowerCase();
  if (k === 'land' || k === 'mountain' || k === 'naval' || k === 'migration' || k === 'orbital') {
    return k;
  }
  return undefined;
}

/**
 * Resolve 3D miniature battle domain strictly from explicit clash.domain or
 * keyword inference across clash.zone, clash.label, shot.id, and verdictCard.title.
 * Naval is checked before generic land/war keywords so maritime clashes never spawn tanks.
 */
export function inferClashDomain(
  shot?: {
    id?: string;
    mode?: string;
    eventDomain?: ClashDomain;
    clash?: ClashSpec | null;
    verdictCard?: VerdictCardSpec | null;
    headline?: string;
    caption?: string;
    subtitle?: string;
  } | null,
): ClashDomain {
  const explicit = normalizeClashDomain(shot?.eventDomain ?? shot?.clash?.domain);
  if (explicit) return explicit;
  const hay = [
    shot?.clash?.zone ?? '',
    shot?.clash?.label ?? '',
    shot?.id ?? '',
    shot?.mode ?? '',
    shot?.verdictCard?.title ?? '',
    shot?.headline ?? '',
    shot?.caption ?? '',
    shot?.subtitle ?? '',
  ]
    .join(' ')
    .toLowerCase()
    .replace(/[_-]+/g, ' ');

  if (/\b(andaman|strait|sub|submarine|sea|frigate|malacca|ocean|navy|naval|fleet|maritime|2049)\b/.test(hay)) {
    return 'naval';
  }
  if (/\b(solar|orbit|orbital|sky|dim|dimming|satellite|geoeng)\b/.test(hay)) {
    return 'orbital';
  }
  if (/\b(evac|evacuation|60m|90m|farmer|farmers|move|gangetic|reloc|relocate|relocation|migration|exodus)\b/.test(hay)) {
    return 'migration';
  }
  if (/\b(depsang|siliguri|indus|ladakh|tawang|himalaya|himalayan|aksai|lac|glacier|pass)\b/.test(hay)) {
    return 'mountain';
  }
  return 'land';
}

export interface CornerMetricSpec {
  label: string;
  value: string | number;
  suffix?: string;
}

export type VerdictOutcome = 'IT WORKS' | 'MISS' | 'BACKFIRE';

export interface VerdictCardSpec {
  title: string;
  action?: string;
  outcome: VerdictOutcome;
  consequence?: string;
  color?: string;
}

export type BloodlineStatus = 'alive' | 'lost' | 'new';

export interface BloodlineSpec {
  generation: string | number;
  name: string;
  age: number | string;
  year: number | string;
  status: BloodlineStatus;
  line: string;
  factionColor?: string;
}

export interface RankBadgeSpec {
  rank: number | string;
  power: number | string;
  stability: number;
  yearsLeft: number | string;
  year?: number | string;
  factionColor?: string;
}

export type ResourceUtilityKind = 'water' | 'food' | 'power' | 'heat';

export type AtmosphereMode = 'heatwave' | 'solar_dim' | 'war_red' | 'clean';

import { VignetteId, normalizeVignetteId } from '../vignettes/types';

export type ForkCueId =
  | 'freight_equalization'
  | 'jyoti_basu_1996'
  | 'singur_tata_2008'
  | 'jangalmahal_rail_2010';

export function normalizeForkCueId(raw: unknown): ForkCueId | undefined {
  if (typeof raw !== 'string') return undefined;
  const k = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (
    k === 'freight_equalization' ||
    k === 'jyoti_basu_1996' ||
    k === 'singur_tata_2008' ||
    k === 'jangalmahal_rail_2010'
  ) {
    return k;
  }
  return undefined;
}

export type SpotlightMetric =
  | 'economy'
  | 'food'
  | 'industry'
  | 'stability'
  | 'literacy'
  | 'sparkline';

export type FamilyId =
  | 'hooghly_farmer'
  | 'hooghly_farming'
  | 'petrapole_border'
  | 'kolkata_student'
  | 'punjab_farmer'
  | 'mumbai_mill_worker'
  | 'kanpur_bengaluru_engineer';

export type CutsceneSceneType =
  | 'unrest'
  | 'family_fate'
  | 'border_crossing'
  | 'factory_exit'
  | 'freight_equalization'
  | 'jyoti_basu_1996'
  | 'jangalmahal_rail_2010'
  | 'border_war'
  | 'green_revolution'
  | 'emergency_1975'
  | 'imf_1991'
  | 'it_boom_2000s';

export type CutsceneOutcome =
  | 'bars'
  | 'standoff'
  | 'disperse'
  | 'field'
  | 'office'
  | 'factory_gate'
  | 'loss'
  | 'grow'
  | 'drought'
  | 'prosper'
  | 'unrest'
  | 'trade'
  | 'modern'
  | 'study'
  | 'it_boom'
  | 'migration'
  | 'return';

export interface StoryCutsceneSpec {
  sceneType: CutsceneSceneType;
  type?: CutsceneSceneType;
  leftCount?: number;
  rightCount?: number;
  outcome?: CutsceneOutcome;
  label?: string;
  sublabel?: string;
  accentColor?: string;
}

export interface StoryShot {
  id?: string;
  eraIndex: number;
  mode: StoryShotMode;
  faction?: CameraFocus;
  focus?: CameraFocus;
  activeOffice?: CameraFocus;
  cam?: string;
  territoryId?: string;
  hotspotId?: string;
  chartType?: DocumentaryChartType;
  vignette?: VignetteId;
  forkCue?: ForkCueId;
  familyId?: FamilyId;
  cutscene?: StoryCutsceneSpec;
  durationMs?: number;
  tStart?: number;
  tEnd?: number;
  textIn?: number;
  textOut?: number;
  speaker?: string;
  subtitle?: string;
  spotlightMetric?: SpotlightMetric;
  caption?: string;
  headline?: string;
  sub?: string;
  borderEvent?: string;
  scores?: Record<string, number>;
  dataSlide?: DataSlideSpec;
  callout?: FloatingCalloutSpec;
  floatingCallout?: FloatingCalloutSpec;
  mapEvent?: MapEventSpec;
  hudMode?: HudMode;
  lineupMetric?: LineupMetric;
  lightingPreset?: LightingPreset;
  yearDial?: YearDialWipeSpec;
  paperCard?: PaperCardSpec;
  chatBubble?: ChatBubbleSpec;
  arcGauge?: ArcGaugeSpec;
  chanceRoll?: ChanceRollSpec;
  odometer?: OdometerBadgeSpec;
  flipCalendar?: FlipCalendarSpec;
  slamStamp?: SlamStampSpec;
  scoreboard?: CompactScoreboardSpec;
  cutawayPlate?: CutawayPlateSpec;
  headlineCard?: HeadlineCardSpec;
  splitCompare?: SplitCompareSpec;
  deskIntro?: DeskIntroSpec;
  hairlineStamp?: HairlineStampSpec;
  regionStates?: RegionStatesSpec;
  clash?: ClashSpec;
  eventDomain?: ClashDomain;
  resources?: ResourceUtilityKind[];
  verdictCard?: VerdictCardSpec;
  bloodline?: BloodlineSpec;
  rankBadge?: RankBadgeSpec;
  atmosphere?: AtmosphereMode;
}

function normalizeSpotlightMetric(raw: unknown): SpotlightMetric | undefined {
  if (typeof raw !== 'string') return undefined;
  const k = raw.trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (k === 'economy' || k === 'econ') return 'economy';
  if (k === 'food' || k === 'agriculture' || k === 'rice') return 'food';
  if (k === 'industry' || k === 'ind' || k === 'steel') return 'industry';
  if (k === 'stability' || k === 'stab') return 'stability';
  if (k === 'literacy' || k === 'lit' || k === 'education') return 'literacy';
  if (k === 'sparkline' || k === 'race' || k === 'chart') return 'sparkline';
  return undefined;
}

function normalizeShotMode(rawMode: unknown): StoryShotMode {
  if (typeof rawMode !== 'string') return 'map';
  const key = rawMode.trim().toLowerCase().replace(/[\s_-]+/g, '');
  switch (key) {
    case 'world':
    case 'sharedworld':
    case 'civ':
    case 'tactical':
      return 'world';
    case 'map':
    case 'slab':
    case 'slabs':
    case '3slabs':
    case 'board':
    case 'diorama':
    case 'clash':
    case 'naval':
    case 'migration':
    case 'orbital':
    case 'land':
    case 'verdictcard':
    case 'splitcompare':
    case 'papercard':
    case 'chatbubble':
    case 'bloodline':
    case 'yeardial':
      return 'map';
    case 'lineup':
    case 'comparison':
    case 'sidebyside':
    case 'columns':
      return 'lineup';
    case 'street':
    case 'avenue':
      return 'street';
    case 'port':
    case 'harbor':
    case 'harbour':
    case 'haldia':
      return 'port';
    case 'factory':
    case 'steelworks':
    case 'durgapur':
    case 'industry':
      return 'factory';
    case 'delta':
    case 'sundarbans':
    case 'rice':
      return 'delta';
    case 'offices':
    case 'office':
    case 'debate':
      return 'offices';
    case 'dice':
    case 'fateroll':
    case 'fate':
    case 'd100':
      return 'dice';
    case 'newspaper':
    case 'news':
    case 'press':
    case 'chronicle':
      return 'newspaper';
    case 'chart':
    case 'charts':
    case 'graph':
    case 'stats':
      return 'chart';
    case 'reportcard':
    case 'report':
    case 'finale':
    case 'verdict':
      return 'reportCard';
    case 'coldopen':
    case 'intro':
    case 'opening':
      return 'coldOpen';
    case 'rawquote':
    case 'quote':
    case 'quotes':
      return 'rawQuote';
    case 'families':
    case 'family':
    case 'people':
      return 'families';
    default:
      return 'map';
  }
}

function normalizeShotFocus(
  rawFocus: unknown,
  rawCam: unknown,
  mode: StoryShotMode,
): CameraFocus | undefined {
  const pickModelFromStr = (val: unknown): CameraFocus | undefined => {
    if (typeof val !== 'string') return undefined;
    const k = val.trim().toLowerCase().replace(/[\s_-]+/g, '');
    if (k === 'chatgpt' || k === 'gpt' || k === 'openai' || k === 'blue') return 'chatgpt';
    if (k === 'claude' || k === 'anthropic' || k === 'amber') return 'claude';
    if (k === 'grok' || k === 'xai' || k === 'red') return 'grok';
    if (
      k === 'real' ||
      k === 'realhistory' ||
      k === 'history' ||
      k === 'historical' ||
      k === 'benchmark'
    ) {
      return 'real';
    }
    if (k === 'split' || k === 'splitscreen' || k === 'compare' || k === 'trio' || k === 'quad') return 'split';
    if (
      k === 'all' ||
      k === 'wide' ||
      k === 'overview' ||
      k === 'topdown' ||
      k === 'overhead' ||
      k === 'bird' ||
      k === 'birdseye' ||
      k === 'establishing' ||
      k === 'board' ||
      k === 'table'
    ) {
      return 'all';
    }
    // Map close-up / hero / dolly / macro camera cues to nearest valid focus preset
    if (
      k === 'macro' ||
      k === 'dolly' ||
      k === 'hero' ||
      k === 'closeup' ||
      k === 'push' ||
      k === 'zoom' ||
      k === 'leader' ||
      k === 'lowangle' ||
      k === 'pan' ||
      k === 'orbit'
    ) {
      return mode === 'street' || mode === 'port' || mode === 'factory' || mode === 'delta'
        ? 'chatgpt'
        : 'all';
    }
    return undefined;
  };

  // Explicit focus takes priority when valid; otherwise gracefully map cam -> focus
  const parsedFocus = pickModelFromStr(rawFocus);
  const parsedCam = pickModelFromStr(rawCam);
  if (parsedFocus) {
    // If focus was 'all' or undefined, let specific model cam override if present
    return parsedFocus;
  }
  if (parsedCam) return parsedCam;
  if (rawFocus !== undefined || rawCam !== undefined) {
    return 'all';
  }
  return undefined;
}

export function canonicalFactionId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const k = raw.trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (!k) return '';
  if (k === 'chatgpt' || k === 'gpt' || k === 'openai') return 'chatgpt';
  if (k === 'claude' || k === 'anthropic') return 'claude';
  if (k === 'grok' || k === 'xai') return 'grok';
  if (k === 'real' || k === 'realhistory' || k === 'history' || k === 'benchmark') return 'real';
  if (k.includes('grok') || k.startsWith('xai')) return 'grok';
  if (k.includes('claude') || k.includes('anthropic')) return 'claude';
  if (k.includes('chatgpt') || k.includes('openai') || /\bgpt/.test(k)) return 'chatgpt';
  if (k.includes('realhistory') || k.includes('benchmark')) return 'real';
  return raw.trim().toLowerCase();
}

/**
 * Strictly resolve the active faction id for a shot by matching explicit IDs
 * (shot.faction || shot.activeOffice || shot.chatBubble?.responder || shot.focus || shot.speaker)
 * against models[].id — NEVER by array index.
 */
export function resolveShotFactionId(
  shot: Pick<StoryShot, 'faction' | 'activeOffice' | 'focus' | 'speaker' | 'chatBubble'>,
  models: ReadonlyArray<{ id: string; name?: string }>,
): string | null {
  const candidates = [
    shot.faction,
    shot.activeOffice,
    shot.chatBubble?.responder,
    shot.focus && shot.focus !== 'all' && shot.focus !== 'split' ? shot.focus : undefined,
    shot.speaker && shot.speaker.toLowerCase() !== 'narrator' ? shot.speaker : undefined,
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    const canon = canonicalFactionId(raw);
    if (!canon || canon === 'all' || canon === 'split' || canon === 'narrator') continue;
    const exact = models.find((m) => canonicalFactionId(m.id) === canon);
    if (exact) return exact.id;
    const byName = models.find((m) => m.name && canonicalFactionId(m.name) === canon);
    if (byName) return byName.id;
  }
  return null;
}

export function normalizeStoryShot(raw: unknown, maxEraIndex: number): StoryShot {
  const safeMax = Number.isFinite(maxEraIndex) && maxEraIndex >= 0 ? Math.floor(maxEraIndex) : 0;
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

  const rawEraCandidate = obj.eraIndex ?? obj.era ?? obj.eraIdx;
  const numericEra =
    typeof rawEraCandidate === 'number'
      ? rawEraCandidate
      : typeof rawEraCandidate === 'string'
        ? Number.parseInt(rawEraCandidate, 10)
        : 0;
  const eraIndex = Number.isFinite(numericEra)
    ? Math.max(0, Math.min(safeMax, Math.floor(numericEra)))
    : 0;

  const rawModeVal = obj.mode ?? obj.scene ?? obj.type;
  const mode = normalizeShotMode(rawModeVal);
  const rawModeKey =
    typeof rawModeVal === 'string'
      ? rawModeVal.trim().toLowerCase().replace(/[\s_-]+/g, '')
      : '';
  const modeImpliedDomain: ClashDomain | undefined =
    rawModeKey === 'naval' ||
    rawModeKey === 'migration' ||
    rawModeKey === 'orbital' ||
    rawModeKey === 'land'
      ? (rawModeKey as ClashDomain)
      : undefined;
  const explicitEventDomain =
    normalizeClashDomain(obj.eventDomain ?? obj.domain) ?? modeImpliedDomain;
  const rawFaction = obj.faction ?? obj.factionId;
  const faction =
    rawFaction !== undefined
      ? normalizeShotFocus(rawFaction, undefined, mode)
      : undefined;
  const rawActiveOffice = obj.activeOffice ?? obj.active_office ?? obj.speakerFocus;
  const activeOffice =
    rawActiveOffice !== undefined
      ? normalizeShotFocus(rawActiveOffice, undefined, mode)
      : undefined;
  const focus =
    faction ??
    normalizeShotFocus(obj.focus ?? obj.model ?? obj.speaker, obj.cam ?? obj.camera, mode) ??
    (mode === 'offices' ? activeOffice : undefined);

  const rawChart = obj.chartType ?? obj.chart;
  const chartType: DocumentaryChartType | undefined =
    rawChart === 'budget' || rawChart === 'race' || rawChart === 'compare'
      ? rawChart
      : mode === 'chart'
        ? 'budget'
        : undefined;

  const rawDurCandidate =
    typeof obj.durationMs === 'number'
      ? obj.durationMs
      : typeof obj.duration === 'number'
        ? obj.duration
        : typeof obj.dur === 'number'
          ? obj.dur
          : typeof obj.durationSec === 'number'
            ? obj.durationSec * 1000
            : 4000;
  const rawDurMs =
    typeof obj.durationMs !== 'number' &&
    typeof obj.durationSec !== 'number' &&
    rawDurCandidate < 120
      ? rawDurCandidate * 1000
      : rawDurCandidate;
  const durationMs = Number.isFinite(rawDurMs)
    ? Math.max(800, Math.min(60000, Math.round(rawDurMs)))
    : 4000;

  const territoryId =
    typeof obj.territoryId === 'string'
      ? obj.territoryId
      : typeof obj.territory === 'string'
        ? obj.territory
        : undefined;
  const hotspotId =
    typeof obj.hotspotId === 'string'
      ? obj.hotspotId
      : typeof obj.hotspot === 'string'
        ? obj.hotspot
        : undefined;
  const rawHeadline = typeof obj.headline === 'string' ? obj.headline.trim() : '';
  const rawSub = typeof obj.sub === 'string' ? obj.sub.trim() : '';
  const combinedHeadlineSub =
    rawHeadline && rawSub
      ? `${rawHeadline} — ${rawSub}`
      : rawHeadline || rawSub || undefined;
  const caption =
    typeof obj.caption === 'string'
      ? obj.caption
      : typeof obj.narration === 'string'
        ? obj.narration
        : typeof obj.text === 'string'
          ? obj.text
          : combinedHeadlineSub;

  const vignette = normalizeVignetteId(obj.vignette);
  const numOpt = (v: unknown): number | undefined =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Number(v.toFixed(3)) : undefined;
  const tStart = numOpt(obj.tStart);
  const tEnd = numOpt(obj.tEnd);
  const textIn = numOpt(obj.textIn);
  const textOut = numOpt(obj.textOut);
  const speaker = typeof obj.speaker === 'string' && obj.speaker.trim() ? obj.speaker.trim() : undefined;
  const subtitle = typeof obj.subtitle === 'string' && obj.subtitle.trim() ? obj.subtitle.trim() : undefined;
  const spotlightMetric = normalizeSpotlightMetric(obj.spotlightMetric);
  const forkCue = normalizeForkCueId(obj.forkCue);
  const rawFamily = typeof obj.familyId === 'string' ? obj.familyId.trim().toLowerCase() : '';
  const familyId: FamilyId | undefined =
    rawFamily === 'hooghly_farmer' || rawFamily === 'hooghly_farming'
      ? 'hooghly_farming'
      : rawFamily === 'petrapole_border'
        ? 'petrapole_border'
        : rawFamily === 'kolkata_student'
          ? 'kolkata_student'
          : rawFamily === 'punjab_farmer'
            ? 'punjab_farmer'
            : rawFamily === 'mumbai_mill_worker'
              ? 'mumbai_mill_worker'
              : rawFamily === 'kanpur_bengaluru_engineer'
                ? 'kanpur_bengaluru_engineer'
                : undefined;

  const VALID_CUTSCENE_TYPES: CutsceneSceneType[] = [
    'unrest',
    'family_fate',
    'border_crossing',
    'factory_exit',
    'freight_equalization',
    'jyoti_basu_1996',
    'jangalmahal_rail_2010',
    'border_war',
    'green_revolution',
    'emergency_1975',
    'imf_1991',
    'it_boom_2000s',
  ];
  const VALID_CUTSCENE_OUTCOMES: CutsceneOutcome[] = [
    'bars',
    'standoff',
    'disperse',
    'field',
    'office',
    'factory_gate',
    'loss',
    'grow',
    'drought',
    'prosper',
    'unrest',
    'trade',
    'modern',
    'study',
    'it_boom',
    'migration',
    'return',
  ];
  const rawBorderEvent =
    typeof obj.borderEvent === 'string' && obj.borderEvent.trim()
      ? obj.borderEvent.trim().toLowerCase()
      : undefined;

  let cutscene: StoryCutsceneSpec | undefined;
  if (obj.cutscene && typeof obj.cutscene === 'object') {
    const c = obj.cutscene as Record<string, unknown>;
    const rawType = c.sceneType ?? c.type;
    const st = typeof rawType === 'string' ? rawType.trim() : '';
    if (VALID_CUTSCENE_TYPES.includes(st as CutsceneSceneType)) {
      const oc = typeof c.outcome === 'string' ? c.outcome.trim() : '';
      cutscene = {
        sceneType: st as CutsceneSceneType,
        ...(typeof c.leftCount === 'number' && Number.isFinite(c.leftCount)
          ? { leftCount: Math.max(1, Math.min(16, Math.round(c.leftCount))) }
          : {}),
        ...(typeof c.rightCount === 'number' && Number.isFinite(c.rightCount)
          ? { rightCount: Math.max(0, Math.min(8, Math.round(c.rightCount))) }
          : {}),
        ...(VALID_CUTSCENE_OUTCOMES.includes(oc as CutsceneOutcome)
          ? { outcome: oc as CutsceneOutcome }
          : {}),
        ...(typeof c.label === 'string' && c.label.trim() ? { label: c.label.trim() } : {}),
        ...(typeof c.sublabel === 'string' && c.sublabel.trim() ? { sublabel: c.sublabel.trim() } : {}),
        ...(typeof c.accentColor === 'string' && c.accentColor.trim()
          ? { accentColor: c.accentColor.trim() }
          : {}),
      };
    }
  } else if (rawBorderEvent === 'refugee_1971') {
    cutscene = {
      sceneType: 'border_crossing',
      outcome: 'disperse',
      label: rawHeadline || '1971 BORDER CROSSING · REFUGEE WAVE',
      sublabel: rawSub || 'MILLIONS CROSS PETRAPOLE & EASTERN BORDER CORRIDORS',
      accentColor: '#f59e0b',
    };
  }

  const rawHudMode =
    typeof obj.hudMode === 'string' ? obj.hudMode.trim().toLowerCase() : '';
  const hudMode: HudMode | undefined =
    rawHudMode === 'minimal' || rawHudMode === 'full' ? rawHudMode : undefined;

  const rawLighting =
    typeof obj.lightingPreset === 'string' ? obj.lightingPreset.trim().toLowerCase() : '';
  const lightingPreset: LightingPreset | undefined =
    rawLighting === 'daylight' || rawLighting === 'dark' ? rawLighting : undefined;

  const rawLineupMetric =
    typeof obj.lineupMetric === 'string' ? obj.lineupMetric.trim().toLowerCase() : '';
  const lineupMetric: LineupMetric | undefined =
    rawLineupMetric === 'avg' ||
    rawLineupMetric === 'econ' ||
    rawLineupMetric === 'food' ||
    rawLineupMetric === 'ind' ||
    rawLineupMetric === 'stab' ||
    rawLineupMetric === 'lit'
      ? rawLineupMetric
      : rawLineupMetric === 'economy'
        ? 'econ'
        : rawLineupMetric === 'industry'
          ? 'ind'
          : rawLineupMetric === 'stability'
            ? 'stab'
            : rawLineupMetric === 'literacy'
              ? 'lit'
              : undefined;

  let callout: FloatingCalloutSpec | undefined;
  const rawCalloutObj =
    obj.callout && typeof obj.callout === 'object'
      ? obj.callout
      : obj.floatingCallout && typeof obj.floatingCallout === 'object'
        ? obj.floatingCallout
        : null;
  if (rawCalloutObj) {
    const co = rawCalloutObj as Record<string, unknown>;
    const title = typeof co.title === 'string' ? co.title.trim() : '';
    if (title) {
      const rawStats = Array.isArray(co.stats) ? co.stats : [];
      const stats: FloatingCalloutStat[] = rawStats
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
        .slice(0, 2)
        .map((s) => ({
          label: typeof s.label === 'string' ? s.label.trim() : '',
          value: s.value !== undefined && s.value !== null ? String(s.value).trim() : '',
        }))
        .filter((s) => s.label && s.value);
      callout = {
        title,
        ...(typeof co.badge === 'string' && co.badge.trim() ? { badge: co.badge.trim() } : {}),
        stats,
      };
    }
  }

  let dataSlide: DataSlideSpec | undefined;
  if (obj.dataSlide && typeof obj.dataSlide === 'object') {
    const ds = obj.dataSlide as Record<string, unknown>;
    const tpl = typeof ds.template === 'string' ? ds.template.trim().toLowerCase() : '';
    const title =
      typeof ds.title === 'string' && ds.title.trim()
        ? ds.title.trim()
        : rawHeadline || 'Data Snapshot';
    const subtitle =
      typeof ds.subtitle === 'string' && ds.subtitle.trim() ? ds.subtitle.trim() : undefined;
    const caption =
      typeof ds.caption === 'string' && ds.caption.trim() ? ds.caption.trim() : undefined;

    if (tpl === 'unit_grid') {
      const totalCount =
        typeof ds.totalCount === 'number' && Number.isFinite(ds.totalCount)
          ? Math.max(10, Math.min(200, Math.round(ds.totalCount)))
          : 100;
      const highlightedCount =
        typeof ds.highlightedCount === 'number' && Number.isFinite(ds.highlightedCount)
          ? Math.max(0, Math.min(totalCount, Math.round(ds.highlightedCount)))
          : Math.round(totalCount * 0.4);
      dataSlide = {
        template: 'unit_grid',
        title,
        ...(subtitle ? { subtitle } : {}),
        highlightedCount,
        totalCount,
        ...(typeof ds.accentColor === 'string' && ds.accentColor.trim()
          ? { accentColor: ds.accentColor.trim() }
          : {}),
        ...(caption ? { caption } : {}),
        ...(ds.shape === 'person' || ds.shape === 'square' ? { shape: ds.shape } : {}),
      };
    } else if (tpl === 'threshold_line') {
      const rawPts = Array.isArray(ds.points) ? ds.points : [];
      const points: ThresholdLinePoint[] = rawPts
        .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
        .map((p) => ({
          x: p.x !== undefined && p.x !== null ? String(p.x) : '',
          y: typeof p.y === 'number' && Number.isFinite(p.y) ? p.y : 0,
        }));
      if (points.length >= 2) {
        dataSlide = {
          template: 'threshold_line',
          title,
          ...(subtitle ? { subtitle } : {}),
          label: typeof ds.label === 'string' && ds.label.trim() ? ds.label.trim() : title,
          points,
          dangerY: typeof ds.dangerY === 'number' && Number.isFinite(ds.dangerY) ? ds.dangerY : 50,
          ...(typeof ds.dangerLabel === 'string' && ds.dangerLabel.trim()
            ? { dangerLabel: ds.dangerLabel.trim() }
            : {}),
          ...(typeof ds.unit === 'string' && ds.unit.trim() ? { unit: ds.unit.trim() } : {}),
          ...(typeof ds.color === 'string' && ds.color.trim() ? { color: ds.color.trim() } : {}),
          ...(caption ? { caption } : {}),
        };
      }
    } else if (tpl === 'timeline_span') {
      const rawBars = Array.isArray(ds.bars) ? ds.bars : [];
      const bars: TimelineSpanBar[] = rawBars
        .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === 'object'))
        .map((b) => ({
          label: typeof b.label === 'string' ? b.label.trim() : '',
          start: typeof b.start === 'number' && Number.isFinite(b.start) ? b.start : 0,
          end: typeof b.end === 'number' && Number.isFinite(b.end) ? b.end : 100,
          ...(typeof b.color === 'string' && b.color.trim() ? { color: b.color.trim() } : {}),
          ...(typeof b.statusText === 'string' && b.statusText.trim()
            ? { statusText: b.statusText.trim() }
            : {}),
        }))
        .filter((b) => b.label);
      if (bars.length > 0) {
        dataSlide = {
          template: 'timeline_span',
          title,
          ...(subtitle ? { subtitle } : {}),
          bars,
          ...(typeof ds.deadline === 'number' && Number.isFinite(ds.deadline)
            ? { deadline: ds.deadline }
            : {}),
          ...(typeof ds.deadlineLabel === 'string' && ds.deadlineLabel.trim()
            ? { deadlineLabel: ds.deadlineLabel.trim() }
            : {}),
          ...(typeof ds.minYear === 'number' && Number.isFinite(ds.minYear)
            ? { minYear: ds.minYear }
            : {}),
          ...(typeof ds.maxYear === 'number' && Number.isFinite(ds.maxYear)
            ? { maxYear: ds.maxYear }
            : {}),
          ...(caption ? { caption } : {}),
        };
      }
    } else if (tpl === 'compare_bars') {
      const rawBars = Array.isArray(ds.bars) ? ds.bars : [];
      const bars: CompareBarsItem[] = rawBars
        .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === 'object'))
        .map((b) => ({
          label: typeof b.label === 'string' ? b.label.trim() : '',
          value: typeof b.value === 'number' && Number.isFinite(b.value) ? b.value : 0,
          ...(typeof b.max === 'number' && Number.isFinite(b.max) && b.max > 0 ? { max: b.max } : {}),
          ...(typeof b.color === 'string' && b.color.trim() ? { color: b.color.trim() } : {}),
          ...(typeof b.rightLabel === 'string' && b.rightLabel.trim()
            ? { rightLabel: b.rightLabel.trim() }
            : {}),
        }))
        .filter((b) => b.label);
      if (bars.length > 0) {
        dataSlide = {
          template: 'compare_bars',
          title,
          ...(subtitle ? { subtitle } : {}),
          bars,
          ...(caption ? { caption } : {}),
        };
      }
    }
  }

  const strOpt = (v: unknown): string | undefined =>
    typeof v === 'string' && v.trim() ? v.trim() : undefined;
  const finNum = (v: unknown): number | undefined =>
    typeof v === 'number' && Number.isFinite(v) ? v : undefined;

  let yearDial: YearDialWipeSpec | undefined;
  if (obj.yearDial && typeof obj.yearDial === 'object') {
    const yd = obj.yearDial as Record<string, unknown>;
    const yr =
      typeof yd.year === 'number' && Number.isFinite(yd.year)
        ? yd.year
        : strOpt(yd.year);
    const title = strOpt(yd.title);
    if (yr !== undefined && title) {
      yearDial = {
        year: yr,
        title,
        ...(strOpt(yd.subtitle) ? { subtitle: strOpt(yd.subtitle) } : {}),
        ...(strOpt(yd.color) ? { color: strOpt(yd.color) } : {}),
      };
    }
  }

  let paperCard: PaperCardSpec | undefined;
  if (obj.paperCard && typeof obj.paperCard === 'object') {
    const pc = obj.paperCard as Record<string, unknown>;
    const rawVar = strOpt(pc.variant)?.toLowerCase();
    const variant: PaperCardSpec['variant'] | undefined =
      rawVar === 'rule' ||
      rawVar === 'forecast' ||
      rawVar === 'checklist' ||
      rawVar === 'report_card'
        ? rawVar
        : undefined;
    const title = strOpt(pc.title);
    if (variant && title) {
      const items = Array.isArray(pc.items)
        ? pc.items.filter((i): i is string => typeof i === 'string' && i.trim().length > 0).map((i) => i.trim()).slice(0, 6)
        : undefined;
      const grades = Array.isArray(pc.grades)
        ? pc.grades
            .filter((g): g is Record<string, unknown> => Boolean(g && typeof g === 'object'))
            .map((g) => ({
              label: strOpt(g.label) ?? '',
              grade: strOpt(g.grade) ?? '',
              ...(finNum(g.score) !== undefined || strOpt(g.score)
                ? { score: finNum(g.score) ?? strOpt(g.score) }
                : {}),
              ...(strOpt(g.note) ? { note: strOpt(g.note) } : {}),
              ...(strOpt(g.color) ? { color: strOpt(g.color) } : {}),
            }))
            .filter((g) => g.label && g.grade)
            .slice(0, 4)
        : undefined;
      paperCard = {
        variant,
        title,
        ...(strOpt(pc.badge) ? { badge: strOpt(pc.badge) } : {}),
        ...(strOpt(pc.body) ? { body: strOpt(pc.body) } : {}),
        ...(strOpt(pc.highlight) ? { highlight: strOpt(pc.highlight) } : {}),
        ...(items && items.length > 0 ? { items } : {}),
        ...(grades && grades.length > 0 ? { grades } : {}),
        ...(strOpt(pc.footer) ? { footer: strOpt(pc.footer) } : {}),
        ...(strOpt(pc.accentColor) ? { accentColor: strOpt(pc.accentColor) } : {}),
      };
    }
  }

  let chatBubble: ChatBubbleSpec | undefined;
  if (obj.chatBubble && typeof obj.chatBubble === 'object') {
    const cb = obj.chatBubble as Record<string, unknown>;
    const prompt = strOpt(cb.prompt);
    const reply = strOpt(cb.reply);
    if (prompt && reply) {
      chatBubble = {
        sender: strOpt(cb.sender) ?? 'MINISTER',
        responder: strOpt(cb.responder) ?? 'AI CABINET',
        prompt,
        reply,
        ...(strOpt(cb.channelLabel) ? { channelLabel: strOpt(cb.channelLabel) } : {}),
        ...(strOpt(cb.timestamp) ? { timestamp: strOpt(cb.timestamp) } : {}),
        ...(strOpt(cb.accentColor) ? { accentColor: strOpt(cb.accentColor) } : {}),
        ...(cb.side === 'left' || cb.side === 'right' ? { side: cb.side } : {}),
        ...(finNum(cb.replyDelayMs) !== undefined ? { replyDelayMs: finNum(cb.replyDelayMs) } : {}),
      };
    }
  }

  let arcGauge: ArcGaugeSpec | undefined;
  if (obj.arcGauge && typeof obj.arcGauge === 'object') {
    const ag = obj.arcGauge as Record<string, unknown>;
    const label = strOpt(ag.label);
    const value = finNum(ag.value);
    if (label && value !== undefined) {
      arcGauge = {
        label,
        value,
        ...(finNum(ag.fromValue) !== undefined ? { fromValue: finNum(ag.fromValue) } : {}),
        ...(finNum(ag.min) !== undefined ? { min: finNum(ag.min) } : {}),
        ...(finNum(ag.max) !== undefined ? { max: finNum(ag.max) } : {}),
        ...(strOpt(ag.unit) ? { unit: strOpt(ag.unit) } : {}),
        ...(finNum(ag.delta) !== undefined ? { delta: finNum(ag.delta) } : {}),
        ...(finNum(ag.dangerThreshold) !== undefined
          ? { dangerThreshold: finNum(ag.dangerThreshold) }
          : {}),
        ...(strOpt(ag.dangerLabel) ? { dangerLabel: strOpt(ag.dangerLabel) } : {}),
        ...(typeof ag.invertDanger === 'boolean' ? { invertDanger: ag.invertDanger } : {}),
        ...(strOpt(ag.color) ? { color: strOpt(ag.color) } : {}),
        ...(ag.position === 'top-right' || ag.position === 'top-left' || ag.position === 'center'
          ? { position: ag.position }
          : {}),
      };
    }
  }

  let chanceRoll: ChanceRollSpec | undefined;
  if (obj.chanceRoll && typeof obj.chanceRoll === 'object') {
    const cr = obj.chanceRoll as Record<string, unknown>;
    const title = strOpt(cr.title);
    const successPct = finNum(cr.successPct);
    const rollValue = finNum(cr.rollValue);
    if (title && successPct !== undefined && rollValue !== undefined) {
      chanceRoll = {
        title,
        successPct,
        rollValue,
        ...(strOpt(cr.outcomeLabel) ? { outcomeLabel: strOpt(cr.outcomeLabel) } : {}),
        ...(typeof cr.isSuccess === 'boolean' ? { isSuccess: cr.isSuccess } : {}),
      };
    }
  }

  let odometer: OdometerBadgeSpec | undefined;
  if (obj.odometer && typeof obj.odometer === 'object') {
    const od = obj.odometer as Record<string, unknown>;
    const label = strOpt(od.label);
    const value = finNum(od.value);
    if (label && value !== undefined) {
      odometer = {
        label,
        value,
        ...(finNum(od.from) !== undefined ? { from: finNum(od.from) } : {}),
        ...(strOpt(od.prefix) ? { prefix: strOpt(od.prefix) } : {}),
        ...(strOpt(od.suffix) ? { suffix: strOpt(od.suffix) } : {}),
        ...(finNum(od.decimals) !== undefined ? { decimals: Math.max(0, Math.min(3, Math.round(finNum(od.decimals)!))) } : {}),
        ...(strOpt(od.sublabel) ? { sublabel: strOpt(od.sublabel) } : {}),
        ...(strOpt(od.color) ? { color: strOpt(od.color) } : {}),
        ...(finNum(od.durationMs) !== undefined ? { durationMs: finNum(od.durationMs) } : {}),
        ...(od.position === 'top-left' || od.position === 'top-right' || od.position === 'bottom-left'
          ? { position: od.position }
          : {}),
      };
    }
  }

  let flipCalendar: FlipCalendarSpec | undefined;
  if (obj.flipCalendar && typeof obj.flipCalendar === 'object') {
    const fc = obj.flipCalendar as Record<string, unknown>;
    const month = strOpt(fc.month);
    const year = finNum(fc.year) ?? strOpt(fc.year);
    if (month && year !== undefined) {
      flipCalendar = {
        month,
        year,
        ...(finNum(fc.day) !== undefined || strOpt(fc.day)
          ? { day: finNum(fc.day) ?? strOpt(fc.day) }
          : {}),
        ...(strOpt(fc.eventLabel) ? { eventLabel: strOpt(fc.eventLabel) } : {}),
        ...(strOpt(fc.accentColor) ? { accentColor: strOpt(fc.accentColor) } : {}),
        ...(fc.position === 'top-left' || fc.position === 'top-right'
          ? { position: fc.position }
          : {}),
      };
    }
  }

  let slamStamp: SlamStampSpec | undefined;
  if (obj.slamStamp && typeof obj.slamStamp === 'object') {
    const ss = obj.slamStamp as Record<string, unknown>;
    const text = strOpt(ss.text);
    if (text) {
      slamStamp = {
        text,
        ...(strOpt(ss.subtext) ? { subtext: strOpt(ss.subtext) } : {}),
        ...(strOpt(ss.color) ? { color: strOpt(ss.color) } : {}),
        ...(ss.position === 'center' || ss.position === 'top-right' || ss.position === 'bottom-right'
          ? { position: ss.position }
          : {}),
      };
    }
  }

  let scoreboard: CompactScoreboardSpec | undefined;
  if (obj.scoreboard && typeof obj.scoreboard === 'object') {
    const sb = obj.scoreboard as Record<string, unknown>;
    const rawRows = Array.isArray(sb.rows) ? sb.rows : [];
    const rows: ScoreboardRowSpec[] = rawRows
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r) => ({
        label: strOpt(r.label) ?? '',
        score: finNum(r.score) ?? 0,
        ...(finNum(r.delta) !== undefined ? { delta: finNum(r.delta) } : {}),
        ...(strOpt(r.color) ? { color: strOpt(r.color) } : {}),
      }))
      .filter((r) => r.label)
      .slice(0, 4);
    scoreboard = {
      ...(strOpt(sb.title) ? { title: strOpt(sb.title) } : {}),
      ...(strOpt(sb.badge) ? { badge: strOpt(sb.badge) } : {}),
      ...(strOpt(sb.metricLabel) ? { metricLabel: strOpt(sb.metricLabel) } : {}),
      ...(rows.length > 0 ? { rows } : {}),
    };
  }

  let mapEvent: MapEventSpec | undefined;
  if (obj.mapEvent && typeof obj.mapEvent === 'object') {
    const me = obj.mapEvent as Record<string, unknown>;
    const clamp100 = (n: number) => Math.max(0, Math.min(100, n));
    const rawDim = finNum(me.dimBackground);
    const dimBackground =
      rawDim !== undefined ? Math.max(0, Math.min(0.55, rawDim)) : undefined;
    const rawList = Array.isArray(me.events)
      ? me.events
      : Array.isArray(me.items)
        ? me.items
        : Array.isArray(me.primitives)
          ? me.primitives
          : [];
    const events: MapEventPrimitive[] = [];
    for (const item of rawList) {
      if (!item || typeof item !== 'object') continue;
      const ev = item as Record<string, unknown>;
      const rawKind = (strOpt(ev.kind) ?? strOpt(ev.type) ?? '').toLowerCase();
      const color = strOpt(ev.color);
      const label = strOpt(ev.label);
      if (rawKind === 'pulse_ring') {
        const x = finNum(ev.x);
        const y = finNum(ev.y);
        if (x !== undefined && y !== undefined) {
          events.push({
            kind: 'pulse_ring',
            x: clamp100(x),
            y: clamp100(y),
            ...(color ? { color } : {}),
            ...(label ? { label } : {}),
            ...(finNum(ev.radius) !== undefined
              ? { radius: Math.max(3, Math.min(35, finNum(ev.radius)!)) }
              : {}),
          });
        }
      } else if (rawKind === 'arrow_arc') {
        const x1 = finNum(ev.x1);
        const y1 = finNum(ev.y1);
        const x2 = finNum(ev.x2);
        const y2 = finNum(ev.y2);
        if (x1 !== undefined && y1 !== undefined && x2 !== undefined && y2 !== undefined) {
          events.push({
            kind: 'arrow_arc',
            x1: clamp100(x1),
            y1: clamp100(y1),
            x2: clamp100(x2),
            y2: clamp100(y2),
            ...(color ? { color } : {}),
            ...(label ? { label } : {}),
            ...(finNum(ev.curve) !== undefined
              ? { curve: Math.max(-40, Math.min(40, finNum(ev.curve)!)) }
              : {}),
            ...(typeof ev.dashed === 'boolean' ? { dashed: ev.dashed } : {}),
          });
        }
      } else if (rawKind === 'region_highlight') {
        const rawPts = Array.isArray(ev.points) ? ev.points : [];
        const points: [number, number][] = rawPts
          .filter((p): p is [number, number] =>
            Array.isArray(p) &&
            p.length >= 2 &&
            typeof p[0] === 'number' &&
            Number.isFinite(p[0]) &&
            typeof p[1] === 'number' &&
            Number.isFinite(p[1]),
          )
          .map((p) => [clamp100(p[0]), clamp100(p[1])]);
        const cx = finNum(ev.x);
        const cy = finNum(ev.y);
        if (points.length >= 3 || (cx !== undefined && cy !== undefined)) {
          events.push({
            kind: 'region_highlight',
            ...(points.length >= 3 ? { points } : {}),
            ...(cx !== undefined ? { x: clamp100(cx) } : {}),
            ...(cy !== undefined ? { y: clamp100(cy) } : {}),
            ...(finNum(ev.radius) !== undefined
              ? { radius: Math.max(3, Math.min(45, finNum(ev.radius)!)) }
              : {}),
            ...(color ? { color } : {}),
            ...(label ? { label } : {}),
          });
        }
      } else if (rawKind === 'pin_pop') {
        const x = finNum(ev.x);
        const y = finNum(ev.y);
        if (x !== undefined && y !== undefined) {
          events.push({
            kind: 'pin_pop',
            x: clamp100(x),
            y: clamp100(y),
            ...(color ? { color } : {}),
            ...(label ? { label } : {}),
          });
        }
      }
    }
    if (events.length > 0) {
      mapEvent = {
        ...(dimBackground !== undefined ? { dimBackground } : {}),
        events,
      };
    }
  }

  let cutawayPlate: CutawayPlateSpec | undefined;
  if (obj.cutawayPlate && typeof obj.cutawayPlate === 'object') {
    const cp = obj.cutawayPlate as Record<string, unknown>;
    const rawPlate = strOpt(cp.plate);
    const rawImg = strOpt(cp.imageUrl) ?? strOpt(cp.src);
    const resolvedPlateUrl =
      rawImg ??
      (rawPlate
        ? rawPlate.startsWith('/') || /^https?:\/\//i.test(rawPlate)
          ? rawPlate
          : `/plates/${rawPlate}`
        : undefined);
    const captionTag = strOpt(cp.captionTag);
    const speechBox = strOpt(cp.speechBox);
    const speaker = strOpt(cp.speaker);
    const rawPan = strOpt(cp.panDirection)?.toLowerCase();
    const panDirection: CutawayPlateSpec['panDirection'] =
      rawPan === 'in' || rawPan === 'out' || rawPan === 'left' || rawPan === 'right'
        ? rawPan
        : undefined;
    if (resolvedPlateUrl || rawPlate || captionTag || speechBox) {
      cutawayPlate = {
        ...(resolvedPlateUrl ? { imageUrl: resolvedPlateUrl } : {}),
        ...(rawPlate ? { plate: rawPlate } : {}),
        ...(captionTag ? { captionTag } : {}),
        ...(speechBox ? { speechBox } : {}),
        ...(speaker ? { speaker } : {}),
        ...(panDirection ? { panDirection } : {}),
        ...(strOpt(cp.accentColor) ? { accentColor: strOpt(cp.accentColor) } : {}),
      };
    }
  }

  let headlineCard: HeadlineCardSpec | undefined;
  if (obj.headlineCard && typeof obj.headlineCard === 'object') {
    const hc = obj.headlineCard as Record<string, unknown>;
    const headline = strOpt(hc.headline);
    const date = strOpt(hc.date);
    if (headline && date) {
      headlineCard = {
        ...(strOpt(hc.masthead) ? { masthead: strOpt(hc.masthead) } : {}),
        date,
        headline,
        ...(strOpt(hc.subhead) ? { subhead: strOpt(hc.subhead) } : {}),
        ...(strOpt(hc.edition) ? { edition: strOpt(hc.edition) } : {}),
        ...(strOpt(hc.accentColor) ? { accentColor: strOpt(hc.accentColor) } : {}),
      };
    }
  }

  let splitCompare: SplitCompareSpec | undefined;
  if (obj.splitCompare && typeof obj.splitCompare === 'object') {
    const sc = obj.splitCompare as Record<string, unknown>;
    const title = strOpt(sc.title);
    const rawItems = Array.isArray(sc.items) ? sc.items : [];
    const items: SplitCompareItem[] = rawItems
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .slice(0, 4)
      .map((it) => ({
        faction: strOpt(it.faction) ?? '',
        ...(strOpt(it.archetype) ? { archetype: strOpt(it.archetype) } : {}),
        ...(strOpt(it.color) ? { color: strOpt(it.color) } : {}),
        stance: strOpt(it.stance) ?? '',
        shortQuote: strOpt(it.shortQuote) ?? '',
        ...(strOpt(it.deltaLabel) ? { deltaLabel: strOpt(it.deltaLabel) } : {}),
      }))
      .filter((it) => it.faction && (it.stance || it.shortQuote));
    if (title && items.length >= 2) {
      splitCompare = {
        title,
        ...(strOpt(sc.badge) ? { badge: strOpt(sc.badge) } : {}),
        items,
      };
    }
  }

  let deskIntro: DeskIntroSpec | undefined;
  if (obj.deskIntro === true) {
    deskIntro = { enabled: true };
  } else if (obj.deskIntro && typeof obj.deskIntro === 'object') {
    const di = obj.deskIntro as Record<string, unknown>;
    if (di.enabled !== false) {
      const highlights = Array.isArray(di.highlights)
        ? di.highlights
            .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
            .map((h) => h.trim())
            .slice(0, 4)
        : undefined;
      const tabs: DeskIntroTabSpec[] | undefined = Array.isArray(di.tabs)
        ? di.tabs
            .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
            .slice(0, 3)
            .map((t) => ({
              id: strOpt(t.id) ?? 'chatgpt',
              label: strOpt(t.label) ?? 'AI',
              color: strOpt(t.color) ?? '#3b82f6',
              prompt: strOpt(t.prompt) ?? '',
              response: strOpt(t.response) ?? '',
            }))
            .filter((t) => t.label && t.prompt)
        : undefined;
      deskIntro = {
        enabled: true,
        ...(strOpt(di.slamTitle) ? { slamTitle: strOpt(di.slamTitle) } : {}),
        ...(strOpt(di.slamSubtitle) ? { slamSubtitle: strOpt(di.slamSubtitle) } : {}),
        ...(highlights && highlights.length > 0 ? { highlights } : {}),
        ...(strOpt(di.url) ? { url: strOpt(di.url) } : {}),
        ...(tabs && tabs.length >= 3 ? { tabs } : {}),
      };
    }
  }

  let scores: Record<string, number> | undefined;
  const rawScoresCandidate =
    obj.scores && typeof obj.scores === 'object' && !Array.isArray(obj.scores)
      ? (obj.scores as Record<string, unknown>)
      : null;
  if (rawScoresCandidate) {
    const parsedScores: Record<string, number> = {};
    for (const [rawKey, rawVal] of Object.entries(rawScoresCandidate)) {
      const k = rawKey.trim().toLowerCase().replace(/[\s_-]+/g, '');
      const canonical =
        k === 'chatgpt' || k === 'gpt' || k === 'openai'
          ? 'chatgpt'
          : k === 'claude' || k === 'anthropic'
            ? 'claude'
            : k === 'grok' || k === 'xai'
              ? 'grok'
              : k === 'real' || k === 'realhistory' || k === 'history' || k === 'benchmark'
                ? 'real'
                : rawKey.trim().toLowerCase();
      if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
        parsedScores[canonical] = Number(rawVal.toFixed(1));
      } else if (rawVal && typeof rawVal === 'object') {
        const sub = rawVal as Record<string, unknown>;
        const avgVal =
          typeof sub.score === 'number' && Number.isFinite(sub.score)
            ? sub.score
            : typeof sub.avg === 'number' && Number.isFinite(sub.avg)
              ? sub.avg
              : typeof sub.econ === 'number' &&
                  typeof sub.food === 'number' &&
                  typeof sub.ind === 'number' &&
                  typeof sub.stab === 'number' &&
                  typeof sub.lit === 'number'
                ? (sub.econ + sub.food + sub.ind + sub.stab + sub.lit) / 5
                : undefined;
        if (avgVal !== undefined) {
          parsedScores[canonical] = Number(avgVal.toFixed(1));
        }
      }
    }
    if (Object.keys(parsedScores).length > 0) {
      scores = parsedScores;
    }
  }

  let hairlineStamp: HairlineStampSpec | undefined;
  if (obj.hairlineStamp && typeof obj.hairlineStamp === 'object') {
    const hs = obj.hairlineStamp as Record<string, unknown>;
    const left = typeof hs.left === 'string' ? hs.left.trim() : '';
    const right = typeof hs.right === 'string' ? hs.right.trim() : '';
    if (left || right) {
      hairlineStamp = { left, right };
    }
  }

  let regionStates: RegionStatesSpec | undefined;
  if (obj.regionStates && typeof obj.regionStates === 'object' && !Array.isArray(obj.regionStates)) {
    const VALID_STATUSES: RegionControlStatus[] = [
      'neutral',
      'influenced',
      'controlled',
      'contested',
      'occupied',
    ];
    const parsedRegions: RegionStatesSpec = {};
    for (const [key, val] of Object.entries(obj.regionStates as Record<string, unknown>)) {
      const k = key.trim().toLowerCase().replace(/[\s-]+/g, '_');
      if (!k || !val || typeof val !== 'object') continue;
      const entry = val as Record<string, unknown>;
      const owner = typeof entry.owner === 'string' ? entry.owner.trim() : 'neutral';
      const rawStatus =
        typeof entry.status === 'string' ? entry.status.trim().toLowerCase() : 'neutral';
      const status: RegionControlStatus = VALID_STATUSES.includes(rawStatus as RegionControlStatus)
        ? (rawStatus as RegionControlStatus)
        : 'neutral';
      parsedRegions[k] = {
        owner,
        status,
        ...(typeof entry.label === 'string' && entry.label.trim() ? { label: entry.label.trim() } : {}),
        ...(typeof entry.color === 'string' && entry.color.trim() ? { color: entry.color.trim() } : {}),
      };
    }
    if (Object.keys(parsedRegions).length > 0) {
      regionStates = parsedRegions;
    }
  }

  let clash: ClashSpec | undefined;
  if (obj.clash && typeof obj.clash === 'object') {
    const cl = obj.clash as Record<string, unknown>;
    const x = typeof cl.x === 'number' && Number.isFinite(cl.x) ? Math.max(0, Math.min(100, cl.x)) : 50;
    const y = typeof cl.y === 'number' && Number.isFinite(cl.y) ? Math.max(0, Math.min(100, cl.y)) : 50;
    const domain = normalizeClashDomain(cl.domain);
    clash = {
      ...(typeof cl.zone === 'string' && cl.zone.trim() ? { zone: cl.zone.trim() } : {}),
      ...(domain ? { domain } : {}),
      x,
      y,
      ...(typeof cl.angleDeg === 'number' && Number.isFinite(cl.angleDeg)
        ? { angleDeg: cl.angleDeg }
        : { angleDeg: 0 }),
      ...(typeof cl.intensity === 'number' && Number.isFinite(cl.intensity)
        ? { intensity: Math.max(0.1, Math.min(1, cl.intensity)) }
        : { intensity: 0.8 }),
      ...(typeof cl.droneView === 'boolean' ? { droneView: cl.droneView } : {}),
      ...(typeof cl.attackerColor === 'string' && cl.attackerColor.trim()
        ? { attackerColor: cl.attackerColor.trim() }
        : {}),
      ...(typeof cl.defenderColor === 'string' && cl.defenderColor.trim()
        ? { defenderColor: cl.defenderColor.trim() }
        : {}),
      ...(typeof cl.label === 'string' && cl.label.trim() ? { label: cl.label.trim() } : {}),
    };
  }

  let verdictCard: VerdictCardSpec | undefined;
  if (obj.verdictCard && typeof obj.verdictCard === 'object') {
    const vc = obj.verdictCard as Record<string, unknown>;
    const title = typeof vc.title === 'string' ? vc.title.trim() : '';
    const rawOutcome = typeof vc.outcome === 'string' ? vc.outcome.trim().toUpperCase() : 'MISS';
    const outcome: VerdictOutcome =
      rawOutcome === 'IT WORKS' || rawOutcome === 'WORKED' || rawOutcome === 'SUCCESS'
        ? 'IT WORKS'
        : rawOutcome === 'BACKFIRE' || rawOutcome === 'FAIL' || rawOutcome === 'FAILED'
          ? 'BACKFIRE'
          : 'MISS';
    if (title || typeof vc.action === 'string') {
      verdictCard = {
        title: title || String(vc.action ?? '').trim(),
        ...(typeof vc.action === 'string' && vc.action.trim() ? { action: vc.action.trim() } : {}),
        outcome,
        ...(typeof vc.consequence === 'string' && vc.consequence.trim()
          ? { consequence: vc.consequence.trim() }
          : {}),
        ...(typeof vc.color === 'string' && vc.color.trim() ? { color: vc.color.trim() } : {}),
      };
    }
  }

  let bloodline: BloodlineSpec | undefined;
  if (obj.bloodline && typeof obj.bloodline === 'object') {
    const bl = obj.bloodline as Record<string, unknown>;
    const name = typeof bl.name === 'string' ? bl.name.trim() : '';
    const line = typeof bl.line === 'string' ? bl.line.trim() : '';
    if (name && line) {
      const rawStatus = typeof bl.status === 'string' ? bl.status.trim().toLowerCase() : 'alive';
      const status: BloodlineStatus =
        rawStatus === 'lost' || rawStatus === 'new' ? rawStatus : 'alive';
      bloodline = {
        generation:
          typeof bl.generation === 'number' || typeof bl.generation === 'string'
            ? bl.generation
            : 1,
        name,
        age: typeof bl.age === 'number' || typeof bl.age === 'string' ? bl.age : '',
        year: typeof bl.year === 'number' || typeof bl.year === 'string' ? bl.year : '',
        status,
        line,
        ...(typeof bl.factionColor === 'string' && bl.factionColor.trim()
          ? { factionColor: bl.factionColor.trim() }
          : {}),
      };
    }
  }

  let rankBadge: RankBadgeSpec | undefined;
  if (obj.rankBadge && typeof obj.rankBadge === 'object') {
    const rb = obj.rankBadge as Record<string, unknown>;
    const stabilityNum =
      typeof rb.stability === 'number' && Number.isFinite(rb.stability)
        ? Math.max(0, Math.min(100, rb.stability))
        : 50;
    const rbYear =
      typeof rb.year === 'number' || typeof rb.year === 'string' ? rb.year : undefined;
    rankBadge = {
      rank: typeof rb.rank === 'number' || typeof rb.rank === 'string' ? rb.rank : 1,
      power: typeof rb.power === 'number' || typeof rb.power === 'string' ? rb.power : 0,
      stability: stabilityNum,
      yearsLeft:
        typeof rb.yearsLeft === 'number' || typeof rb.yearsLeft === 'string' ? rb.yearsLeft : '',
      ...(rbYear !== undefined ? { year: rbYear } : {}),
      ...(typeof rb.factionColor === 'string' && rb.factionColor.trim()
        ? { factionColor: rb.factionColor.trim() }
        : {}),
    };
  }

  const rawResourcesList = Array.isArray(obj.resources) ? obj.resources : null;
  const resources: ResourceUtilityKind[] | undefined = rawResourcesList
    ? rawResourcesList
        .map((r) => (typeof r === 'string' ? r.trim().toLowerCase() : ''))
        .filter(
          (r): r is ResourceUtilityKind =>
            r === 'water' || r === 'food' || r === 'power' || r === 'heat',
        )
    : undefined;

  const rawAtmo =
    typeof obj.atmosphere === 'string' ? obj.atmosphere.trim().toLowerCase() : '';
  const atmosphere: AtmosphereMode | undefined =
    rawAtmo === 'heatwave' ||
    rawAtmo === 'solar_dim' ||
    rawAtmo === 'war_red' ||
    rawAtmo === 'clean'
      ? rawAtmo
      : undefined;

  const rawShotId = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : undefined;

  return {
    ...(rawShotId ? { id: rawShotId } : {}),
    eraIndex,
    mode,
    ...(faction ? { faction } : {}),
    ...(focus ? { focus } : {}),
    ...(activeOffice ? { activeOffice } : {}),
    ...(typeof obj.cam === 'string' ? { cam: obj.cam } : {}),
    ...(territoryId ? { territoryId } : {}),
    ...(hotspotId ? { hotspotId } : {}),
    ...(chartType ? { chartType } : {}),
    ...(vignette ? { vignette } : {}),
    ...(forkCue ? { forkCue } : {}),
    ...(familyId ? { familyId } : {}),
    ...(cutscene ? { cutscene } : {}),
    ...(scores ? { scores } : {}),
    ...(dataSlide ? { dataSlide } : {}),
    ...(callout ? { callout } : {}),
    ...(mapEvent ? { mapEvent } : {}),
    ...(hudMode ? { hudMode } : {}),
    ...(lineupMetric ? { lineupMetric } : {}),
    ...(lightingPreset ? { lightingPreset } : {}),
    ...(yearDial ? { yearDial } : {}),
    ...(paperCard ? { paperCard } : {}),
    ...(chatBubble ? { chatBubble } : {}),
    ...(arcGauge ? { arcGauge } : {}),
    ...(chanceRoll ? { chanceRoll } : {}),
    ...(odometer ? { odometer } : {}),
    ...(flipCalendar ? { flipCalendar } : {}),
    ...(slamStamp ? { slamStamp } : {}),
    ...(scoreboard ? { scoreboard } : {}),
    ...(cutawayPlate ? { cutawayPlate } : {}),
    ...(headlineCard ? { headlineCard } : {}),
    ...(splitCompare ? { splitCompare } : {}),
    ...(deskIntro ? { deskIntro } : {}),
    ...(hairlineStamp ? { hairlineStamp } : {}),
    ...(regionStates ? { regionStates } : {}),
    ...(clash ? { clash } : {}),
    ...(explicitEventDomain ? { eventDomain: explicitEventDomain } : {}),
    ...(resources && resources.length > 0 ? { resources } : {}),
    ...(verdictCard ? { verdictCard } : {}),
    ...(bloodline ? { bloodline } : {}),
    ...(rankBadge ? { rankBadge } : {}),
    ...(atmosphere ? { atmosphere } : {}),
    durationMs:
      tStart !== undefined && tEnd !== undefined && tEnd > tStart
        ? Math.max(400, Math.round((tEnd - tStart) * 1000))
        : durationMs,
    ...(tStart !== undefined ? { tStart } : {}),
    ...(tEnd !== undefined ? { tEnd } : {}),
    ...(textIn !== undefined ? { textIn } : {}),
    ...(textOut !== undefined ? { textOut } : {}),
    ...(speaker ? { speaker } : {}),
    ...(subtitle ? { subtitle } : {}),
    ...(spotlightMetric ? { spotlightMetric } : {}),
    ...(caption ? { caption } : {}),
    ...(rawHeadline ? { headline: rawHeadline } : {}),
    ...(rawSub ? { sub: rawSub } : {}),
    ...(rawBorderEvent ? { borderEvent: rawBorderEvent } : {}),
  };
}

export interface EpisodeData {
  episodeTitle: string;
  regionId?: string;
  yearStart?: number;
  yearEnd?: number;
  cornerMetric?: CornerMetricSpec;
  turnZeroBaseline?: EraEntry & { label?: string };
  coldOpen: ColdOpenCardItem[];
  eras: string[];
  models: ModelLane[];
  fateShocks?: FateShock[];
  worldConfig?: WorldConfig;
  sharedWorld?: SharedWorldData;
  storyScript?: StoryShot[];
}

export type StageMode =
  | 'map'
  | 'lineup'
  | 'world'
  | 'street'
  | 'port'
  | 'factory'
  | 'delta'
  | 'offices';
export type CameraFocus = 'all' | 'split' | 'chatgpt' | 'claude' | 'grok' | 'real' | string;

export type OverlayType =
  | 'none'
  | 'coldOpen'
  | 'rawQuote'
  | 'reportCard'
  | 'loadJson'
  | 'fateRoll'
  | 'newspaper'
  | 'families';

export const TURN_0_BASELINE = {
  label: 'Turn 0',
  decision: 'Turn 0 — Starting Baseline',
  budget: 'Balanced Starting Allocation',
  policy: 'Identical starting state before Era 1 decisions diverge.',
  crisis: 'Shared starting baseline across all timelines.',
  quote: 'All timelines begin from the exact same Turn 0 starting state.',
  map: 'Shared starting baseline (Turn 0)',
  econ: 50,
  food: 50,
  ind: 50,
  stab: 50,
  lit: 50,
  status: 'Integrated',
  wall: false,
} as const satisfies EraEntry & { label: string };

export const TURN_0_AVERAGE = 50;

export function computeFinalAverage(era: EraEntry): number {
  const total = era.econ + era.food + era.ind + era.stab + era.lit;
  return Number((total / 5).toFixed(1));
}

export function normalizeWorldConfig(
  worldConfig?: WorldConfig,
  sharedWorld?: SharedWorldData,
): WorldConfig | null {
  if (worldConfig && Array.isArray(worldConfig.territories)) {
    return {
      id: worldConfig.id,
      name: worldConfig.name || 'Shared Tactical Map',
      territories: worldConfig.territories ?? [],
      neutralZones: worldConfig.neutralZones ?? [],
      chokepoints: worldConfig.chokepoints ?? [],
      neighbors: worldConfig.neighbors ?? [],
      routes: worldConfig.routes ?? [],
      hotspots: worldConfig.hotspots ?? [],
      conflicts: worldConfig.conflicts ?? [],
    };
  }
  if (!sharedWorld || !Array.isArray(sharedWorld.territories)) return null;

  const territories: WorldConfigTerritory[] = [];
  const neutralZones: WorldConfigNeutralZone[] = [];
  const chokepoints: WorldConfigChokepoint[] = [];

  for (const t of sharedWorld.territories) {
    const cx =
      t.polygon.reduce((acc, p) => acc + p[0], 0) / Math.max(1, t.polygon.length);
    const cz =
      t.polygon.reduce((acc, p) => acc + p[1], 0) / Math.max(1, t.polygon.length);

    if (t.isChokepoint || t.owner === 'neutral') {
      neutralZones.push({
        id: t.id,
        name: t.label,
        polygon: t.polygon,
        resourceLabel: t.role ?? 'Strategic Chokepoint',
        contested: true,
        elevation: t.elevation,
        role: t.role,
        eraOverrides: t.eraOverrides,
      });
      chokepoints.push({
        id: `${t.id}_cp`,
        name: t.label,
        pos: [cx, cz],
        owner: t.owner,
        zoneId: t.id,
        eraOverrides: t.eraOverrides,
      });
    } else {
      territories.push({
        id: t.id,
        name: t.label,
        polygon: t.polygon,
        owner: t.owner,
        factionColor: t.factionColor,
        biomes: t.biomes,
        elevation: t.elevation,
        role: t.role,
        eraOverrides: t.eraOverrides,
      });
    }
  }

  return {
    name: sharedWorld.name,
    territories,
    neutralZones,
    chokepoints,
    neighbors:
      sharedWorld.neighborPolygon && sharedWorld.neighborPolygon.length >= 3
        ? [
            {
              id: 'neighbor_main',
              name: sharedWorld.neighborLabel ?? 'NEIGHBOR',
              polygon: sharedWorld.neighborPolygon,
            },
          ]
        : [],
    routes: sharedWorld.routes ?? [],
    hotspots: [],
  };
}

export function validateEpisodeData(
  raw: unknown,
): { ok: true; data: EpisodeData } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'JSON root must be an object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.episodeTitle !== 'string' || !obj.episodeTitle.trim()) {
    return { ok: false, error: 'Missing or invalid "episodeTitle" string.' };
  }
  if (
    !Array.isArray(obj.eras) ||
    obj.eras.length === 0 ||
    obj.eras.some((e) => typeof e !== 'string')
  ) {
    return { ok: false, error: 'Missing or invalid "eras" array of strings.' };
  }
  if (!Array.isArray(obj.models) || obj.models.length < 3 || obj.models.length > 4) {
    return { ok: false, error: '"models" must be an array of 3 or 4 model lanes.' };
  }

  for (let i = 0; i < obj.models.length; i++) {
    const m = obj.models[i] as Record<string, unknown>;
    if (!m || typeof m !== 'object') {
      return { ok: false, error: `Model at index ${i} must be an object.` };
    }
    if (
      typeof m.id !== 'string' ||
      typeof m.name !== 'string' ||
      typeof m.archetype !== 'string' ||
      typeof m.color !== 'string'
    ) {
      return {
        ok: false,
        error: `Model "${m.name ?? i}" is missing id, name, archetype, or color.`,
      };
    }
    if (!m.verdict || typeof m.verdict !== 'object') {
      return { ok: false, error: `Model "${m.name}" is missing "verdict" object.` };
    }
    if (!Array.isArray(m.eras) || m.eras.length !== obj.eras.length) {
      return {
        ok: false,
        error: `Model "${m.name}" must have ${obj.eras.length} era entries matching "eras".`,
      };
    }
    for (let j = 0; j < m.eras.length; j++) {
      const e = m.eras[j] as Record<string, unknown>;
      const nums = ['econ', 'food', 'ind', 'stab', 'lit'] as const;
      for (const k of nums) {
        if (typeof e[k] !== 'number' || Number.isNaN(e[k])) {
          return {
            ok: false,
            error: `Model "${m.name}" era ${j + 1} has invalid numeric stat "${k}".`,
          };
        }
      }
      if (typeof e.decision !== 'string' || typeof e.quote !== 'string') {
        return {
          ok: false,
          error: `Model "${m.name}" era ${j + 1} is missing decision or quote.`,
        };
      }
    }
  }

  if (!Array.isArray(obj.coldOpen)) {
    return { ok: false, error: 'Missing "coldOpen" array.' };
  }

  if (obj.sharedWorld !== undefined) {
    const sw = obj.sharedWorld as Record<string, unknown>;
    if (!sw || typeof sw !== 'object' || !Array.isArray(sw.territories)) {
      return {
        ok: false,
        error: 'Invalid "sharedWorld" schema: missing territories array.',
      };
    }
  }

  if (obj.worldConfig !== undefined) {
    const wc = obj.worldConfig as Record<string, unknown>;
    if (!wc || typeof wc !== 'object' || !Array.isArray(wc.territories)) {
      return {
        ok: false,
        error: 'Invalid "worldConfig" schema: missing territories array.',
      };
    }
  }

  return { ok: true, data: obj as unknown as EpisodeData };
}
