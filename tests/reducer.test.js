import test from 'node:test';
import assert from 'node:assert/strict';
import { initialRunState, runReducer } from '../lib/event-reducer.js';

test('reduces a complete multi-round run without losing prior evidence', () => {
  const events = [
    { type: 'run_started', label: 'Start' },
    { type: 'world_model', worldModel: { company: { company_name: 'HubSpot' } } },
    { type: 'progress_log', message: 'Working' },
    { type: 'round_proposals', roundNumber: 0 },
    { type: 'challenge', roundNumber: 1 },
    { type: 'rebuttal', roundNumber: 1 },
    { type: 'challenge', roundNumber: 2 },
    { type: 'rebuttal', roundNumber: 2 },
    { type: 'final_directive', directive: { confidence: 'HIGH' } },
    { type: 'run_completed' },
  ];
  const state = events.reduce(runReducer, initialRunState);
  assert.equal(state.status, 'complete');
  assert.equal(state.proposals.length, 3);
  assert.equal(state.challenges.length, 2);
  assert.equal(state.logs[0], 'Working');
  assert.equal(state.directive.confidence, 'HIGH');
});

test('keeps partial results when a run errors', () => {
  let state = runReducer(initialRunState, { type: 'run_started' });
  state = runReducer(state, { type: 'round_proposals', roundNumber: 0 });
  state = runReducer(state, { type: 'error', code: 'quota_exhausted', message: 'Retry later' });
  assert.equal(state.status, 'error');
  assert.equal(state.proposals.length, 1);
  assert.equal(state.error.code, 'quota_exhausted');
});
