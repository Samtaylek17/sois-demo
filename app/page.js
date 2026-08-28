import Link from 'next/link';

const stages = [
  ['01', 'World model', 'A dated company snapshot, competitive signals, macro conditions, and operating constraints.'],
  ['02', 'Specialist analysis', 'Hiring and Pricing agents build independent, tool-backed proposals.'],
  ['03', 'Constructive tension', 'The agents challenge the numbers that create portfolio-level conflict.'],
  ['04', 'Executive resolution', 'The orchestrator sequences a single DO NOW / NEXT / NOT DO directive.'],
];

function Mark() {
  return <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>;
}

function HeroGraph() {
  return (
    <div className="hero-graph" aria-label="SOIS decision flow illustration">
      <div className="graph-caption"><span>STRATEGY RUN · HUBSPOT Q1 2022</span><b><i /> replay ready</b></div>
      <svg viewBox="0 0 720 430" role="img" aria-label="World model flows to hiring and pricing agents, then an orchestrator">
        <defs>
          <linearGradient id="heroGlow" x1="0" x2="1"><stop stopColor="#18a999"/><stop offset="1" stopColor="#5d72e8"/></linearGradient>
          <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="#9aa7b8"/></marker>
        </defs>
        <path className="graph-grid" d="M0 86h720M0 172h720M0 258h720M0 344h720M90 0v430M180 0v430M270 0v430M360 0v430M450 0v430M540 0v430M630 0v430"/>
        <path className="graph-line" d="M172 215h76M312 170h72M312 260h72M468 170h65c30 0 45 15 45 45M468 260h65c30 0 45-15 45-45" markerEnd="url(#arrow)"/>
        <g transform="translate(68 171)"><rect width="104" height="88" rx="18"/><text x="52" y="35">WORLD</text><text x="52" y="56">MODEL</text><circle cx="52" cy="73" r="4"/></g>
        <g className="hiring-node" transform="translate(248 129)"><rect width="118" height="82" rx="18"/><text x="59" y="35">HIRING</text><text className="node-sub" x="59" y="57">5 functions</text></g>
        <g className="pricing-node" transform="translate(248 219)"><rect width="118" height="82" rx="18"/><text x="59" y="35">PRICING</text><text className="node-sub" x="59" y="57">2 segments</text></g>
        <path className="challenge-loop" d="M390 149c54-45 100-14 65 35M390 281c54 45 100 14 65-35"/>
        <g className="orchestrator-node" transform="translate(548 167)"><path d="M54 0 108 48 54 96 0 48Z"/><text x="54" y="42">ORCH.</text><text className="node-sub" x="54" y="61">resolve</text></g>
        <g className="pulse"><circle cx="210" cy="215" r="7"/><circle cx="210" cy="215" r="15"/></g>
      </svg>
      <div className="graph-legend"><span><i className="teal"/> code-computed evidence</span><span><i className="blue"/> coordinated decision</span></div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="landing">
      <header className="site-nav">
        <Link href="/" className="brand"><Mark /><span>SOIS</span></Link>
        <nav aria-label="Primary navigation"><a href="#system">System</a><a href="#method">Method</a><a href="#integrity">Research integrity</a></nav>
        <Link href="/demo" className="nav-cta">Launch strategy lab <span>↗</span></Link>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow"><span/> Multi-agent strategic intelligence</p>
          <h1>Strategy that can <em>show its work.</em></h1>
          <p className="hero-lede">SOIS turns company signals into coordinated hiring and pricing decisions. Specialist agents calculate, challenge, revise, and resolve—so the final directive is grounded in evidence instead of intuition alone.</p>
          <div className="hero-actions"><Link className="primary-cta" href="/demo">Explore the interactive demo <span>→</span></Link><a href="#method" className="secondary-cta">See how it works</a></div>
          <div className="hero-proof"><span>✓ Deterministic financial tools</span><span>✓ Structured agent debate</span><span>✓ Code-only grounding pass</span></div>
        </div>
        <HeroGraph />
      </section>

      <section className="section" id="system">
        <div className="section-heading"><p>01 / THE SYSTEM</p><h2>One operating picture.<br/>Multiple expert views.</h2><span>SOIS coordinates specialized judgment without flattening important disagreement.</span></div>
        <div className="agent-cards">
          <article><div className="agent-icon hiring">H</div><p>HIRING AGENT</p><h3>Where should capacity grow?</h3><span>Ranks five functions using salary, ramp time, productivity, ROI, and NPV evidence.</span><div className="tag-row"><b>HIRE</b><b>PAUSE</b><b>FREEZE</b></div></article>
          <article><div className="agent-icon pricing">P</div><p>PRICING AGENT</p><h3>Where does pricing power exist?</h3><span>Tests increases, decreases, churn, elasticity, implementation cost, and competitive headroom.</span><div className="tag-row"><b>RAISE</b><b>HOLD</b><b>CUT</b></div></article>
          <article><div className="agent-icon orch">O</div><p>ORCHESTRATOR</p><h3>What should happen first?</h3><span>Resolves cross-domain tension into a sequenced portfolio directive with explicit exclusions.</span><div className="tag-row"><b>NOW</b><b>NEXT</b><b>NOT DO</b></div></article>
        </div>
      </section>

      <section className="section method" id="method">
        <div className="section-heading"><p>02 / THE METHOD</p><h2>Analysis becomes a decision through tension.</h2><span>Every step leaves an inspectable trail—from source assumptions to the executive sequence.</span></div>
        <div className="stage-list">{stages.map(([n, title, body]) => <article key={n}><b>{n}</b><div><h3>{title}</h3><p>{body}</p></div></article>)}</div>
      </section>

      <section className="integrity" id="integrity">
        <div><p>RESEARCH INTEGRITY</p><h2>The interface distinguishes evidence from inference.</h2></div>
        <div className="integrity-grid"><p><b>Mock input badges</b>Deterministic placeholder market data is labeled honestly.</p><p><b>Computed evidence</b>ROI, NPV, churn, and revenue arithmetic stays inspectable.</p><p><b>Grounding warnings</b>Unverified agent numbers remain visible instead of being silently accepted.</p></div>
      </section>

      <section className="launch-band"><div><p>READY TO RUN THE SYSTEM?</p><h2>Watch the agents build—and defend—a strategy.</h2></div><Link href="/demo">Launch strategy lab <span>→</span></Link></section>
      <footer><span><Mark /> SOIS · Strategic Operating Intelligence System</span><span>PVAMU CREDIT Center research demo</span></footer>
    </main>
  );
}
