export type VignetteId =
  | 'checkpoint_crowd'
  | 'factory_boom'
  | 'street_unrest'
  | 'storm_disaster'
  | 'rural_harvest'
  | 'reasoning_desk';

export const VIGNETTE_IDS: readonly VignetteId[] = [
  'checkpoint_crowd',
  'factory_boom',
  'street_unrest',
  'storm_disaster',
  'rural_harvest',
  'reasoning_desk',
] as const;

export interface VignetteDefinition {
  id: VignetteId;
  label: string;
  description: string;
}

export const VIGNETTE_REGISTRY: Record<VignetteId, VignetteDefinition> = {
  checkpoint_crowd: {
    id: 'checkpoint_crowd',
    label: 'Checkpoint Crowd',
    description: 'Border or administrative checkpoint vignette (stub — falls back to active scene).',
  },
  factory_boom: {
    id: 'factory_boom',
    label: 'Factory Boom',
    description: 'Industrial expansion vignette (stub — falls back to active scene).',
  },
  street_unrest: {
    id: 'street_unrest',
    label: 'Street Unrest',
    description: 'Civic protest and tension vignette (stub — falls back to active scene).',
  },
  storm_disaster: {
    id: 'storm_disaster',
    label: 'Storm Disaster',
    description: 'Cyclone or extreme weather vignette (stub — falls back to active scene).',
  },
  rural_harvest: {
    id: 'rural_harvest',
    label: 'Rural Harvest',
    description: 'Agrarian reform and paddy harvest vignette (stub — falls back to active scene).',
  },
  reasoning_desk: {
    id: 'reasoning_desk',
    label: 'Reasoning Desk',
    description: 'Highlighted executive reasoning memo vignette (stub — falls back to active scene).',
  },
};

export function normalizeVignetteId(raw: unknown): VignetteId | undefined {
  if (typeof raw !== 'string') return undefined;
  const key = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  if ((VIGNETTE_IDS as readonly string[]).includes(key)) {
    return key as VignetteId;
  }
  return undefined;
}
