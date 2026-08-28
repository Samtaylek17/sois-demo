'use client';

import Link from 'next/link';
import { useMemo, useReducer, useRef, useState } from 'react';
import Pipeline from './Pipeline';
import { initialRunState, runReducer } from '@/lib/event-reducer';
import { cloneConstraints, matchingPreset, PRESETS, PRESET_LIST } from '@/lib/scenarios';

const money = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0, notation: Math.abs(value) >= 1e6 ? 'compact' : 'standard' }).format(value ?? 0);
const number = (value, digits = 0) => Number(value ?? 0).toLocaleString('en-US', { maximumFractionDigits: digits });

function SourceBadge({ source }) {
  const computed = source?.includes('REAL CALCULATION');
  return <span className={`source-badge ${computed ? 'computed' : 'mock'}`}>{computed ? 'CODE-COMPUTED' : 'DETERMINISTIC MOCK'}</span>;
}

function MiniMetric({ label, value, tone }) {
  return <div className={`mini-metric ${tone ?? ''}`}><span>{label}</span><strong>{value}</strong></div>;
}

function ProposalCard({ proposal, title, color }) {
  if (!proposal) return <article className="proposal-card skeleton"><span>Awaiting {title} proposal</span></article>;
  const pricing = proposal.agent_id === 'pricing_agent';
  const displaySignal = (signal) => pricing ? ({ HIRE: 'RAISE', PAUSE: 'HOLD', FREEZE: 'CUT' }[signal] ?? signal) : signal;
  return (
    <article className="proposal-card" style={{ '--agent-color': color }}>
      <header><div><span className="agent-kicker">{title}</span><h3>{proposal.action}</h3></div><span className="confidence">{proposal.roi_forecast?.confidence ?? '—'} confidence</span></header>
      <p className="proposal-summary">{proposal.action_summary}</p>
      <div className="recommendation-list">
        {(proposal.function_recommendations ?? []).map((rec) => <div key={rec.function}><span><b>{rec.function}</b><small>{rec.rationale}</small></span><em className={`signal ${displaySignal(rec.signal).toLowerCase()}`}>{displaySignal(rec.signal)}</em><strong>{number(rec.roi_pct, 1)}%</strong></div>)}
      </div>
      <div className="proposal-totals"><MiniMetric label={pricing ? 'PORTFOLIO VALUE' : 'TOTAL NPV'} value={money(proposal.roi_forecast?.total_npv_usd)} /><MiniMetric label="AVG ROI" value={`${number(proposal.roi_forecast?.avg_roi_pct, 1)}%`} /></div>
      {(proposal.grounding_warnings ?? []).length ? <div className="grounding warning">⚠ {proposal.grounding_warnings.length} grounding warning(s)</div> : <div className="grounding ok">✓ Reported financials grounded against tool calls</div>}
    </article>
  );
}

function ToolAudit({ calls = [] }) {
  return <div className="tool-list">{calls.map((call, index) => {
    let result = call.result;
    if (typeof result === 'string') { try { result = JSON.parse(result); } catch { result = { output: result }; } }
    return <details key={`${call.name}-${index}`}><summary><span>{String(index + 1).padStart(2, '0')}</span><b>{call.name}</b><SourceBadge source={result?.source} /><i>⌄</i></summary><div className="tool-detail"><label>INPUT</label><pre>{JSON.stringify(call.args, null, 2)}</pre><label>RESULT</label><pre>{JSON.stringify(result, null, 2)}</pre></div></details>;
  })}</div>;
}

function EvidencePanel({ proposal, title }) {
  if (!proposal) return null;
  return (
    <section className="evidence-agent">
      <div className="evidence-title"><span>{title}</span><b>{proposal.tool_calls_made?.length ?? 0} tool calls</b></div>
      <details><summary>Full Stage 1 reasoning trace <i>⌄</i></summary><pre className="reasoning-trace">{proposal.reasoning_trace || 'No reasoning trace returned.'}</pre></details>
      <details><summary>Tool inputs and results <i>⌄</i></summary><ToolAudit calls={proposal.tool_calls_made} /></details>
      <details><summary>Structured proposal JSON <i>⌄</i></summary><pre className="reasoning-trace">{JSON.stringify(proposal, null, 2)}</pre></details>
    </section>
  );
}

function ConstraintField({ label, value, onChange, min, max, step = 1, prefix, suffix }) {
  return <label className="constraint-field"><span>{label}</span><div>{prefix && <i>{prefix}</i>}<input type="number" value={value} min={min} max={max} step={step} onChange={(event) => onChange(Number(event.target.value))}/>{suffix && <i>{suffix}</i>}</div></label>;
}

export default function DemoLab() {
  const [theme, setTheme] = useState('dark');
  const [scenarioId, setScenarioId] = useState('baseline');
  const [constraints, setConstraints] = useState(() => cloneConstraints(PRESETS.baseline.constraints));
  const [mode, setMode] = useState('replay');
  const [debateRounds, setDebateRounds] = useState(2);
  const [state, dispatch] = useReducer(runReducer, initialRunState);
  const abortRef = useRef(null);
  const activePreset = matchingPreset(constraints);
  const latest = state.proposals.at(-1);
  const world = state.worldModel;

  const evidence = useMemo(() => ({
    hiring: latest?.hiringProposal,
    pricing: latest?.pricingProposal,
  }), [latest]);

  function selectPreset(id) {
    setScenarioId(id);
    setConstraints(cloneConstraints(PRESETS[id].constraints));
    setMode('replay');
    setDebateRounds(2);
  }

  function editConstraint(key, value) {
    setConstraints((current) => ({ ...current, [key]: value }));
    setScenarioId('custom');
    setMode('live');
    setDebateRounds((rounds) => Math.min(rounds, 1));
  }

  async function startRun() {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    dispatch({ type: 'run_started', label: mode === 'replay' ? 'Opening sanitized recording' : 'Connecting to SOIS' });
    try {
      const response = await fetch('/api/runs/stream', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ mode, scenarioId: activePreset ?? 'custom', debateRounds, constraints }),
      });
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error ?? `Server returned ${response.status}`);
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';
        for (const frame of frames) {
          const line = frame.split('\n').find((item) => item.startsWith('data: '));
          if (line) dispatch(JSON.parse(line.slice(6)));
        }
      }
    } catch (error) {
      if (error.name !== 'AbortError') dispatch({ type: 'error', code: 'client_error', message: error.message });
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }

  function stopRun() {
    abortRef.current?.abort();
    abortRef.current = null;
    dispatch({ type: 'error', code: 'cancelled', message: 'Run cancelled. Results received so far are preserved.' });
  }

  return (
    <main className="lab" data-theme={theme}>
      <header className="lab-nav">
        <Link href="/" className="brand"><span className="brand-mark"><i/><i/><i/></span><span>SOIS</span></Link>
        <div className="run-identity"><b>STRATEGY LAB</b><span>HubSpot Inc. · Q1 2022</span></div>
        <div className="lab-nav-actions"><span className="research-badge">RESEARCH DEMO</span><button className="theme-button" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={`Use ${theme === 'dark' ? 'light' : 'dark'} theme`}>{theme === 'dark' ? '☀' : '☾'}</button></div>
      </header>

      <div className="lab-shell">
        <aside className="control-panel">
          <div className="panel-title"><span>RUN CONFIGURATION</span><small>01</small></div>
          <label className="select-label">SCENARIO PRESET<select value={scenarioId} onChange={(event) => selectPreset(event.target.value)} disabled={state.status === 'running'}>{PRESET_LIST.map((preset) => <option value={preset.id} key={preset.id}>{preset.name}</option>)}{scenarioId === 'custom' && <option value="custom">Custom</option>}</select></label>
          <p className="preset-description">{activePreset ? PRESETS[activePreset].description : 'Custom constraints require a live SOIS run.'}</p>

          <div className="mode-switch" aria-label="Run mode">{['replay', 'live'].map((item) => <button key={item} className={mode === item ? 'active' : ''} disabled={item === 'replay' && !activePreset} onClick={() => { setMode(item); if (item === 'live' && mode !== 'live') setDebateRounds(1); }}>{item === 'replay' ? '▶ Replay' : '● Live'}</button>)}</div>
          {!activePreset && <div className="custom-notice">Custom inputs switched this run to Live mode.</div>}

          <div className="constraint-group"><h3>Hiring portfolio</h3><ConstraintField label="Budget" value={constraints.hiringBudgetK / 1000} min={1} max={250} suffix="M" prefix="$" onChange={(v) => editConstraint('hiringBudgetK', v * 1000)}/><ConstraintField label="Max net-new" value={constraints.maxNetNewHeadcount} min={1} max={1000} onChange={(v) => editConstraint('maxNetNewHeadcount', v)}/><ConstraintField label="ROI hurdle" value={constraints.hurdleRateRoiPct} min={0} max={100} suffix="%" onChange={(v) => editConstraint('hurdleRateRoiPct', v)}/><label className="select-label compact">RISK TOLERANCE<select value={constraints.hiringRiskTolerance} onChange={(e) => editConstraint('hiringRiskTolerance', e.target.value)}>{['LOW','MODERATE','HIGH'].map(v => <option key={v}>{v}</option>)}</select></label></div>
          <div className="constraint-group"><h3>Pricing guardrails</h3><ConstraintField label="Increase ceiling" value={constraints.maxPriceIncreasePct} min={0} max={30} suffix="%" onChange={(v) => editConstraint('maxPriceIncreasePct', v)}/><ConstraintField label="Churn tolerance" value={constraints.churnTolerancePct} min={0} max={10} step={0.1} suffix="%" onChange={(v) => editConstraint('churnTolerancePct', v)}/><label className="select-label compact">RISK TOLERANCE<select value={constraints.pricingRiskTolerance} onChange={(e) => editConstraint('pricingRiskTolerance', e.target.value)}>{['LOW','MODERATE','HIGH'].map(v => <option key={v}>{v}</option>)}</select></label><div className="segment-row"><span>ELIGIBLE</span>{['Mid-Market','Enterprise'].map(segment => <label key={segment}><input type="checkbox" checked={constraints.eligibleSegments.includes(segment)} onChange={(e) => editConstraint('eligibleSegments', e.target.checked ? [...constraints.eligibleSegments, segment] : constraints.eligibleSegments.filter(s => s !== segment))}/>{segment}</label>)}</div></div>
          <div className="round-control"><span>DEBATE ROUNDS</span><div>{[1,2].map(round => <button key={round} className={debateRounds === round ? 'active' : ''} onClick={() => setDebateRounds(round)}>{round}</button>)}</div></div>
          {state.status === 'running' ? <button className="run-button stop" onClick={stopRun}>STOP RUN</button> : <button className="run-button" onClick={startRun}>{state.status === 'complete' ? 'RUN AGAIN' : mode === 'replay' ? 'PLAY RECORDING' : 'RUN SOIS LIVE'} <span>→</span></button>}
          <p className="run-footnote">{mode === 'replay' ? 'Sanitized, curated research replay. No cloud calls.' : 'Uses local ADC credentials. A live run may take several minutes.'}</p>
        </aside>

        <section className="workspace">
          <div className="workspace-topline"><div><span>DECISION FLOW</span><b>{state.stage}</b></div><div className="legend"><span><i className="mock-dot"/> deterministic mock</span><span><i className="calc-dot"/> code-computed</span><span><i className="ai-dot"/> AI synthesis</span></div></div>
          <Pipeline stage={state.stage} status={state.status} hasProposals={state.proposals.length > 0} hasDirective={!!state.directive}/>

          {world && <div className="world-strip"><span>WORLD MODEL</span><MiniMetric label="ARR" value={`$${number(world.company?.arr_m)}M`}/><MiniMetric label="NRR" value={`${number(world.company?.nrr_pct)}%`}/><MiniMetric label="GROSS MARGIN" value={`${number(world.company?.gross_margin_pct)}%`}/><MiniMetric label="TECH UNEMPLOYMENT" value={`${number(world.macro?.tech_unemployment_pct, 1)}%`}/><MiniMetric label="HIRING BUDGET" value={`$${number(world.hiring_constraints?.total_hiring_budget_k / 1000)}M`}/></div>}

          <div className="workspace-grid">
            <div className="proposals-area"><div className="section-bar"><span>AGENT PROPOSALS</span><b>{latest ? `ROUND ${latest.roundNumber}` : 'AWAITING RUN'}</b></div><div className="proposal-grid"><ProposalCard proposal={evidence.hiring} title="HIRING AGENT" color="#18a999"/><ProposalCard proposal={evidence.pricing} title="PRICING AGENT" color="#6f7dea"/></div></div>
            <aside className="activity-panel"><div className="section-bar"><span>LIVE TRACE</span><b>{state.logs.length}</b></div><div className="activity-list">{state.logs.length ? state.logs.map((line, i) => <p key={`${line}-${i}`}><i>{String(i + 1).padStart(2, '0')}</i><span>{line}</span></p>) : <div className="empty-state">Run a scenario to see the agent activity trace.</div>}</div></aside>
          </div>

          {state.challenges.length > 0 && <section className="debate-section"><div className="section-bar"><span>CROSS-CHALLENGE</span><b>{state.challenges.length} ROUND{state.challenges.length > 1 ? 'S' : ''}</b></div>{state.challenges.map((challenge) => <div className="challenge-grid" key={challenge.roundNumber}><article><span>HIRING → PRICING</span><p>{challenge.hiringChallenge}</p></article><article><span>PRICING → HIRING</span><p>{challenge.pricingChallenge}</p></article></div>)}</section>}

          {state.directive && <section className="directive-section"><div className="directive-head"><div><span>ORCHESTRATOR · FINAL DIRECTIVE</span><h2>A sequenced operating decision.</h2></div><div><MiniMetric label="PORTFOLIO ROI" value={`${number(state.directive.portfolio_roi_pct, 1)}%`} tone="green"/><MiniMetric label="PORTFOLIO NPV" value={money(state.directive.portfolio_npv_usd)} tone="blue"/><MiniMetric label="CONFIDENCE" value={state.directive.confidence}/></div></div><div className="directive-grid"><article className="now"><span>DO NOW</span>{state.directive.do_now.map(item => <p key={item}>✓ {item}</p>)}</article><article className="next"><span>DO NEXT</span>{state.directive.do_next.map(item => <p key={item}>→ {item}</p>)}</article><article className="not"><span>DO NOT DO</span>{state.directive.do_not_do.map(item => <p key={item}>× {item}</p>)}</article></div><div className="rationale"><b>SEQUENCING RATIONALE</b><p>{state.directive.sequencing_rationale}</p></div></section>}

          {(evidence.hiring || evidence.pricing) && <section className="evidence-section"><div className="section-bar"><span>EVIDENCE & REASONING</span><b>EXPAND TO INSPECT</b></div><EvidencePanel proposal={evidence.hiring} title="HIRING AGENT"/><EvidencePanel proposal={evidence.pricing} title="PRICING AGENT"/></section>}
          {state.error && <div className="error-banner" role="alert"><div><b>{state.error.code?.replaceAll('_', ' ').toUpperCase()}</b><span>{state.error.message}</span></div><button onClick={() => dispatch({ type: 'reset' })}>Dismiss</button></div>}
        </section>
      </div>
    </main>
  );
}
