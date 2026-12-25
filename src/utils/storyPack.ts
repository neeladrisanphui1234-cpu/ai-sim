import {
  EpisodeData,
  EraEntry,
  ModelLane,
  StoryShot,
  normalizeStoryShot,
} from '../types/episode';
import { getDefaultEpisodeForRegion, resolveRegionConfig } from '../regions';

function canonicalFactionId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const k = raw.trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (k === 'chatgpt' || k === 'gpt' || k === 'openai') return 'chatgpt';
  if (k === 'claude' || k === 'anthropic') return 'claude';
  if (k === 'grok' || k === 'xai') return 'grok';
  if (k === 'real' || k === 'realhistory' || k === 'history' || k === 'benchmark') return 'real';
  return raw.trim().toLowerCase();
}

function patchEraEntryWithScore(base: EraEntry, rawVal: unknown): EraEntry {
  if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
    const v = Number(Math.max(0, Math.min(100, rawVal)).toFixed(1));
    return { ...base, econ: v, food: v, ind: v, stab: v, lit: v };
  }
  if (rawVal && typeof rawVal === 'object') {
    const obj = rawVal as Record<string, unknown>;
    const num = (k: string, fallback: number) =>
      typeof obj[k] === 'number' && Number.isFinite(obj[k]) ? Number(obj[k]) : fallback;
    const avgOverride =
      typeof obj.score === 'number' && Number.isFinite(obj.score)
        ? Number(obj.score)
        : typeof obj.avg === 'number' && Number.isFinite(obj.avg)
          ? Number(obj.avg)
          : undefined;
    if (
      avgOverride !== undefined &&
      obj.econ === undefined &&
      obj.food === undefined &&
      obj.ind === undefined &&
      obj.stab === undefined &&
      obj.lit === undefined
    ) {
      const v = Number(Math.max(0, Math.min(100, avgOverride)).toFixed(1));
      return {
        ...base,
        ...(typeof obj.decision === 'string' ? { decision: obj.decision } : {}),
        ...(typeof obj.quote === 'string' ? { quote: obj.quote } : {}),
        ...(typeof obj.map === 'string' ? { map: obj.map } : {}),
        econ: v,
        food: v,
        ind: v,
        stab: v,
        lit: v,
      };
    }
    return {
      ...base,
      ...(typeof obj.decision === 'string' ? { decision: obj.decision } : {}),
      ...(typeof obj.budget === 'string' ? { budget: obj.budget } : {}),
      ...(typeof obj.policy === 'string' ? { policy: obj.policy } : {}),
      ...(typeof obj.crisis === 'string' ? { crisis: obj.crisis } : {}),
      ...(typeof obj.quote === 'string' ? { quote: obj.quote } : {}),
      ...(typeof obj.map === 'string' ? { map: obj.map } : {}),
      ...(typeof obj.status === 'string' ? { status: obj.status } : {}),
      ...(typeof obj.wall === 'boolean' ? { wall: obj.wall } : {}),
      econ: num('econ', base.econ),
      food: num('food', base.food),
      ind: num('ind', base.ind),
      stab: num('stab', base.stab),
      lit: num('lit', base.lit),
    };
  }
  return base;
}

function mergeFactionsIntoModels(
  baseModels: ModelLane[],
  rawFactions: unknown,
  targetEraCount: number,
): ModelLane[] {
  const cloned = baseModels.map((m) => ({
    ...m,
    eras: m.eras.map((e) => ({ ...e })),
    ...(m.debateLines ? { debateLines: [...m.debateLines] } : {}),
  }));

  const applyItem = (modelId: string, item: Record<string, unknown>) => {
    const target = cloned.find((m) => m.id === modelId);
    if (!target) return;
    if (typeof item.name === 'string' && item.name.trim()) target.name = item.name.trim();
    if (typeof item.archetype === 'string' && item.archetype.trim()) {
      target.archetype = item.archetype.trim();
    }
    if (typeof item.doctrine === 'string' && item.doctrine.trim()) {
      target.doctrine = item.doctrine.trim();
    }
    if (typeof item.color === 'string' && item.color.trim()) {
      target.color = item.color.trim();
    }

    if (Array.isArray(item.eras) && item.eras.length > 0) {
      target.eras = item.eras.map((rawEra, idx) =>
        patchEraEntryWithScore(target.eras[idx] ?? target.eras[0], rawEra),
      );
    } else if (Array.isArray(item.scores) && item.scores.length > 0) {
      const scoresArr = item.scores as unknown[];
      target.eras = Array.from({ length: Math.max(targetEraCount, scoresArr.length) }, (_, idx) =>
        patchEraEntryWithScore(
          target.eras[idx] ?? target.eras[target.eras.length - 1],
          scoresArr[idx] ?? scoresArr[scoresArr.length - 1],
        ),
      );
    } else if (typeof item.score === 'number' && Number.isFinite(item.score)) {
      target.eras = target.eras.map((e) => patchEraEntryWithScore(e, item.score));
    }

    if (Array.isArray(item.debateLines)) {
      target.debateLines = item.debateLines.map((d) => String(d));
    }
  };

  if (Array.isArray(rawFactions)) {
    rawFactions.forEach((raw, idx) => {
      if (!raw || typeof raw !== 'object') return;
      const obj = raw as Record<string, unknown>;
      const id = canonicalFactionId(obj.id ?? obj.model ?? obj.faction ?? cloned[idx]?.id);
      if (id) applyItem(id, obj);
    });
  } else if (rawFactions && typeof rawFactions === 'object') {
    for (const [k, v] of Object.entries(rawFactions as Record<string, unknown>)) {
      const id = canonicalFactionId(k);
      if (!id) continue;
      if (typeof v === 'number' && Number.isFinite(v)) {
        applyItem(id, { score: v });
      } else if (v && typeof v === 'object') {
        applyItem(id, v as Record<string, unknown>);
      }
    }
  }

  return cloned;
}

export interface ResolvedStoryPack {
  shots: StoryShot[];
  episodeOverride: EpisodeData | null;
  detectedRegionId: string;
}

/**
 * Resolves a story_*.json payload (`shots` array or `{ region, baseline, factions, eras, shots }`)
 * so region (`"india"` vs `"west_bengal"`), era labels, baseline, and faction scores synchronize
 * atomically with the active 3D diorama instead of leaving stale West Bengal data behind.
 */
export function resolveStoryPackFromJson(
  parsed: unknown,
  currentEpisode: EpisodeData,
): ResolvedStoryPack | null {
  const maybeShots = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { shots?: unknown }).shots)
      ? (parsed as { shots: unknown[] }).shots
      : null;

  if (!maybeShots || maybeShots.length === 0) return null;

  const root =
    !Array.isArray(parsed) && parsed && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>)
      : null;

  const rawRegionId =
    root && typeof root.region === 'string'
      ? root.region
      : root && typeof root.regionId === 'string'
        ? root.regionId
        : undefined;

  const hasRegionSpec = Boolean(rawRegionId && rawRegionId.trim());
  const targetRegion = hasRegionSpec
    ? resolveRegionConfig(rawRegionId)
    : resolveRegionConfig(currentEpisode.regionId);
  const baseEpisode = hasRegionSpec
    ? getDefaultEpisodeForRegion(targetRegion.id)
    : currentEpisode;

  const customEras =
    root && Array.isArray(root.eras) && root.eras.every((e) => typeof e === 'string') && root.eras.length > 0
      ? (root.eras as string[])
      : baseEpisode.eras;

  const rawTitle =
    root && typeof root.episodeTitle === 'string' && root.episodeTitle.trim()
      ? root.episodeTitle.trim()
      : root && typeof root.title === 'string' && root.title.trim()
        ? root.title.trim()
        : baseEpisode.episodeTitle;

  const rawFactions = root?.factions ?? root?.models;
  let models = rawFactions
    ? mergeFactionsIntoModels(baseEpisode.models, rawFactions, customEras.length)
    : baseEpisode.models.map((m) => ({ ...m, eras: m.eras.map((e) => ({ ...e })) }));

  let turnZeroBaseline: (EraEntry & { label?: string }) | undefined =
    baseEpisode.turnZeroBaseline ?? targetRegion.startingBaseline;

  const rawBaseline = root?.baseline ?? root?.startingBaseline;
  if (rawBaseline !== undefined) {
    if (typeof rawBaseline === 'number' && Number.isFinite(rawBaseline)) {
      turnZeroBaseline = patchEraEntryWithScore(targetRegion.startingBaseline, rawBaseline);
      models = models.map((m) => ({
        ...m,
        eras: m.eras.map((e, idx) => (idx === 0 ? patchEraEntryWithScore(e, rawBaseline) : e)),
      }));
    } else if (rawBaseline && typeof rawBaseline === 'object') {
      const bObj = rawBaseline as Record<string, unknown>;
      const scoreMapCandidate =
        bObj.scores && typeof bObj.scores === 'object'
          ? (bObj.scores as Record<string, unknown>)
          : bObj;
      const hasPerFactionKeys = Object.keys(scoreMapCandidate).some((k) =>
        ['chatgpt', 'claude', 'grok', 'real', 'gpt', 'realhistory'].includes(canonicalFactionId(k)),
      );

      if (hasPerFactionKeys) {
        models = models.map((m) => {
          const entryVal =
            scoreMapCandidate[m.id] ??
            Object.entries(scoreMapCandidate).find(([k]) => canonicalFactionId(k) === m.id)?.[1];
          if (entryVal === undefined) return m;
          return {
            ...m,
            eras: m.eras.map((e, idx) => (idx === 0 ? patchEraEntryWithScore(e, entryVal) : e)),
          };
        });
      }

      if (
        typeof bObj.econ === 'number' ||
        typeof bObj.food === 'number' ||
        typeof bObj.ind === 'number' ||
        typeof bObj.stab === 'number' ||
        typeof bObj.lit === 'number' ||
        typeof bObj.avg === 'number' ||
        typeof bObj.score === 'number'
      ) {
        const patchedBase = patchEraEntryWithScore(targetRegion.startingBaseline, bObj);
        turnZeroBaseline = {
          ...patchedBase,
          label:
            typeof bObj.label === 'string' && bObj.label.trim()
              ? bObj.label.trim()
              : targetRegion.startingBaseline.label,
        };
        if (!hasPerFactionKeys) {
          models = models.map((m) => ({
            ...m,
            eras: m.eras.map((e, idx) => (idx === 0 ? patchEraEntryWithScore(e, bObj) : e)),
          }));
        }
      }
    }
  }

  const maxEra = Math.max(0, customEras.length - 1);
  const normalizedShots = maybeShots.map((s) => normalizeStoryShot(s, maxEra));

  const needsEpisodeSwitch =
    hasRegionSpec ||
    Boolean(rawFactions) ||
    rawBaseline !== undefined ||
    (root && Array.isArray(root.eras) && root.eras.length > 0) ||
    (root && (typeof root.episodeTitle === 'string' || typeof root.title === 'string'));

  const episodeOverride: EpisodeData | null = needsEpisodeSwitch
    ? {
        ...baseEpisode,
        episodeTitle: rawTitle,
        regionId: targetRegion.id,
        turnZeroBaseline,
        eras: customEras,
        models,
        storyScript: normalizedShots,
      }
    : null;

  return {
    shots: normalizedShots,
    episodeOverride,
    detectedRegionId: targetRegion.id,
  };
}
