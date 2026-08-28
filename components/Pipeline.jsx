'use client';

const nodes = [
  ['world', 'World model', 'Company + constraints'],
  ['hiring', 'Hiring agent', '5 functions'],
  ['pricing', 'Pricing agent', '2 segments'],
  ['debate', 'Cross-challenge', 'Tension test'],
  ['orchestrator', 'Orchestrator', 'Portfolio resolve'],
  ['directive', 'Directive', 'Now · Next · Not'],
];

function currentKey(stage, status) {
  if (status === 'complete') return 'directive';
  const value = stage.toLowerCase();
  if (value.includes('independent')) return 'hiring';
  if (value.includes('challenge') || value.includes('rebuttal')) return 'debate';
  if (value.includes('orchestrator')) return 'orchestrator';
  return 'world';
}

export default function Pipeline({ stage, status, hasProposals, hasDirective }) {
  const active = currentKey(stage, status);
  const completed = new Set(['world']);
  if (hasProposals) { completed.add('hiring'); completed.add('pricing'); }
  if (active === 'orchestrator' || hasDirective) completed.add('debate');
  if (hasDirective) completed.add('orchestrator');
  if (status === 'complete') completed.add('directive');
  return (
    <div className="pipeline" aria-label="SOIS analysis pipeline">
      <svg viewBox="0 0 1120 360" role="img" aria-label={`Current stage: ${stage}`}>
        <defs><marker id="labArrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="currentColor"/></marker></defs>
        <path className="pipe-line" d="M155 180h90M395 112h105M395 248h105M652 112h80c40 0 57 28 57 68M652 248h80c40 0 57-28 57-68M861 180h86" markerEnd="url(#labArrow)"/>
        <path className={`debate-loop ${active === 'debate' ? 'is-active' : ''}`} d="M510 87c38-46 112-31 132 4M510 273c38 46 112 31 132-4"/>
        {nodes.map(([key, title, subtitle]) => {
          const positions = { world: [35, 135], hiring: [245, 67], pricing: [245, 203], debate: [500, 135], orchestrator: [735, 125], directive: [947, 135] };
          const [x, y] = positions[key];
          return <g key={key} transform={`translate(${x} ${y})`} className={`pipeline-node node-${key}${active === key ? ' is-active' : ''}${completed.has(key) ? ' is-done' : ''}`}>
            {key === 'orchestrator' ? <path d="M63 0 126 45 63 90 0 45Z"/> : <rect width="120" height="90" rx="18"/>}
            <text x={key === 'orchestrator' ? 63 : 60} y="40">{title}</text><text className="pipeline-sub" x={key === 'orchestrator' ? 63 : 60} y="61">{subtitle}</text>
            {completed.has(key) && <circle className="done-dot" cx={key === 'orchestrator' ? 112 : 108} cy="12" r="8"/>}
          </g>;
        })}
        {status === 'running' && <g className="moving-packet"><circle cx="200" cy="180" r="7"/><circle cx="200" cy="180" r="15"/></g>}
      </svg>
      <div className="pipeline-status"><span className={`status-dot ${status}`}/><b>{status === 'idle' ? 'READY' : status.toUpperCase()}</b><span>{stage}</span></div>
    </div>
  );
}
