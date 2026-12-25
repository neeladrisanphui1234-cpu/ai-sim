import { EraEntry, FateShockStat, ModelVerdict } from '../types/episode';

export interface RegionMetricLabels {
  econ: string;
  food: string;
  ind: string;
  stab: string;
  lit: string;
}

export interface RegionNeighborShape {
  id: string;
  label: string;
  polygonXZ: [number, number][];
  labelPosXZ: [number, number];
  labelRotationZ?: number;
  offsetX?: number;
  offsetY?: number;
}

export interface RegionLandmarks {
  darjeeling: [number, number];
  kalimpong: [number, number];
  siliguri: [number, number];
  durgapur: [number, number];
  asansol: [number, number];
  kolkata: [number, number];
  saltLake: [number, number];
  haldia: [number, number];
  deltaSpots: [number, number][];
  neighborCenter: [number, number];
}

export interface RegionSceneLabels {
  portTitle: string;
  factoryTitle: string;
  deltaTitle: string;
  streetTitle: string;
  sharedWorldFallbackName: string;
  verdictHeading: string;
  firstEraFallback: string;
  finalYearFallback: string;
}

export type FrontierBorderStatus = 'normal' | 'tension' | 'conflict';

export interface RegionFrontierBorder {
  id: 'pakistanBorder' | 'chinaBorder' | string;
  label: string;
  pointsXZ: [number, number][];
  statusByEra: FrontierBorderStatus[];
}

export interface RegionMountainPeak {
  x: number;
  z: number;
  r: number;
  h: number;
}

export interface RegionGeoConfig {
  primaryOutlineXZ: [number, number][];
  borderPolylineXZ: [number, number][];
  neighborShapes: RegionNeighborShape[];
  riverPointsXZ: [number, number][];
  riverElevationY: number;
  landmarks: RegionLandmarks;
  sceneLabels: RegionSceneLabels;
  mountainPeaks?: RegionMountainPeak[];
  frontierBorders?: RegionFrontierBorder[];
  podiumPosXZ?: [number, number];
}

export interface RegionStartingBaseline extends EraEntry {
  label: string;
  avg: number;
}

export interface RegionEraMetadata {
  id: string;
  yearRange: string;
  label: string;
  headline: string;
  defaultShock?: {
    title: string;
    test: FateShockStat;
    description: string;
  };
}

export interface RegionRealHistoryBenchmark {
  id: string;
  name: string;
  archetype: string;
  color: string;
  verdict: ModelVerdict;
  debateLines: string[];
  eras: EraEntry[];
}

export interface RegionThemePalette {
  waterColor: number;
  riverBedColor: number;
  slabPlinthColor: number;
  realPlinthColor: number;
  realTerrainStops: [string, string, string];
  realBenchmarkColor: string;
  realBadgeColor: string;
  neighborColor: number;
  borderAccentColor: string;
}

export interface RegionDecisionMemo {
  era: number;
  date: string;
  decision: string;
  memo: string;
  highlight: string;
}

export interface RegionCityNode {
  id: string;
  label?: string;
  xz: [number, number];
  startEra: number;
  growthRate: number;
}

export interface RegionRailCorridor {
  id: string;
  label?: string;
  pointsXZ: [number, number][];
  startEra: number;
}

export type RegionBorderEventKind =
  | 'cutoff_dotted'
  | 'crossing_flow'
  | 'river_split'
  | 'freight_pulse';

export interface RegionBorderEvent {
  id: string;
  eraIndex: number;
  yearLabel: string;
  kind: RegionBorderEventKind;
  title: string;
  summary: string;
  posXZ?: [number, number];
}

export interface RegionEventBranch {
  id: string;
  eraIndex: number;
  yearLabel: string;
  scope: 'external' | 'domestic';
  realEvent: string;
  aiOutcomes?: Record<string, string>;
}

export interface RegionOppositionPoint {
  opposition: number;
  undergroundPressure: number;
  note: string;
}

export interface RegionFamilyTimeline {
  start1947: string;
  byEra: string[];
  end2026: string;
}

export interface RegionFamily {
  id: string;
  name: string;
  location: string;
  focus: string;
  timelines: Record<string, RegionFamilyTimeline>;
}

export interface RegionConfig {
  id: string;
  displayName: string;
  subtitle: string;
  timeframeLabel: string;
  geo: RegionGeoConfig;
  startingBaseline: RegionStartingBaseline;
  eras: RegionEraMetadata[];
  realHistoryBenchmark: RegionRealHistoryBenchmark;
  decisionMemos?: Record<string, RegionDecisionMemo[]>;
  cityNodes?: RegionCityNode[];
  railCorridors?: RegionRailCorridor[];
  borderEvents?: RegionBorderEvent[];
  eventBranches?: RegionEventBranch[];
  oppositionProfiles?: Record<string, RegionOppositionPoint[]>;
  families?: RegionFamily[];
  metricLabels: RegionMetricLabels;
  theme: RegionThemePalette;
  defaultWorldPresetId?: string;
}

export const DEFAULT_METRIC_LABELS: RegionMetricLabels = {
  econ: 'Economy',
  food: 'Food',
  ind: 'Industry',
  stab: 'Stability',
  lit: 'Literacy',
};
