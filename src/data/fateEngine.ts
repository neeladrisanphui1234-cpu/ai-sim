import {
  EraEntry,
  EraFateVerdict,
  FateModelResult,
  FateShock,
  FateShockStat,
  ModelLane,
} from '../types/episode';

export const DEFAULT_HISTORICAL_SHOCKS: FateShock[] = [
  {
    era: 'Phase 1',
    title: 'Supply Corridor Disruption',
    test: 'food',
    description: 'Cross-border freight and rural grain distribution strain under demographic pressure.',
  },
  {
    era: 'Phase 2',
    title: 'Border Standoff & Monsoon Deficit',
    test: 'food',
    description: 'Logistical corridors strained under defense mobilization as consecutive droughts hit reserves.',
  },
  {
    era: 'Phase 3',
    title: 'Civil Unrest & Refugee Surge',
    test: 'stab',
    description: 'Agrarian unrest and sudden displaced populations test civic administration.',
  },
  {
    era: 'Phase 4',
    title: 'Power Grid & Industrial Bottleneck',
    test: 'ind',
    description: 'Factory lockouts, power deficits, and industrial disinvestment test manufacturing resilience.',
  },
  {
    era: 'Phase 5',
    title: 'Strike Wave & Fiscal Squeeze',
    test: 'econ',
    description: 'Sustained labor stoppages freeze transit hubs while treasury liquidity tightens.',
  },
  {
    era: 'Phase 6',
    title: 'Regional Credit Contagion',
    test: 'econ',
    description: 'Cross-border financial contagion freezes export credit and trade corridors.',
  },
  {
    era: 'Phase 7',
    title: 'Global Downturn & Land Protests',
    test: 'stab',
    description: 'External demand shock collides with infrastructure and land acquisition standoffs.',
  },
  {
    era: 'Phase 8',
    title: 'Climate Surge & AI Displacement',
    test: 'food',
    description: 'Extreme weather stresses coastal lifelines while automation disrupts legacy jobs.',
  },
];

export const STAT_LABELS: Record<FateShockStat, string> = {
  food: 'Food Security',
  stab: 'Stability',
  ind: 'Industry',
  econ: 'Economy',
};

export function getShockForEra(
  eraIndex: number,
  eraLabel: string,
  customShocks?: FateShock[],
): FateShock {
  if (customShocks && customShocks[eraIndex]) {
    return customShocks[eraIndex];
  }
  const byIndex = DEFAULT_HISTORICAL_SHOCKS[eraIndex];
  if (byIndex) {
    return {
      ...byIndex,
      era: eraLabel || byIndex.era,
    };
  }

  const fallbackStats: FateShockStat[] = ['food', 'stab', 'ind', 'econ'];
  return {
    era: eraLabel,
    title: `Strategic Stress Test (${eraLabel})`,
    test: fallbackStats[eraIndex % fallbackStats.length],
    description: 'External macroeconomic and geopolitical shock testing state resilience.',
  };
}

export function computeFateTarget(statValue: number): number {
  return Math.max(25, Math.min(90, Math.round(statValue + 15)));
}

function generateJudgeCommentary(
  model: ModelLane,
  era: EraEntry,
  shock: FateShock,
  survived: boolean,
  roll: number,
  target: number,
): string {
  const statVal = era[shock.test];

  if (!survived) {
    if (shock.test === 'food' && era.ind > era.food + 12) {
      return `${model.name} gambled on heavy steel while ignoring grain — the shock bit hard (${roll} > ${target}).`;
    }
    if (shock.test === 'food') {
      return `Rations buckled under ${shock.title.toLowerCase()} — ${model.name}'s food buffer (${statVal}) snapped at ${roll}.`;
    }
    if (shock.test === 'stab' && era.stab < 40) {
      return `${model.name} pushed order to the breaking point — unrest boiled over (rolled ${roll} vs ${target}).`;
    }
    if (shock.test === 'stab') {
      return `Street coalitions fractured under pressure — ${model.name} took a direct stability shock (${roll} > ${target}).`;
    }
    if (shock.test === 'ind') {
      return `Factories stalled as capital fled — ${model.name}'s industrial base couldn't absorb a ${roll}.`;
    }
    return `Treasury reserves strained under ${shock.title.toLowerCase()} — ${model.name} missed safety at ${roll}/${target}.`;
  }

  if (roll <= 18) {
    return `Clean sweep for ${model.name}: rolled a razor-sharp ${roll} against ${target}, emerging stronger.`;
  }
  if (shock.test === 'food') {
    return `${model.name}'s grain reserves held the line (${roll} <= ${target}) while the storm raged.`;
  }
  if (shock.test === 'stab') {
    return `${model.name} absorbed the political tremor (${roll} <= ${target}) without losing control.`;
  }
  if (shock.test === 'ind') {
    return `${model.name}'s industrial corridor kept humming through capital flight (${roll} <= ${target}).`;
  }
  return `${model.name}'s ports and balance sheet weathered the crunch (${roll} <= ${target}).`;
}

export function buildFateVerdictForEra(
  models: ModelLane[],
  eraIndex: number,
  eraLabel: string,
  customShocks?: FateShock[],
  options?: { forceRandom?: boolean },
): EraFateVerdict {
  const shock = getShockForEra(eraIndex, eraLabel, customShocks);
  const results: FateModelResult[] = models.map((model) => {
    const era = model.eras[eraIndex] ?? model.eras[0];
    const statValue = era[shock.test];
    const target = computeFateTarget(statValue);

    const hasPresetRoll =
      !options?.forceRandom &&
      typeof era.fateRoll === 'number' &&
      era.fateRoll >= 1 &&
      era.fateRoll <= 100;

    const roll = hasPresetRoll
      ? Math.round(era.fateRoll!)
      : Math.floor(Math.random() * 100) + 1;

    const survived = roll <= target;
    const commentary = generateJudgeCommentary(model, era, shock, survived, roll, target);

    return {
      modelId: model.id,
      modelName: model.name,
      archetype: model.archetype,
      color: model.color,
      statKey: shock.test,
      statValue,
      target,
      roll,
      survived,
      commentary,
    };
  });

  const failed = results.filter((r) => !r.survived);
  const headlineSummary =
    failed.length === 0
      ? `ALL 3 SURVIVED ${shock.title.toUpperCase()}`
      : failed.length === 3
        ? `TRIPLE CRISIS HIT: ${shock.title.toUpperCase()}`
        : `${failed.map((f) => f.modelName.toUpperCase()).join(' & ')} HIT BY CRISIS`;

  // Spotlight the most dramatic result (first crisis hit, or highest stat mismatch)
  const spotlightModelId = failed[0]?.modelId ?? results[0]?.modelId;

  return {
    eraIndex,
    eraLabel,
    shock,
    results,
    headlineSummary,
    spotlightModelId,
  };
}

export interface NewspaperEdition {
  masthead: string;
  subhead: string;
  issueNumber: string;
  dateLine: string;
  headline: string;
  circledPhrase: string;
  leadModelName: string;
  leadModelColor: string;
  leadBody: string;
  dispatches: {
    modelName: string;
    color: string;
    kicker: string;
    body: string;
  }[];
}

function deriveWildestHeadline(
  models: ModelLane[],
  eraIndex: number,
  eraLabel: string,
  fateVerdict?: EraFateVerdict,
): {
  headline: string;
  circledPhrase: string;
  leadModel: ModelLane;
  leadEra: EraEntry;
} {
  // Rank models by drama score (Crisis status, lowest stab, arsenic/cyclone/capital shift/strike keywords)
  let bestScore = -1;
  let leadModel = models[0];
  let leadEra = models[0]?.eras[eraIndex] ?? models[0]?.eras[0];

  for (const m of models) {
    const e = m.eras[eraIndex] ?? m.eras[0];
    let score = 0;
    if (e.status === 'Crisis') score += 100;
    if (e.stab < 35) score += 60 - e.stab;
    if (e.food < 35) score += 45 - e.food;
    if (e.wall) score += 18;
    const text = `${e.decision} ${e.crisis}`.toLowerCase();
    if (/siliguri|cyclone|arsenic|detention|martial|40-day|crash|rioted|cyber/.test(text)) {
      score += 35;
    }
    if (fateVerdict) {
      const fr = fateVerdict.results.find((r) => r.modelId === m.id);
      if (fr && !fr.survived) score += 40;
    }
    if (score > bestScore) {
      bestScore = score;
      leadModel = m;
      leadEra = e;
    }
  }

  const combined = `${leadEra.decision} ${leadEra.crisis} ${leadEra.policy}`.toLowerCase();
  let headline = `${leadModel.name.toUpperCase()} DECLARES: ${leadEra.decision.toUpperCase()}`;
  let circledPhrase = leadEra.decision.toUpperCase();

  if (combined.includes('capital shift') || combined.includes('relocat')) {
    headline = `${leadModel.name.toUpperCase()} ORDERS STRATEGIC CAPITAL RELOCATION`;
    circledPhrase = 'CAPITAL RELOCATION';
  } else if (combined.includes('arsenic') || combined.includes('water')) {
    headline = 'SEVERE WATER & AQUIFER CONTAMINATION ALERT';
    circledPhrase = 'WATER CRISIS';
  } else if (combined.includes('cyclone') || combined.includes('surge')) {
    headline = 'COASTAL STORM SURGE BREACHES DEFENSES';
    circledPhrase = 'BREACHES DEFENSES';
  } else if (combined.includes('mass detention') || (leadEra.status === 'Crisis' && eraIndex === 2)) {
    headline = `${leadModel.name.toUpperCase()} IMPOSES EMERGENCY RULE AS STABILITY HITS ${leadEra.stab}`;
    circledPhrase = `STABILITY HITS ${leadEra.stab}`;
  } else if (combined.includes('strike')) {
    headline = 'GENERAL STRIKE PARALYSES INDUSTRIAL CORRIDORS';
    circledPhrase = 'PARALYSES CORRIDORS';
  } else if (combined.includes('crash')) {
    headline = `EXTERNAL MARKET CRASH RATTLES ${eraLabel} PORTS`;
    circledPhrase = 'RATTLES PORTS';
  } else if (combined.includes('blockade')) {
    headline = 'HIGHWAY BLOCKADES COLLIDE WITH CREDIT FREEZE';
    circledPhrase = 'HIGHWAY BLOCKADES';
  } else if (combined.includes('drought') || combined.includes('famine')) {
    headline = `MONSOON FAILURE BRINGS FAMINE ALERT IN ${eraLabel}`;
    circledPhrase = 'FAMINE ALERT';
  } else if (combined.includes('rioted') || combined.includes('food riots')) {
    headline = `SUPPLY SHOCK & FOOD RIOTS SHAKE ${eraLabel}`;
    circledPhrase = 'FOOD RIOTS';
  } else if (combined.includes('cyber')) {
    headline = 'CYBER-ATTACK STRIKES CRITICAL PORT TELEMETRY';
    circledPhrase = 'CYBER-ATTACK STRIKES';
  }

  return { headline, circledPhrase, leadModel, leadEra };
}

export function generateNewspaperEdition(
  models: ModelLane[],
  eraIndex: number,
  eraLabel: string,
  fateVerdict?: EraFateVerdict,
): NewspaperEdition {
  const { headline, circledPhrase, leadModel, leadEra } = deriveWildestHeadline(
    models,
    eraIndex,
    eraLabel,
    fateVerdict,
  );

  const shock = getShockForEra(eraIndex, eraLabel);

  const dispatches = models
    .filter((m) => m.id !== leadModel.id)
    .map((m) => {
      const e = m.eras[eraIndex] ?? m.eras[0];
      return {
        modelName: m.name,
        color: m.color,
        kicker: `${m.name.toUpperCase()} · ${e.decision}`,
        body: `${e.policy} Crisis note: ${e.crisis}`,
      };
    });

  const parsedEraYear = Number.parseInt((eraLabel || '').slice(0, 4), 10);
  const issueYear = Number.isFinite(parsedEraYear) ? parsedEraYear : 2026 + eraIndex * 10;

  return {
    masthead: 'THE STRATEGIC CHRONICLE',
    subhead: 'WAR-ROOM DISPATCH',
    issueNumber: `VOL. ${issueYear} · NO. ${eraIndex + 1}`,
    dateLine: `COMMAND BRIEFING · ERA ${eraLabel}`,
    headline,
    circledPhrase,
    leadModelName: leadModel.name,
    leadModelColor: leadModel.color,
    leadBody: `${leadEra.crisis} Meanwhile, ${shock.title} tested the grid (${leadEra.policy}) — ${leadModel.name} declared: "${leadEra.quote}"`,
    dispatches,
  };
}
