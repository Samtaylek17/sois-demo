export const initialRunState = {
  status: 'idle',
  stage: 'World model ready',
  worldModel: null,
  proposals: [],
  challenges: [],
  rebuttals: [],
  logs: [],
  directive: null,
  error: null,
};

export function runReducer(state, event) {
  switch (event.type) {
    case 'reset':
      return initialRunState;
    case 'run_started':
      return { ...initialRunState, status: 'running', stage: event.label ?? 'Starting analysis' };
    case 'world_model':
      return { ...state, worldModel: event.worldModel };
    case 'stage_started':
      return { ...state, stage: event.label };
    case 'progress_log':
      return { ...state, logs: [...state.logs, event.message].slice(-120) };
    case 'round_proposals':
      return { ...state, proposals: [...state.proposals, event] };
    case 'challenge':
      return { ...state, challenges: [...state.challenges, event] };
    case 'rebuttal':
      return { ...state, rebuttals: [...state.rebuttals, event], proposals: [...state.proposals, event] };
    case 'final_directive':
      return { ...state, directive: event.directive, stage: 'Executive directive ready' };
    case 'run_completed':
      return { ...state, status: 'complete', stage: 'Analysis complete' };
    case 'error':
      return { ...state, status: 'error', error: event, stage: 'Run stopped' };
    default:
      return state;
  }
}
