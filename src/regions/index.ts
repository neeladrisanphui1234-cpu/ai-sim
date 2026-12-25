import { EpisodeData } from '../types/episode';
import { BENGAL_1947_2026 } from '../data/defaultEpisode';
import { RegionConfig } from './types';
import { WEST_BENGAL_REGION } from './westBengal';
import { INDIA_1950_2026, INDIA_REGION } from './india';

export * from './types';
export { WEST_BENGAL_REGION } from './westBengal';
export { INDIA_REGION, INDIA_1950_2026, INDIA_WORLD_CONFIG, INDIA_FAMILIES } from './india';

export const DEFAULT_REGION_ID = WEST_BENGAL_REGION.id;

export const REGION_REGISTRY: Record<string, RegionConfig> = {
  [WEST_BENGAL_REGION.id]: WEST_BENGAL_REGION,
  [INDIA_REGION.id]: INDIA_REGION,
};

export const REGION_LIST: RegionConfig[] = Object.values(REGION_REGISTRY);

export function resolveRegionConfig(regionId?: string | null): RegionConfig {
  if (typeof regionId === 'string') {
    const trimmed = regionId.trim();
    if (trimmed && REGION_REGISTRY[trimmed]) {
      return REGION_REGISTRY[trimmed];
    }
    const lower = trimmed.toLowerCase().replace(/[\s_-]+/g, '');
    const match = REGION_LIST.find(
      (r) => r.id.toLowerCase().replace(/[\s_-]+/g, '') === lower,
    );
    if (match) return match;
  }
  return WEST_BENGAL_REGION;
}

export function getDefaultEpisodeForRegion(regionId?: string | null): EpisodeData {
  const resolved = resolveRegionConfig(regionId);
  if (resolved.id === INDIA_REGION.id) {
    return INDIA_1950_2026;
  }
  return BENGAL_1947_2026;
}

