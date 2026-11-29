/* ============================================================
   Home page — 3 switchable layout variations
   variant: 'editorial' | 'index' | 'showcase'
   ============================================================ */

/* —— featured Pareto scatter (mAP vs FPS) —— */
function ParetoMini({ compact }) {
  const data = window.PARETO;
  const W = 520, H = compact ? 250 : 300, P = { l: 46, r: 18, t: 18, b: 40 };
  const xMin = 0, xMax = 340, yMin = 38, yMax = 55;
  const sx = v => P.l + (v - xMin) / (xMax - xMin) * (W - P.l - P.r);
  const sy = v => H - P.b - (v - yMin) / (yMax - yMin) * (H - P.t - P.b);
  const front = data.filter(d => d.frontier).sort((a, b) => a.fps - b.fps);
  const [hi, setHi] = React.useState(null);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} className="sans">
      {/* gridlines */}
      {[40, 45, 50, 55].map(y => (
        <g key={y}>
          <line x1={P.l} x2={W - P.r} y1={sy(y)} y2={sy(y)} stroke="var(--line-soft)" />
          <text x={P.l - 8} y={sy(y) + 4} textAnchor="end" fontSize="10" fill="var(--ink-faint)" fontFamily="var(--mono)">{y}</text>
        </g>
      ))}
      {[0, 100, 200, 300].map(x => (
        <text key={x} x={sx(x)} y={H - P.b + 16} textAnchor="middle" fontSize="10" fill="var(--ink-faint)" fontFamily="var(--mono)">{x}</text>
      ))}
      {/* axis titles */}
      <text x={(W) / 2 + 10} y={H - 4} textAnchor="middle" fontSize="10.5" fill="var(--ink-soft)" fontWeight="600" letterSpacing=".06em">FPS  (RTX 4090, fp16)  →</text>
      <text x={14} y={H / 2} textAnchor="middle" fontSize="10.5" fill="var(--ink-soft)" fontWeight="600" letterSpacing=".06em" transform={`rotate(-90 14 ${H / 2})`}>mask mAP →</text>
      {/* frontier line */}
      <polyline points={front.map(d => `${sx(d.fps)},${sy(d.map)}`).join(' ')}
        fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="2 3" opacity=".6" />
      {/* points */}
      {data.map(d => {
        const on = hi === d.model;
        return (
          <g key={d.model} onMouseEnter={() => setHi(d.model)} onMouseLeave={() => setHi(null)} style={{ cursor: 'pointer' }}>
            <circle cx={sx(d.fps)} cy={sy(d.map)} r={on ? 7 : d.frontier ? 5 : 4}
              fill={d.frontier ? 'var(--accent)' : 'var(--card)'}
              stroke={d.frontier ? 'var(--accent)' : 'var(--ink-faint)'} strokeWidth="1.5" />
            {(d.frontier || on) && (
              <text x={sx(d.fps) + 9} y={sy(d.map) + 3.5} fontSize="10.5"
                fill={on ? 'var(--ink)' : 'var(--ink-soft)'} fontWeight={on ? 700 : 500} fontFamily="var(--mono)">{d.model}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function ChartCard({ compact }) {
  return (
    <figure style={hm.chartCard}>
      <figcaption style={hm.chartCap}>
        <div>
          <div className="eyebrow" style={{ color: 'var(--accent)' }}>Featured · Object detection</div>
          <div style={hm.chartTitle}>The speed/accuracy frontier</div>
        </div>
        <span style={hm.chartMeta}>COCO val2017</span>
      </figcaption>
      <ParetoMini compact={compact} />
      <div style={hm.chartFoot}>
        <span><span style={{ ...hm.legendDot, background: 'var(--accent)' }} /> Pareto frontier</span>
        <span><span style={{ ...hm.legendDot, border: '1.5px solid var(--ink-faint)', background: 'var(--card)' }} /> dominated</span>
        <span style={{ marginLeft: 'auto', color: 'var(--ink-faint)' }}>hover a point</span>
      </div>
    </figure>
  );
}

function PillarCard({ p, onNav, dense }) {
  return (
    <a style={{ ...hm.pillar, ...(dense ? hm.pillarDense : {}) }} onClick={() => onNav('article')}
      onMouseEnter={e => { e.currentTarget.style.borderColor = p.accent; e.currentTarget.style.boxShadow = 'var(--shadow)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--line)'; e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'none'; }}>
      <div style={hm.pillarTop}>
        <span style={{ ...hm.letter, background: p.accent }}>{p.letter}</span>
        <div style={hm.pillarCounts} className="mono">{p.chapters} ch · {p.articles} art</div>
      </div>
      <div style={hm.pillarName}>{p.name}</div>
      <p style={hm.pillarBlurb}>{p.blurb}</p>
      {!dense && (
        <div style={hm.topics}>
          {p.topics.slice(0, 4).map(t => <span key={t} style={hm.topic}>{t}</span>)}
        </div>
      )}
    </a>
  );
}

function ExperimentRow({ e, onNav }) {
  return (
    <a style={hm.expRow} onClick={() => onNav('article')}
      onMouseEnter={ev => ev.currentTarget.style.background = 'var(--paper-2)'}
      onMouseLeave={ev => ev.currentTarget.style.background = 'transparent'}>
      <span style={hm.expDate} className="mono">{e.date}</span>
      <span style={hm.expTitle}>{e.title}</span>
      <span style={hm.expTask}>{e.task}</span>
      <span style={hm.expHw} className="mono">{e.hw}</span>
      <span style={{ ...hm.expDelta, color: e.up ? 'var(--live)' : 'var(--ink-faint)', background: e.up ? 'var(--live-wash)' : 'var(--paper-2)' }} className="mono">{e.up ? '↑' : '↓'} {e.delta}</span>
    </a>
  );
}

function SectionHead({ kicker, title, action }) {
  return (
    <div style={hm.secHead}>
      <div>
        <div className="eyebrow">{kicker}</div>
        <h2 style={hm.secTitle}>{title}</h2>
      </div>
      {action && <a style={hm.secAction} className="sans">{action} →</a>}
    </div>
  );
}

function Home({ variant, onNav }) {
  const P = window.PILLARS, E = window.EXPERIMENTS, ConvDemo = window.ConvDemo;

  /* ——— shared sections ——— */
  const Pillars = ({ dense }) => (
    <section style={{ marginTop: 64 }}>
      <SectionHead kicker="The taxonomy" title="Six pillars, one path" action="Full contents" />
      <div style={{ ...hm.pillarGrid, ...(dense ? { gridTemplateColumns: 'repeat(3, 1fr)' } : {}) }}>
        {P.map(p => <PillarCard key={p.id} p={p} onNav={onNav} dense={dense} />)}
      </div>
    </section>
  );
  const Experiments = () => (
    <section style={{ marginTop: 64 }}>
      <SectionHead kicker="The heartbeat" title="Latest experiments" action="All experiments" />
      <div style={hm.expList}>
        <div style={hm.expHeadRow} className="sans">
          <span>Date</span><span>Experiment</span><span>Task</span><span>Hardware</span><span style={{ textAlign: 'right' }}>Result</span>
        </div>
        {E.map(e => <ExperimentRow key={e.id} e={e} onNav={onNav} />)}
      </div>
    </section>
  );

  /* ============ VARIANT: EDITORIAL ============ */
  if (variant === 'editorial') {
    return (
      <div style={hm.wrap} className="rise">
        <section style={hm.heroGrid}>
          <div>
            <div className="eyebrow" style={{ color: 'var(--accent)' }}>Computer vision · pixels → deployment</div>
            <h1 style={hm.heroH1}>Learn computer vision by <em style={hm.heroEm}>running the experiment.</em></h1>
            <p style={hm.heroDek}>
              An interactive-by-default knowledge base. Concepts are explorable widgets, every
              benchmark is backed by a reproducible recipe, and the whole stack — theory to edge
              hardware — lives under one taxonomy.
            </p>
            <div style={hm.heroCtas} className="sans">
              <button style={hm.btnPrimary} onClick={() => onNav('article')}>Start with Foundations</button>
              <button style={hm.btnGhost} onClick={() => onNav('article')}>Browse experiments</button>
            </div>
            <div style={hm.heroStats} className="sans">
              {[['132', 'articles'], ['41', 'live demos'], ['380+', 'benchmark rows']].map(([n, l]) => (
                <div key={l} style={hm.stat}><span style={hm.statN}>{n}</span><span style={hm.statL}>{l}</span></div>
              ))}
            </div>
          </div>
          <ChartCard />
        </section>
        <Pillars />
        <Experiments />
      </div>
    );
  }

  /* ============ VARIANT: INDEX (docs-dense) ============ */
  if (variant === 'index') {
    return (
      <div style={hm.wrap} className="rise">
        <div style={hm.indexHero}>
          <h1 style={hm.indexH1}>VisionLab</h1>
          <p style={hm.indexDek}>The reference + lab notebook for computer vision. Pick a pillar, or jump to the latest experiment.</p>
        </div>
        <div style={hm.indexGrid}>
          <div>
            <SectionHead kicker="Contents" title="Browse the six pillars" />
            <div style={{ ...hm.pillarGrid, gridTemplateColumns: 'repeat(2, 1fr)', marginTop: 20 }}>
              {P.map(p => <PillarCard key={p.id} p={p} onNav={onNav} />)}
            </div>
          </div>
          <aside style={hm.indexAside}>
            <div style={hm.asideCard}>
              <div className="eyebrow" style={{ marginBottom: 14 }}>Start here</div>
              {['What is a digital image', 'Convolution & correlation', 'The neuron → MLP → CNN', 'Your first detector'].map((t, i) => (
                <a key={t} style={hm.startStep} onClick={() => onNav('article')}>
                  <span style={hm.startNum} className="mono">{String(i + 1).padStart(2, '0')}</span>
                  <span>{t}</span>
                </a>
              ))}
            </div>
            <div style={{ ...hm.asideCard, padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '16px 16px 0' }}><div className="eyebrow">Featured chart</div></div>
              <div style={{ padding: '8px 12px 14px' }}><ParetoMini compact /></div>
            </div>
          </aside>
        </div>
        <Experiments />
      </div>
    );
  }

  /* ============ VARIANT: SHOWCASE (interactive-first) ============ */
  return (
    <div style={hm.wrap} className="rise">
      <section style={hm.showHero}>
        <div className="eyebrow" style={{ color: 'var(--live)' }}>◆ Interactive by default</div>
        <h1 style={hm.showH1}>Don't read about convolution.<br /><em style={hm.heroEm}>Slide the kernel yourself.</em></h1>
        <p style={hm.showDek}>
          Every foundational concept on VisionLab is a live widget. Here's the one that starts it all —
          drag the stride, watch the feature map breathe. Then keep going through 41 more.
        </p>
      </section>
      <section style={{ maxWidth: 880, margin: '0 auto' }}>
        {ConvDemo ? <ConvDemo /> : null}
        <div style={hm.showCtas} className="sans">
          <button style={hm.btnPrimary} onClick={() => onNav('article')}>Read the full article</button>
          <button style={hm.btnGhost} onClick={() => onNav('article')}>See all demos</button>
        </div>
      </section>
      <Pillars dense />
      <Experiments />
    </div>
  );
}

const hm = {
  wrap: { maxWidth: 'var(--maxw)', margin: '0 auto', padding: '40px 32px 100px' },

  heroGrid: { display: 'grid', gridTemplateColumns: '1.05fr .95fr', gap: 56, alignItems: 'center', padding: '20px 0 12px' },
  heroH1: { fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 56, lineHeight: 1.08, letterSpacing: '-.03em', margin: '14px 0 0' },
  heroEm: { fontStyle: 'italic', color: 'var(--accent)', fontWeight: 500 },
  heroDek: { fontFamily: 'var(--serif)', fontSize: 19, lineHeight: 1.55, color: 'var(--ink-soft)', maxWidth: 500, margin: '30px 0 0', textWrap: 'pretty' },
  heroCtas: { display: 'flex', gap: 12, marginTop: 30 },
  btnPrimary: { fontFamily: 'var(--sans)', fontSize: 14.5, fontWeight: 600, padding: '12px 22px', borderRadius: 99, border: 'none', background: 'var(--accent)', color: '#fff', cursor: 'pointer', boxShadow: 'var(--shadow-sm)', transition: 'transform .12s' },
  btnGhost: { fontFamily: 'var(--sans)', fontSize: 14.5, fontWeight: 600, padding: '12px 22px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--ink)', cursor: 'pointer' },
  heroStats: { display: 'flex', gap: 36, marginTop: 38 },
  stat: { display: 'flex', flexDirection: 'column', gap: 2 },
  statN: { fontFamily: 'var(--serif)', fontSize: 30, fontWeight: 500, letterSpacing: '-.02em' },
  statL: { fontSize: 12.5, color: 'var(--ink-faint)', letterSpacing: '.02em' },

  chartCard: { margin: 0, background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '18px 20px 14px', boxShadow: 'var(--shadow)' },
  chartCap: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  chartTitle: { fontFamily: 'var(--serif)', fontSize: 19, fontWeight: 500, marginTop: 3 },
  chartMeta: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)' },
  chartFoot: { display: 'flex', gap: 16, alignItems: 'center', fontFamily: 'var(--sans)', fontSize: 11.5, color: 'var(--ink-soft)', marginTop: 6, paddingTop: 10, borderTop: '1px solid var(--line-soft)' },
  legendDot: { display: 'inline-block', width: 9, height: 9, borderRadius: 99, marginRight: 5, verticalAlign: 'middle' },

  secHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24 },
  secTitle: { fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 34, lineHeight: 1.12, letterSpacing: '-.02em', margin: '6px 0 0' },
  secAction: { fontSize: 13.5, fontWeight: 600, color: 'var(--accent)', cursor: 'pointer' },

  pillarGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 },
  pillar: { display: 'block', background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '20px 20px 18px', cursor: 'pointer', transition: 'border-color .16s, box-shadow .16s, transform .16s' },
  pillarDense: { padding: '16px 16px 14px' },
  pillarTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  letter: { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 30, height: 30, borderRadius: 8, color: '#fff', fontFamily: 'var(--serif)', fontSize: 17, fontWeight: 600, fontStyle: 'italic' },
  pillarCounts: { fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500 },
  pillarName: { fontFamily: 'var(--serif)', fontSize: 21, fontWeight: 500, letterSpacing: '-.01em', marginBottom: 8 },
  pillarBlurb: { fontFamily: 'var(--serif)', fontSize: 14.5, lineHeight: 1.5, color: 'var(--ink-soft)', margin: 0, textWrap: 'pretty' },
  topics: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 14 },
  topic: { fontFamily: 'var(--sans)', fontSize: 11, color: 'var(--ink-soft)', background: 'var(--paper-2)', padding: '3px 8px', borderRadius: 5 },

  expList: { border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', overflow: 'hidden', background: 'var(--card)' },
  expHeadRow: { display: 'grid', gridTemplateColumns: '110px 1fr 130px 110px 110px', gap: 16, padding: '11px 18px', fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-faint)', borderBottom: '1px solid var(--line)', background: 'var(--paper)' },
  expRow: { display: 'grid', gridTemplateColumns: '110px 1fr 130px 110px 110px', gap: 16, padding: '14px 18px', alignItems: 'center', borderBottom: '1px solid var(--line-soft)', cursor: 'pointer', transition: 'background .12s' },
  expDate: { fontSize: 12, color: 'var(--ink-faint)' },
  expTitle: { fontFamily: 'var(--serif)', fontSize: 16, fontWeight: 500, color: 'var(--ink)' },
  expTask: { fontFamily: 'var(--sans)', fontSize: 12.5, color: 'var(--ink-soft)' },
  expHw: { fontSize: 12, color: 'var(--ink-soft)' },
  expDelta: { fontSize: 12, fontWeight: 600, padding: '4px 9px', borderRadius: 99, textAlign: 'center', justifySelf: 'end' },

  /* index variant */
  indexHero: { padding: '24px 0 30px', borderBottom: '1px solid var(--line)', marginBottom: 36 },
  indexH1: { fontFamily: 'var(--serif)', fontWeight: 600, fontSize: 46, letterSpacing: '-.03em', margin: 0 },
  indexDek: { fontFamily: 'var(--serif)', fontSize: 19, color: 'var(--ink-soft)', margin: '12px 0 0', maxWidth: 560 },
  indexGrid: { display: 'grid', gridTemplateColumns: '1fr 300px', gap: 44, alignItems: 'start' },
  indexAside: { display: 'flex', flexDirection: 'column', gap: 18, position: 'sticky', top: 88 },
  asideCard: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: 16 },
  startStep: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--line-soft)', fontFamily: 'var(--serif)', fontSize: 15.5, color: 'var(--ink)', cursor: 'pointer' },
  startNum: { fontSize: 12, color: 'var(--accent)', fontWeight: 600 },

  /* showcase variant */
  showHero: { textAlign: 'center', maxWidth: 760, margin: '10px auto 36px' },
  showH1: { fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 52, lineHeight: 1.05, letterSpacing: '-.03em', margin: '14px 0 0' },
  showDek: { fontFamily: 'var(--serif)', fontSize: 19, lineHeight: 1.55, color: 'var(--ink-soft)', margin: '20px auto 0', maxWidth: 580, textWrap: 'pretty' },
  showCtas: { display: 'flex', gap: 12, justifyContent: 'center', marginTop: 28 },
};

window.Home = Home;
window.ParetoMini = ParetoMini;
