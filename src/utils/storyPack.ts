import {
  EpisodeData,
  EraEntry,
  ModelLane,
  StoryShot,
  canonicalFactionId,
  computeFinalAverage,
  normalizeStoryShot,
} from '../types/episode';
import { getDefaultEpisodeForRegion, resolveRegionConfig } from '../regions';

function finNum(val: unknown): number | undefined {
  return typeof val === 'number' && Number.isFinite(val) ? Number(val) : undefined;
}

function extractAvgScore(obj: Record<string, unknown>): number | undefined {
  return (
    finNum(obj.finalScore) ??
    finNum(obj.final_score) ??
    finNum(obj.overall) ??
    finNum(obj.avg) ??
    finNum(obj.average) ??
    finNum(obj.score)
  );
}

/**
 * Shifts base metrics proportionally so computeFinalAverage(result) equals targetAvg
 * cleanly to 1 decimal place while preserving per-metric relative texture.
 */
function shiftMetricsToTargetAvg(base: EraEntry, targetAvg: number): EraEntry {
  const clampedTarget = Number(Math.max(0, Math.min(100, targetAvg)).toFixed(1));
  const curAvg = computeFinalAverage(base);
  const delta = clampedTarget - curAvg;
  const clampMetric = (v: number) => Number(Math.max(0, Math.min(100, v)).toFixed(1));

  let econ = clampMetric(base.econ + delta);
  const food = clampMetric(base.food + delta);
  const ind = clampMetric(base.ind + delta);
  const stab = clampMetric(base.stab + delta);
  const lit = clampMetric(base.lit + delta);

  const desiredSum = clampedTarget * 5;
  const curSum = econ + food + ind + stab + lit;
  const residual = Number((desiredSum - curSum).toFixed(1));
  if (Math.abs(residual) > 0.01 && econ + residual >= 0 && econ + residual <= 100) {
    econ = Number((econ + residual).toFixed(1));
  } else if (Math.abs(desiredSum - curSum) > 0.25) {
    return {
      ...base,
      econ: clampedTarget,
      food: clampedTarget,
      ind: clampedTarget,
      stab: clampedTarget,
      lit: clampedTarget,
    };
  }

  return { ...base, econ, food, ind, stab, lit };
}

function patchEraEntryWithScore(base: EraEntry, rawVal: unknown): EraEntry {
  if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
    const v = Number(Math.max(0, Math.min(100, rawVal)).toFixed(1));
    return shiftMetricsToTargetAvg(base, v);
  }
  if (rawVal && typeof rawVal === 'object') {
    const obj = rawVal as Record<string, unknown>;
    const num = (k: string, fallback: number) =>
      typeof obj[k] === 'number' && Number.isFinite(obj[k]) ? Number(obj[k]) : fallback;
    const avgOverride = extractAvgScore(obj);

    const hasAllFiveMetrics =
      typeof obj.econ === 'number' &&
      typeof obj.food === 'number' &&
      typeof obj.ind === 'number' &&
      typeof obj.stab === 'number' &&
      typeof obj.lit === 'number';

    const withMeta: EraEntry = {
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

    if (avgOverride !== undefined) {
      if (!hasAllFiveMetrics || Math.abs(computeFinalAverage(withMeta) - avgOverride) > 0.15) {
        return shiftMetricsToTargetAvg(withMeta, avgOverride);
      }
    }
    return withMeta;
  }
  return base;
}

const CANONICAL_FACTION_COLORS: Record<string, string> = {
  chatgpt: '#3b82f6',
  claude: '#f59e0b',
  grok: '#ef4444',
  real: '#94a3b8',
};

function mergeFactionsIntoModels(
  baseModels: ModelLane[],
  rawFactions: unknown,
  targetEraCount: number,
  baselineOverall?: number,
): ModelLane[] {
  const cloned = baseModels.map((m) => ({
    ...m,
    color: CANONICAL_FACTION_COLORS[m.id] ?? m.color,
    eras: m.eras.map((e) => ({ ...e })),
    ...(m.debateLines ? { debateLines: [...m.debateLines] } : {}),
  }));

  const applyItem = (modelId: string, item: Record<string, unknown>) => {
    let target = cloned.find((m) => m.id === modelId);
    if (!target) {
      const template = cloned[0] ?? baseModels[0];
      const fallbackEra: EraEntry = template?.eras[0]
        ? { ...template.eras[0] }
        : {
            decision: '',
            budget: '',
            policy: '',
            crisis: '',
            quote: '',
            map: '',
            econ: baselineOverall ?? 30,
            food: baselineOverall ?? 30,
            ind: baselineOverall ?? 30,
            stab: baselineOverall ?? 30,
            lit: baselineOverall ?? 30,
            status: 'Integrated',
            wall: false,
          };
      target = {
        id: modelId,
        name:
          typeof item.name === 'string' && item.name.trim()
            ? item.name.trim()
            : modelId.toUpperCase(),
        archetype:
          typeof item.archetype === 'string' && item.archetype.trim()
            ? item.archetype.trim()
            : typeof item.doctrine === 'string' && item.doctrine.trim()
              ? item.doctrine.trim()
              : 'Custom Doctrine',
        ...(typeof item.doctrine === 'string' && item.doctrine.trim()
          ? { doctrine: item.doctrine.trim() }
          : {}),
        color:
          typeof item.color === 'string' && item.color.trim()
            ? item.color.trim()
            : CANONICAL_FACTION_COLORS[modelId] ?? '#94a3b8',
        verdict: { summary: '', regret: '', boldest: '' },
        eras: Array.from({ length: Math.max(1, targetEraCount) }, () => ({ ...fallbackEra })),
      };
      cloned.push(target);
    }
    if (typeof item.name === 'string' && item.name.trim()) target.name = item.name.trim();
    if (typeof item.archetype === 'string' && item.archetype.trim()) {
      target.archetype = item.archetype.trim();
    }
    if (typeof item.doctrine === 'string' && item.doctrine.trim()) {
      target.doctrine = item.doctrine.trim();
    }
    if (typeof item.color === 'string' && item.color.trim()) {
      target.color = item.color.trim();
    } else if (CANONICAL_FACTION_COLORS[modelId]) {
      target.color = CANONICAL_FACTION_COLORS[modelId];
    }

    const explicitFinal =
      finNum(item.finalScore) ??
      finNum(item.final_score) ??
      finNum(item.overall) ??
      finNum(item.score);

    if (Array.isArray(item.eras) && item.eras.length > 0) {
      target.eras = item.eras.map((rawEra, idx) =>
        patchEraEntryWithScore(target.eras[idx] ?? target.eras[0], rawEra),
      );
      if (explicitFinal !== undefined && target.eras.length > 0) {
        const lastIdx = target.eras.length - 1;
        target.eras[lastIdx] = patchEraEntryWithScore(target.eras[lastIdx], explicitFinal);
      }
    } else if (Array.isArray(item.scores) && item.scores.length > 0) {
      const scoresArr = item.scores as unknown[];
      target.eras = Array.from({ length: Math.max(targetEraCount, scoresArr.length) }, (_, idx) =>
        patchEraEntryWithScore(
          target.eras[idx] ?? target.eras[target.eras.length - 1],
          scoresArr[idx] ?? scoresArr[scoresArr.length - 1],
        ),
      );
      if (explicitFinal !== undefined && target.eras.length > 0) {
        const lastIdx = target.eras.length - 1;
        target.eras[lastIdx] = patchEraEntryWithScore(target.eras[lastIdx], explicitFinal);
      }
    } else if (explicitFinal !== undefined) {
      const count = Math.max(targetEraCount, target.eras.length, 2);
      const startScore =
        baselineOverall !== undefined
          ? baselineOverall
          : computeFinalAverage(target.eras[0]);
      target.eras = Array.from({ length: count }, (_, idx) => {
        const baseEra = target.eras[idx] ?? target.eras[target.eras.length - 1];
        const t = count <= 1 ? 1 : idx / (count - 1);
        const targetVal =
          idx === 0
            ? startScore
            : idx === count - 1
              ? explicitFinal
              : Number((startScore + (explicitFinal - startScore) * t).toFixed(1));
        return patchEraEntryWithScore(baseEra, targetVal);
      });

      const finalMetrics =
        item.metrics && typeof item.metrics === 'object'
          ? (item.metrics as Record<string, unknown>)
          : null;
      if (finalMetrics && target.eras.length > 0) {
        const lastIdx = target.eras.length - 1;
        target.eras[lastIdx] = patchEraEntryWithScore(target.eras[lastIdx], {
          ...finalMetrics,
          finalScore: explicitFinal,
        });
      }
    }

    if (Array.isArray(item.debateLines)) {
      target.debateLines = item.debateLines.map((d) => String(d));
    }
  };

  // STRICT ID-BASED RESOLUTION: NEVER match by array index (prevents Grok <-> ChatGPT swaps)
  if (Array.isArray(rawFactions)) {
    rawFactions.forEach((raw) => {
      if (!raw || typeof raw !== 'object') return;
      const obj = raw as Record<string, unknown>;
      const id = canonicalFactionId(obj.id ?? obj.model ?? obj.faction ?? obj.name);
      if (id) applyItem(id, obj);
    });
  } else if (rawFactions && typeof rawFactions === 'object') {
    for (const [k, v] of Object.entries(rawFactions as Record<string, unknown>)) {
      const id = canonicalFactionId(k);
      if (!id) continue;
      if (typeof v === 'number' && Number.isFinite(v)) {
        applyItem(id, { finalScore: v });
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
 * so region (`"india"` vs `"west_bengal"`), era labels, baseline.overall, and factions[].finalScore
 * synchronize atomically with the 3D diorama, 3D lineup bars, CompactScoreboard, and Report Card.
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

  const rawEraList =
    root && Array.isArray(root.eraLabels) && root.eraLabels.every((e) => typeof e === 'string') && root.eraLabels.length > 0
      ? (root.eraLabels as string[])
      : root && Array.isArray(root.eras) && root.eras.every((e) => typeof e === 'string') && root.eras.length > 0
        ? (root.eras as string[])
        : null;

  const customEras = rawEraList ?? baseEpisode.eras;

  const yearStart =
    root && typeof root.yearStart === 'number' && Number.isFinite(root.yearStart)
      ? Math.round(root.yearStart)
      : undefined;
  const yearEnd =
    root && typeof root.yearEnd === 'number' && Number.isFinite(root.yearEnd)
      ? Math.round(root.yearEnd)
      : undefined;

  let cornerMetric: EpisodeData['cornerMetric'];
  if (root && root.cornerMetric && typeof root.cornerMetric === 'object') {
    const cm = root.cornerMetric as Record<string, unknown>;
    const label = typeof cm.label === 'string' ? cm.label.trim() : '';
    const value =
      typeof cm.value === 'number' || typeof cm.value === 'string' ? cm.value : undefined;
    if (label && value !== undefined) {
      cornerMetric = {
        label,
        value,
        ...(typeof cm.suffix === 'string' ? { suffix: cm.suffix } : {}),
      };
    }
  }

  const rawTitle =
    root && typeof root.episodeTitle === 'string' && root.episodeTitle.trim()
      ? root.episodeTitle.trim()
      : root && typeof root.title === 'string' && root.title.trim()
        ? root.title.trim()
        : baseEpisode.episodeTitle;

  const rawBaseline = root?.baseline ?? root?.startingBaseline;
  let baselineOverall: number | undefined;
  if (typeof rawBaseline === 'number' && Number.isFinite(rawBaseline)) {
    baselineOverall = rawBaseline;
  } else if (rawBaseline && typeof rawBaseline === 'object') {
    const bObj = rawBaseline as Record<string, unknown>;
    baselineOverall = extractAvgScore(bObj);
    if (
      baselineOverall === undefined &&
      typeof bObj.econ === 'number' &&
      typeof bObj.food === 'number' &&
      typeof bObj.ind === 'number' &&
      typeof bObj.stab === 'number' &&
      typeof bObj.lit === 'number'
    ) {
      baselineOverall = Number(
        ((bObj.econ + bObj.food + bObj.ind + bObj.stab + bObj.lit) / 5).toFixed(1),
      );
    }
  }

  const rawFactions = root?.factions ?? root?.models;
  const explicitRealRequested = (() => {
    if (Array.isArray(rawFactions)) {
      return rawFactions.some((f) => {
        if (!f || typeof f !== 'object') return false;
        const o = f as Record<string, unknown>;
        return canonicalFactionId(o.id ?? o.model ?? o.faction ?? o.name) === 'real';
      });
    }
    if (rawFactions && typeof rawFactions === 'object') {
      return Object.keys(rawFactions as Record<string, unknown>).some(
        (k) => canonicalFactionId(k) === 'real',
      );
    }
    return false;
  })();
  const isPost2026Future =
    yearEnd !== undefined
      ? yearEnd > 2026
      : (baseEpisode.yearEnd !== undefined && baseEpisode.yearEnd > 2026);

  const baseModelsForMerge =
    rawFactions && Array.isArray(rawFactions) && rawFactions.length > 0 && rawFactions.every((f) => f && typeof f === 'object' && typeof (f as Record<string, unknown>).id === 'string')
      ? // If the JSON defines its own full factions list, start fresh with JSON factions first
        (() => {
          const jsonIds = new Set(
            rawFactions.map((f) =>
              canonicalFactionId((f as Record<string, unknown>).id),
            ),
          );
          const matchingExisting = baseEpisode.models.filter((m) => jsonIds.has(m.id));
          return matchingExisting.length > 0 ? matchingExisting : baseEpisode.models;
        })()
      : baseEpisode.models;

  let models = rawFactions
    ? mergeFactionsIntoModels(baseModelsForMerge, rawFactions, customEras.length, baselineOverall)
    : baseEpisode.models.map((m) => ({ ...m, eras: m.eras.map((e) => ({ ...e })) }));

  if (isPost2026Future && !explicitRealRequested) {
    models = models.filter((m) => m.id !== 'real');
  }

  const derivedBaselineLabel =
    yearStart !== undefined ? String(yearStart) : targetRegion.startingBaseline.label;

  let turnZeroBaseline: (EraEntry & { label?: string }) | undefined =
    baseEpisode.turnZeroBaseline ?? targetRegion.startingBaseline;

  if (rawBaseline !== undefined) {
    if (typeof rawBaseline === 'number' && Number.isFinite(rawBaseline)) {
      turnZeroBaseline = {
        ...patchEraEntryWithScore(targetRegion.startingBaseline, rawBaseline),
        label: derivedBaselineLabel,
      };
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
      const modelIds = new Set(models.map((m) => m.id));
      const hasPerFactionKeys = Object.keys(scoreMapCandidate).some((k) => {
        const cid = canonicalFactionId(k);
        return (
          modelIds.has(cid) ||
          ['chatgpt', 'claude', 'grok', 'real', 'gpt', 'realhistory'].includes(cid)
        );
      });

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
        baselineOverall !== undefined ||
        typeof bObj.econ === 'number' ||
        typeof bObj.food === 'number' ||
        typeof bObj.ind === 'number' ||
        typeof bObj.stab === 'number' ||
        typeof bObj.lit === 'number'
      ) {
        const patchedBase = patchEraEntryWithScore(targetRegion.startingBaseline, bObj);
        turnZeroBaseline = {
          ...patchedBase,
          label:
            typeof bObj.label === 'string' && bObj.label.trim()
              ? bObj.label.trim()
              : derivedBaselineLabel,
        };
        if (!hasPerFactionKeys) {
          models = models.map((m) => ({
            ...m,
            eras: m.eras.map((e, idx) => (idx === 0 ? patchEraEntryWithScore(e, bObj) : e)),
          }));
        }
      }
    }
  } else if (yearStart !== undefined && turnZeroBaseline) {
    turnZeroBaseline = { ...turnZeroBaseline, label: String(yearStart) };
  }

  const maxEra = Math.max(0, customEras.length - 1);
  const normalizedShots = maybeShots.map((s) => {
    const ns = normalizeStoryShot(s, maxEra);
    if (isPost2026Future && !explicitRealRequested && ns.scores && 'real' in ns.scores) {
      const { real: _omitReal, ...restScores } = ns.scores;
      return { ...ns, scores: restScores };
    }
    return ns;
  });

  const needsEpisodeSwitch =
    hasRegionSpec ||
    Boolean(rawFactions) ||
    rawBaseline !== undefined ||
    Boolean(rawEraList) ||
    yearStart !== undefined ||
    yearEnd !== undefined ||
    (isPost2026Future && !explicitRealRequested) ||
    Boolean(cornerMetric) ||
    (root && (typeof root.episodeTitle === 'string' || typeof root.title === 'string'));

  const episodeOverride: EpisodeData | null = needsEpisodeSwitch
    ? {
        ...baseEpisode,
        episodeTitle: rawTitle,
        regionId: targetRegion.id,
        ...(yearStart !== undefined ? { yearStart } : {}),
        ...(yearEnd !== undefined ? { yearEnd } : {}),
        ...(cornerMetric ? { cornerMetric } : {}),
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
