const scenarioOutcomes = {
  baseline: {
    hiringAction: 'HIRE', pricingAction: 'RAISE', roi: 42.8, npv: 4820000,
    pricingRoi: 6840, pricingNpv: 6390000, priceMove: '+4% Mid-Market / +5% Enterprise',
    confidence: 'HIGH', focus: 'Sequence pricing before quota-setting and targeted hiring.',
  },
  growth_push: {
    hiringAction: 'HIRE', pricingAction: 'RAISE', roi: 39.6, npv: 6710000,
    pricingRoi: 7310, pricingNpv: 8240000, priceMove: '+5% Mid-Market / +7% Enterprise',
    confidence: 'MEDIUM', focus: 'Use expanded capital for sales, support, and engineering after repricing.',
  },
  capital_discipline: {
    hiringAction: 'REALLOCATE', pricingAction: 'RAISE', roi: 51.2, npv: 2860000,
    pricingRoi: 4980, pricingNpv: 3970000, priceMove: '+2% Mid-Market / +3% Enterprise',
    confidence: 'HIGH', focus: 'Fund only the highest-NPV roles and protect churn tolerance.',
  },
};

function tool(name, args, result, source = 'REAL CALCULATION — deterministic arithmetic in code') {
  return { name, args, result: JSON.stringify({ ...result, source }) };
}

function hiringProposal(outcome, round = 0) {
  const functions = [
    ['sales', 'HIRE', outcome.roi + 15, outcome.npv * 0.34, 'Account Executive'],
    ['engineering', 'HIRE', outcome.roi + 7, outcome.npv * 0.29, 'Software Engineer'],
    ['support', round ? 'HIRE' : 'PAUSE', outcome.roi - 6, outcome.npv * 0.18, 'Customer Support Representative'],
    ['marketing', 'PAUSE', outcome.roi - 13, outcome.npv * 0.11, 'Marketing Manager'],
    ['ops', 'FREEZE', outcome.roi - 20, outcome.npv * 0.08, 'Operations Manager'],
  ];
  const recs = functions.map(([fn, signal, roi, npv, role]) => ({
    function: fn, signal, roi_pct: Number(roi.toFixed(1)), npv_now_usd: Math.round(npv),
    npv_delta_usd: Math.round(npv * 0.08), rationale: `${role} economics were evaluated against the portfolio hurdle rate.`, roles: signal === 'HIRE' ? [role] : [],
  }));
  return {
    agent_id: 'hiring_agent', action: outcome.hiringAction,
    action_summary: round ? 'Retain priority hires and phase support capacity after pricing changes.' : 'Prioritize high-return sales and engineering capacity.',
    function_recommendations: recs,
    role_priority_list: recs.filter((r) => r.signal === 'HIRE').map((r, i) => ({ rank: i + 1, role: r.roles[0], function: r.function, roi_pct: r.roi_pct, npv_now_usd: r.npv_now_usd, ramp_weeks: i === 0 ? 7 : 10 })),
    market_timing_window: { start: 'Q2 2022', end: 'Q3 2022', rationale: 'Move before labor-market competition further extends time to fill.' },
    conflicts_flagged: ['Pricing changes alter quota capacity and the timing of sales hiring.'],
    roi_forecast: { total_npv_usd: outcome.npv, avg_roi_pct: outcome.roi, time_horizon_quarters: 4, confidence: outcome.confidence, key_assumptions: ['Stable gross margin', 'Role productivity reaches benchmark after ramp'] },
    competitive_rationale: 'A tight technical labor market supports selective early hiring. Competitor posting volume increases the cost of waiting for scarce roles.',
    rebuttal_note: round ? 'The recommendation now sequences support and sales capacity after the pricing rollout while preserving the highest-return engineering hire.' : '',
    grounding_warnings: [],
    reasoning_trace: `STAGE 1 ANALYSIS${round ? ' — REBUTTAL' : ''}\n\nReviewed salary, ramp, productivity, and NPV evidence for all five functions. Sales and engineering clear the hurdle with the strongest near-term NPV. Support capacity is sensitive to the pricing rollout and is therefore sequenced. Marketing and operations do not displace the higher-return roles within the current budget.\n\nFINAL RECOMMENDATION\nOverall Action: ${outcome.hiringAction}\nPortfolio ROI: ${outcome.roi.toFixed(1)}%\nPortfolio NPV: $${outcome.npv.toLocaleString('en-US')}\nThis trace is a sanitized replay artifact; live runs provide the model's complete generated analysis.`,
    tool_calls_made: [
      tool('salary_benchmark', { role: 'Account Executive', region: 'United States', level: 'mid' }, { base_salary_usd: 112000, total_comp_usd: 156800 }, 'MOCK DATA — deterministic placeholder for live salary data'),
      tool('employee_analytics_query', { function: 'sales', metric: 'ramp_time' }, { function: 'sales', median_ramp_weeks: 7 }, 'MOCK DATA — deterministic placeholder for HR analytics'),
      tool('npv_calculator', { annual_revenue_impact_usd: 260000, annual_labor_cost_usd: 156800, ramp_weeks: 7, function: 'sales', role: 'Account Executive' }, { npv_hire_now_usd: Math.round(outcome.npv * 0.34), npv_delta_now_minus_defer_usd: Math.round(outcome.npv * 0.027), impact_multiplier: 1 }),
    ],
  };
}

function pricingProposal(outcome, round = 0) {
  const recs = [
    { function: 'Mid-Market', signal: 'HIRE', roi_pct: outcome.pricingRoi, npv_now_usd: Math.round(outcome.pricingNpv * 0.43), npv_delta_usd: 4, rationale: `${outcome.priceMove}; modeled churn remains inside the configured tolerance.`, roles: [] },
    { function: 'Enterprise', signal: 'HIRE', roi_pct: outcome.pricingRoi + 1220, npv_now_usd: Math.round(outcome.pricingNpv * 0.57), npv_delta_usd: 5, rationale: 'Greater competitor headroom supports a staged increase.', roles: [] },
  ];
  return {
    agent_id: 'pricing_agent', action: outcome.pricingAction,
    action_summary: `${outcome.priceMove} produces the strongest risk-adjusted revenue result.`,
    function_recommendations: recs,
    conflicts_flagged: ['Repricing must precede sales quota and headcount commitments.'],
    roi_forecast: { total_npv_usd: outcome.pricingNpv, avg_roi_pct: outcome.pricingRoi, time_horizon_quarters: 4, confidence: outcome.confidence, key_assumptions: ['Elasticity remains near modeled range', 'Rollout costs stay within estimate'] },
    competitive_rationale: 'HubSpot retains meaningful price headroom to Salesforce in both eligible segments while remaining above lower-cost alternatives.',
    rebuttal_note: round ? 'The revised rollout is staged before hiring commitments and retains a churn checkpoint.' : '',
    grounding_warnings: [],
    reasoning_trace: `STAGE 1 PRICING ANALYSIS${round ? ' — REBUTTAL' : ''}\n\nCompared increases, decreases, and hold scenarios for Mid-Market and Enterprise. The selected increases produce positive net revenue after modeled churn and clear the cost-basis ROI hurdle. A staged rollout preserves an explicit checkpoint before hiring quotas are finalized.\n\nFINAL RECOMMENDATION\nOverall Action: ${outcome.pricingAction}\nSelected move: ${outcome.priceMove}\nCost-basis ROI: ${outcome.pricingRoi.toFixed(0)}%\nThis trace is a sanitized replay artifact; live runs provide the model's complete generated analysis.`,
    tool_calls_made: [
      tool('elasticity_lookup', { segment: 'Mid-Market' }, { price_elasticity: -1.1, base_churn_rate_pct: 1.8 }, 'MOCK DATA — replace with live pricing analytics'),
      tool('churn_model', { segment: 'Mid-Market', price_increase_pct: 4 }, { incremental_churn_pct: 1.6, within_tolerance: true }, 'MOCK DATA — deterministic churn model'),
      tool('revenue_impact_calc', { segment: 'Mid-Market', price_increase_pct: 4 }, { net_revenue_impact_m: Number((outcome.pricingNpv / 1e6 * 0.43).toFixed(3)), recommendation: 'proceed' }),
      tool('pricing_implementation_cost', { segment: 'Mid-Market' }, { implementation_cost_usd: 65000 }, 'MOCK DATA — replace with finance/ops estimate'),
    ],
  };
}

function directive(outcome) {
  return {
    do_now: [`Stage ${outcome.priceMove}`, 'Open the highest-return sales and engineering roles', 'Set a churn checkpoint before quota changes'],
    do_next: ['Recalculate sales capacity after pricing adoption', 'Release support hiring only when leading indicators confirm demand'],
    do_not_do: ['Do not expand operations headcount this quarter', 'Do not reprice SMB customers in this cycle'],
    conflicts_resolved: [outcome.focus],
    sequencing_rationale: outcome.focus,
    portfolio_roi_pct: outcome.roi,
    portfolio_npv_usd: outcome.npv + outcome.pricingNpv,
    confidence: outcome.confidence,
  };
}

export function replayEvents(scenarioId, debateRounds, worldModel) {
  const outcome = scenarioOutcomes[scenarioId];
  if (!outcome) throw new Error(`No replay recording for ${scenarioId}.`);
  const events = [
    { type: 'run_started', label: 'Loading sanitized SOIS recording', mode: 'replay', recordingStatus: 'curated' },
    { type: 'world_model', worldModel },
    { type: 'stage_started', stage: 'independent_analysis', label: 'Round 0 · Independent analysis' },
    { type: 'progress_log', message: 'Hiring Agent is evaluating five functions with deterministic tools.' },
    { type: 'progress_log', message: 'Pricing Agent is comparing increase, hold, and decrease scenarios.' },
    { type: 'round_proposals', roundNumber: 0, hiringProposal: hiringProposal(outcome), pricingProposal: pricingProposal(outcome) },
  ];
  for (let round = 1; round <= debateRounds; round += 1) {
    events.push(
      { type: 'stage_started', stage: 'challenge', label: `Round ${round} · Cross-challenge` },
      { type: 'challenge', roundNumber: round, pricingChallenge: 'The hiring plan commits capacity before pricing-driven churn is observed. Which roles remain above the hurdle if adoption is slower than expected?', hiringChallenge: 'The pricing plan assumes the sales organization can absorb new packaging immediately. How will quota and enablement changes be sequenced?' },
      { type: 'stage_started', stage: 'rebuttal', label: `Round ${round} · Evidence-grounded rebuttals` },
      { type: 'rebuttal', roundNumber: round, hiringProposal: hiringProposal(outcome, round), pricingProposal: pricingProposal(outcome, round) },
    );
  }
  events.push(
    { type: 'stage_started', stage: 'resolution', label: 'Orchestrator · Portfolio resolution' },
    { type: 'final_directive', directive: directive(outcome) },
    { type: 'run_completed', mode: 'replay' },
  );
  return events;
}

export function worldModelSummary(constraints) {
  return {
    company: { company_name: 'HubSpot Inc.', snapshot_date: '2022-03-31', arr_m: 1580, nrr_pct: 113, gross_margin_pct: 80 },
    macro: { tech_unemployment_pct: 1.7, cpi_yoy_pct: 8.5, labor_market_tightness: 'TIGHT' },
    hiring_constraints: {
      total_hiring_budget_k: constraints.hiringBudgetK,
      max_net_new_headcount: constraints.maxNetNewHeadcount,
      hurdle_rate_roi_pct: constraints.hurdleRateRoiPct,
      risk_tolerance: constraints.hiringRiskTolerance,
    },
    pricing_constraints: {
      max_price_increase_pct: constraints.maxPriceIncreasePct,
      churn_tolerance_pct: constraints.churnTolerancePct,
      risk_tolerance: constraints.pricingRiskTolerance,
      segments_eligible: constraints.eligibleSegments,
    },
  };
}
