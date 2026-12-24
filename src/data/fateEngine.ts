import {
  EraEntry,
  EraFateVerdict,
  FateModelResult,
  FateShock,
  FateShockStat,
  ModelLane,
} from '../types/episode';

export const BENGAL_HISTORICAL_SHOCKS: FateShock[] = [
  {
    era: '1947–1956',
    title: 'Partition Refugee Surge & Jute Cut',
    test: 'food',
    description: 'Border severed mills from raw jute while millions arrived across the Padma.',
  },
  {
    era: '1957–1966',
    title: '1962 Border War & 1965–66 Drought',
    test: 'food',
    description: 'Supply corridors strained under war footing as consecutive failed monsoons hit grain stocks.',
  },
  {
    era: '1967–1971',
    title: 'Naxalbari Revolt & 1971 War Influx',
    test: 'stab',
    description: 'Rural insurgency erupted in the north as ten million refugees crossed during the 1971 war.',
  },
  {
    era: '1972–1981',
    title: 'Farakka Tension & Capital Flight',
    test: 'ind',
    description: 'Factory lockouts, power deficits, and industrial disinvestment tested Bengal’s manufacturing core.',
  },
  {
    era: '1982–1991',
    title: '40-Day Strike Wave & Fiscal Squeeze',
    test: 'econ',
    description: 'General strikes paralysed ports and mills while central fiscal support tightened.',
  },
  {
    era: '1992–2001',
    title: '1997 Asian Crash & Border Clashes',
    test: 'econ',
    description: 'Regional financial contagion froze export credit and rattled cross-border transit.',
  },
  {
    era: '2002–2013',
    title: '2008 Global Crash & Land Protests',
    test: 'stab',
    description: 'Global downturn collided with fierce highway and farmland acquisition blockades.',
  },
  {
    era: '2014–2026',
    title: 'Super-Cyclone Amphan & AI Job Shock',
    test: 'food',
    description: 'Storm surge breached coastal embankments while automation disrupted urban back-office jobs.',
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
  const byIndex = BENGAL_HISTORICAL_SHOCKS[eraIndex];
  if (byIndex) return byIndex;

  const fallbackStats: FateShockStat[] = ['food', 'stab', 'ind', 'econ'];
  return {
    era: eraLabel,
    title: `Historical Stress Test (${eraLabel})`,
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

  if (combined.includes('capital shift') || combined.includes('siliguri')) {
    headline = `${leadModel.name.toUpperCase()} SHIFTS CAPITAL TO SILIGURI`;
    circledPhrase = 'SHIFTS CAPITAL TO SILIGURI';
  } else if (combined.includes('arsenic')) {
    headline = 'ARSENIC DETECTED IN DELTA WELLS';
    circledPhrase = 'ARSENIC DETECTED';
  } else if (combined.includes('cyclone')) {
    headline = 'SUPER-CYCLONE BREACHES SUNDARBANS';
    circledPhrase = 'BREACHES SUNDARBANS';
  } else if (combined.includes('mass detention') || (leadEra.status === 'Crisis' && eraIndex === 2)) {
    headline = `${leadModel.name.toUpperCase()} IMPOSES MASS DETENTIONS AS STABILITY HITS ${leadEra.stab}`;
    circledPhrase = `STABILITY HITS ${leadEra.stab}`;
  } else if (combined.includes('40-day') || combined.includes('strike')) {
    headline = '40-DAY GENERAL STRIKE PARALYSES CALCUTTA';
    circledPhrase = 'PARALYSES CALCUTTA';
  } else if (combined.includes('1997') || combined.includes('asian crash')) {
    headline = '1997 ASIAN CRASH RATTLES HOOGHLY PORTS';
    circledPhrase = 'RATTLES HOOGHLY PORTS';
  } else if (combined.includes('2008') || combined.includes('blockade')) {
    headline = 'HIGHWAY BLOCKADES COLLIDE WITH 2008 CRASH';
    circledPhrase = 'HIGHWAY BLOCKADES';
  } else if (combined.includes('drought') || combined.includes('famine')) {
    headline = 'MONSOON FAILURE BRINGS FAMINE ALERT TO DELTA';
    circledPhrase = 'FAMINE ALERT';
  } else if (combined.includes('rioted') || combined.includes('food riots')) {
    headline = `REFUGEE SURGE & FOOD RIOTS SHAKE ${eraLabel}`;
    circledPhrase = 'FOOD RIOTS';
  } else if (combined.includes('cyber')) {
    headline = 'CYBER-ATTACK STRIKES HALDIA MEGA-PORT SYSTEMS';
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

  return {
    masthead: 'THE BENGAL CHRONICLE',
    subhead: 'MIDNIGHT EDITION',
    issueNumber: `VOL. ${1947 + eraIndex * 10} · NO. ${eraIndex + 1}`,
    dateLine: `CALCUTTA & SILIGURI · ERA ${eraLabel}`,
    headline,
    circledPhrase,
    leadModelName: leadModel.name,
    leadModelColor: leadModel.color,
    leadBody: `${leadEra.crisis} Meanwhile, ${shock.title} tested the delta (${leadEra.policy}) — ${leadModel.name} declared: "${leadEra.quote}"`,
    dispatches,
  };
}
