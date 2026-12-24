import { RegionConfig } from './types';
import { WEST_BENGAL_REGION } from './westBengal';

export * from './types';
export { WEST_BENGAL_REGION } from './westBengal';

export const DEFAULT_REGION_ID = WEST_BENGAL_REGION.id;

export const REGION_REGISTRY: Record<string, RegionConfig> = {
  [WEST_BENGAL_REGION.id]: WEST_BENGAL_REGION,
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
