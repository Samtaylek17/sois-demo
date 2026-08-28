export const ELIGIBLE_SEGMENTS = ['Mid-Market', 'Enterprise'];

export const PRESETS = {
  baseline: {
    id: 'baseline',
    name: 'Baseline',
    description: 'Canonical HubSpot Q1 2022 growth case.',
    constraints: {
      hiringBudgetK: 45000,
      maxNetNewHeadcount: 180,
      hurdleRateRoiPct: 15,
      hiringRiskTolerance: 'HIGH',
      maxPriceIncreasePct: 15,
      churnTolerancePct: 1,
      pricingRiskTolerance: 'MODERATE',
      eligibleSegments: ELIGIBLE_SEGMENTS,
    },
  },
  growth_push: {
    id: 'growth_push',
    name: 'Growth Push',
    description: 'More capital and tolerance for aggressive expansion.',
    constraints: {
      hiringBudgetK: 60000,
      maxNetNewHeadcount: 240,
      hurdleRateRoiPct: 12,
      hiringRiskTolerance: 'HIGH',
      maxPriceIncreasePct: 15,
      churnTolerancePct: 1.5,
      pricingRiskTolerance: 'HIGH',
      eligibleSegments: ELIGIBLE_SEGMENTS,
    },
  },
  capital_discipline: {
    id: 'capital_discipline',
    name: 'Capital Discipline',
    description: 'A tighter portfolio with higher return requirements.',
    constraints: {
      hiringBudgetK: 25000,
      maxNetNewHeadcount: 80,
      hurdleRateRoiPct: 25,
      hiringRiskTolerance: 'LOW',
      maxPriceIncreasePct: 8,
      churnTolerancePct: 0.5,
      pricingRiskTolerance: 'LOW',
      eligibleSegments: ELIGIBLE_SEGMENTS,
    },
  },
};

export const PRESET_LIST = Object.values(PRESETS);
const RISKS = new Set(['LOW', 'MODERATE', 'HIGH']);

export function cloneConstraints(value) {
  return JSON.parse(JSON.stringify(value));
}

function sameConstraints(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function matchingPreset(constraints) {
  return PRESET_LIST.find((preset) => sameConstraints(constraints, preset.constraints))?.id ?? null;
}

export function validateRunRequest(input) {
  if (!input || typeof input !== 'object') throw new Error('Request body must be an object.');
  const mode = input.mode;
  if (!['replay', 'live'].includes(mode)) throw new Error('mode must be replay or live.');
  const debateRounds = Number(input.debateRounds);
  if (![1, 2].includes(debateRounds)) throw new Error('debateRounds must be 1 or 2.');
  const c = input.constraints;
  if (!c || typeof c !== 'object') throw new Error('constraints are required.');

  const bounded = (key, min, max) => {
    const value = Number(c[key]);
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new Error(`${key} must be between ${min} and ${max}.`);
    }
    return value;
  };
  if (!RISKS.has(c.hiringRiskTolerance) || !RISKS.has(c.pricingRiskTolerance)) {
    throw new Error('Risk tolerance must be LOW, MODERATE, or HIGH.');
  }
  const segments = Array.isArray(c.eligibleSegments) ? c.eligibleSegments : [];
  if (!segments.length || segments.some((segment) => !ELIGIBLE_SEGMENTS.includes(segment))) {
    throw new Error('At least one supported pricing segment is required.');
  }

  const constraints = {
    hiringBudgetK: bounded('hiringBudgetK', 1000, 250000),
    maxNetNewHeadcount: Math.round(bounded('maxNetNewHeadcount', 1, 1000)),
    hurdleRateRoiPct: bounded('hurdleRateRoiPct', 0, 100),
    hiringRiskTolerance: c.hiringRiskTolerance,
    maxPriceIncreasePct: bounded('maxPriceIncreasePct', 0, 30),
    churnTolerancePct: bounded('churnTolerancePct', 0, 10),
    pricingRiskTolerance: c.pricingRiskTolerance,
    eligibleSegments: [...new Set(segments)],
  };
  const presetId = matchingPreset(constraints);
  if (mode === 'replay' && !presetId) throw new Error('Replay requires an unchanged preset. Switch to Live for custom constraints.');
  return { mode, debateRounds, scenarioId: presetId ?? 'custom', constraints };
}
