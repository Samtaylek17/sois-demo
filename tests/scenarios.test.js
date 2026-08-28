import test from 'node:test';
import assert from 'node:assert/strict';
import { cloneConstraints, matchingPreset, PRESETS, validateRunRequest } from '../lib/scenarios.js';
import { replayEvents, worldModelSummary } from '../lib/replays.js';

test('ships the three decision-complete scenario presets', () => {
  assert.equal(PRESETS.baseline.constraints.hiringBudgetK, 45000);
  assert.equal(PRESETS.growth_push.constraints.maxNetNewHeadcount, 240);
  assert.equal(PRESETS.capital_discipline.constraints.hurdleRateRoiPct, 25);
  assert.deepEqual(PRESETS.baseline.constraints.eligibleSegments, ['Mid-Market', 'Enterprise']);
});

test('detects any preset edit and blocks stale replay output', () => {
  const constraints = cloneConstraints(PRESETS.baseline.constraints);
  assert.equal(matchingPreset(constraints), 'baseline');
  constraints.churnTolerancePct = 1.1;
  assert.equal(matchingPreset(constraints), null);
  assert.throws(() => validateRunRequest({ mode: 'replay', debateRounds: 2, constraints }), /unchanged preset/);
});

test('accepts validated custom constraints in live mode', () => {
  const constraints = cloneConstraints(PRESETS.growth_push.constraints);
  constraints.hiringBudgetK = 61000;
  const result = validateRunRequest({ mode: 'live', debateRounds: 1, constraints });
  assert.equal(result.scenarioId, 'custom');
  assert.equal(result.constraints.hiringBudgetK, 61000);
});

test('replay events follow the public SSE contract and requested round count', () => {
  const constraints = PRESETS.baseline.constraints;
  const events = replayEvents('baseline', 2, worldModelSummary(constraints));
  assert.equal(events[0].type, 'run_started');
  assert.equal(events.at(-1).type, 'run_completed');
  assert.equal(events.filter((event) => event.type === 'challenge').length, 2);
  assert.equal(events.filter((event) => event.type === 'rebuttal').length, 2);
  assert.ok(events.some((event) => event.type === 'final_directive'));
});

test('rejects invalid bounds and empty pricing segments', () => {
  const constraints = cloneConstraints(PRESETS.baseline.constraints);
  constraints.hiringBudgetK = -1;
  assert.throws(() => validateRunRequest({ mode: 'live', debateRounds: 1, constraints }), /hiringBudgetK/);
  constraints.hiringBudgetK = 45000;
  constraints.eligibleSegments = [];
  assert.throws(() => validateRunRequest({ mode: 'live', debateRounds: 1, constraints }), /segment/);
});
