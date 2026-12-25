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
  eraIndex: number;
  mode: StoryShotMode;
  focus?: CameraFocus;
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
  dataSlide?: DataSlideSpec;
  callout?: FloatingCalloutSpec;
  hudMode?: HudMode;
  lineupMetric?: LineupMetric;
  lightingPreset?: LightingPreset;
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

  const mode = normalizeShotMode(obj.mode ?? obj.scene ?? obj.type);
  const focus = normalizeShotFocus(obj.focus ?? obj.model ?? obj.speaker, obj.cam ?? obj.camera, mode);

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
  if (obj.callout && typeof obj.callout === 'object') {
    const co = obj.callout as Record<string, unknown>;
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
          start: typeof b.start === 'number' && Number.isFinite(b.start) ? b.start : 1950,
          end: typeof b.end === 'number' && Number.isFinite(b.end) ? b.end : 1980,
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

  return {
    eraIndex,
    mode,
    ...(focus ? { focus } : {}),
    ...(typeof obj.cam === 'string' ? { cam: obj.cam } : {}),
    ...(territoryId ? { territoryId } : {}),
    ...(hotspotId ? { hotspotId } : {}),
    ...(chartType ? { chartType } : {}),
    ...(vignette ? { vignette } : {}),
    ...(forkCue ? { forkCue } : {}),
    ...(familyId ? { familyId } : {}),
    ...(cutscene ? { cutscene } : {}),
    ...(dataSlide ? { dataSlide } : {}),
    ...(callout ? { callout } : {}),
    ...(hudMode ? { hudMode } : {}),
    ...(lineupMetric ? { lineupMetric } : {}),
    ...(lightingPreset ? { lightingPreset } : {}),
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
  label: '1947',
  decision: '1947 Baseline — Partition Day',
  budget: 'Food 30 | Industry 20 | Infra 25 | Security 25',
  policy: 'Identical starting state before Era 1 decisions diverge.',
  crisis: 'Shared post-Partition starting baseline across all 4 timelines.',
  quote: 'All four timelines begin from the exact same 1947 starting point (avg 31.6).',
  map: 'Shared 1947 West Bengal baseline (Turn 0)',
  econ: 32,
  food: 30,
  ind: 30,
  stab: 38,
  lit: 28,
  status: 'Integrated',
  wall: false,
} as const satisfies EraEntry & { label: string };

export const TURN_0_AVERAGE = 31.6;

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
