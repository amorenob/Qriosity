/* ============================================================
   Article / concept page — "Backpropagation".
   Pillar B, chapter 4. Working DepthToggle with depth-dependent
   TOC, glossary hover-links, styled formulas and the BackpropViz
   centerpiece. React island. Structured after ArticleNeurons.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import BackpropViz from '../interactive/BackpropViz';

type Depth = 'intuition' | 'mechanics' | 'deep';
const ACCENT = '#0d9488';

const TERMS: Record<string, string> = {
  'computation graph': 'The network unrolled as a DAG of elementary operations — the data structure both the forward pass and backprop walk.',
  'chain rule': 'The derivative of composed functions multiplies the derivatives of the stages.',
  backpropagation: 'Reverse-mode automatic differentiation applied to a network: one backward sweep computes the loss\'s gradient w.r.t. every parameter.',
  'reverse-mode autodiff': 'Differentiate from outputs to inputs, reusing shared sub-gradients; costs ~one extra forward pass regardless of parameter count.',
  'forward-mode autodiff': 'Differentiate from inputs to outputs — one pass per input dimension; great for few inputs, hopeless for millions of weights.',
  gradient: 'The vector of partial derivatives of the loss with respect to every parameter — the direction of steepest increase.',
  'gradient checking': 'Verifying analytic gradients against finite differences (f(θ+ε)−f(θ−ε))/2ε on a few coordinates.',
  vjp: 'Vector–Jacobian product: what one backprop step through an operation actually computes, without materializing the Jacobian.',
};

function GTerm({ children, term }: { children: ReactNode; term?: string }) {
  const k = (term || (typeof children === 'string' ? children : '')).toLowerCase();
  const def = TERMS[k];
  return (
    <span style={art.gterm} className="gterm" tabIndex={0}>
      {children}
      {def && (
        <span style={art.gpop} className="gpop">
          <span style={art.gpopTerm}>{k}</span>{def}
        </span>
      )}
    </span>
  );
}

function Callout({ kind = 'note', title, children }: { kind?: 'note' | 'live'; title: string; children: ReactNode }) {
  const c = kind === 'live' ? 'var(--live)' : 'var(--accent)';
  const w = kind === 'live' ? 'var(--live-wash)' : 'var(--accent-wash)';
  return (
    <div style={{ ...art.callout, borderLeftColor: c, background: w }}>
      <div style={{ ...art.calloutTitle, color: c }}>{title}</div>
      <div style={art.calloutBody}>{children}</div>
    </div>
  );
}

function ChainFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>∂L/∂w₁₁</span>
      <span style={art.feq}>=</span>
      <span style={art.fserif}>(ŷ−y)</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>v₁</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>(1−h₁²)</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>x₁</span>
    </div>
  );
}

const DEPTHS: [Depth, string, string][] = [
  ['intuition', 'Intuition', 'no math'],
  ['mechanics', 'Mechanics', 'math + code'],
  ['deep', 'Deep dive', 'paper-level'],
];

function DepthToggle({ depth, setDepth }: { depth: Depth; setDepth: (d: Depth) => void }) {
  return (
    <div style={art.depthWrap}>
      <span style={art.depthLabel}>Read at</span>
      <div style={art.depthSeg}>
        {DEPTHS.map(([k, l, sub]) => (
          <button key={k} onClick={() => setDepth(k)} style={{ ...art.depthBtn, ...(depth === k ? art.depthBtnOn : {}) }}>
            <span style={art.depthBtnL}>{l}</span>
            <span style={art.depthBtnS}>{sub}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function ArticleBackprop() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['Assigning blame', 'Two sweeps over one graph', 'Reading the backward picture']
      : depth === 'mechanics'
      ? ['The chain rule, bookkept', 'Why reverse mode wins', 'Gradient checking', 'Common bugs']
      : ['Memory: the real constraint', 'Beyond first order', 'References'];

  return (
    <article style={art.root} className="rise">
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/deep-learning">Deep Learning</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Backpropagation</span>
      </nav>

      <div style={art.layout}>
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: ACCENT }}>Pillar B · Deep Learning</div>
            <h1 style={art.h1}>Backpropagation</h1>
            <p style={art.dek}>
              A network with a million weights makes a mistake. Which weight should
              change, and by how much? Backpropagation answers for all million at the
              cost of roughly one extra forward pass — it's the chain rule, organized
              so nothing is computed twice.
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>June 12, 2026</b></span>
              <span style={art.metaDot}>·</span>
              <span>11 min read</span>
              <span style={art.metaDot}>·</span>
              <span style={art.verified}>✓ verified</span>
            </div>
          </header>

          <DepthToggle depth={depth} setDepth={setDepth} />

          {depth === 'intuition' && (
            <div style={art.prose} key="i">
              <p style={art.lead}>
                Think of the network's prediction as the output of an assembly line:
                each station (layer) transforms what it receives and passes it on. When
                the final product is wrong, you need to assign blame — not to one
                station, but proportionally, to every adjustable dial in the building.{' '}
                <GTerm>Backpropagation</GTerm> is the blame-assignment algorithm: start
                at the error, walk backwards through the line, and at each station ask
                "how much did <em>your</em> dials contribute?"
              </p>
              <h2 style={art.h2}>Two sweeps over one graph</h2>
              <p>
                The trick is that blame factorizes. A weight deep in the network
                influences the loss only <em>through</em> the stations after it — so
                its share of blame is a product of per-station sensitivities, and those
                sensitivities can be computed once and reused by every weight upstream.
                One forward sweep records what each station did; one backward sweep
                distributes blame. Total cost: about twice a prediction.
              </p>
              <Callout kind="live" title="Try it yourself">
                The graph below is a complete two-layer network. Flip to{' '}
                <b>Backward gradients</b>: warm edges push the loss up, cool ones pull
                it down, thick ones matter most. Then click <b>GD step</b> repeatedly —
                blame shrinks toward zero as the network gets it right.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <BackpropViz />
              </div>

              <h2 style={art.h2}>Reading the backward picture</h2>
              <p>
                Three things worth noticing in the demo. Flip the <em>target</em>: every
                gradient instantly reverses sign — blame is always relative to what you
                wanted. Drag an input toward zero: the gradients of its weights fade
                with it (a silent input can't be blamed). And after enough GD steps the
                whole backward view goes quiet: convergence isn't "the network stopped
                moving", it's "no dial has any blame left to act on."
              </p>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                Write the network as a <GTerm>computation graph</GTerm> of elementary
                ops. The forward pass computes and <em>caches</em> each node's value.
                The backward pass visits nodes in reverse topological order, computing{' '}
                <span style={art.inl}>∂L/∂node</span> by the{' '}
                <GTerm>chain rule</GTerm> — multiply the downstream gradient by the
                local derivative, summing over branches where a value feeds several
                consumers. For the demo's weight w₁₁, read the factors straight off the
                graph:
              </p>
              <ChainFormula />
              <p>
                — output error, times the path weight, times tanh's local slope, times
                the input. Every term is either cached from the forward pass or a
                weight. That cache is why training takes memory: activations must
                survive until the backward sweep reaches them.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <BackpropViz />
              </div>

              <h2 style={art.h2}>Why reverse mode wins</h2>
              <p>
                Autodiff comes in two directions.{' '}
                <GTerm term="forward-mode autodiff">Forward mode</GTerm> propagates
                derivatives input→output: one sweep per input dimension — fine for
                f: ℝ² → ℝ¹⁰⁰⁰, absurd for a million weights.{' '}
                <GTerm term="reverse-mode autodiff">Reverse mode</GTerm> propagates
                output→input: one sweep per <em>output</em> — and training has exactly
                one output, the scalar loss. Each op only ever needs its{' '}
                <GTerm term="vjp">vector–Jacobian product</GTerm>, never the full
                Jacobian: a framework is, at heart, a library of (forward, VJP) pairs
                plus a topological sort. Backprop is just reverse-mode autodiff applied
                to a neural network — the insight is the bookkeeping, not the calculus.
              </p>

              <h2 style={art.h2}>Gradient checking</h2>
              <p>
                The analytic gradient has a referee:{' '}
                <span style={art.inl}>(L(θ+ε) − L(θ−ε)) / 2ε</span> with{' '}
                <span style={art.inl}>ε ≈ 1e−5</span>, compared by relative error
                (~1e−7 in float64 is healthy; 1e−2 means a bug).{' '}
                <GTerm term="gradient checking">Check</GTerm> a handful of random
                coordinates, in double precision, with regularization and dropout
                disabled. Custom layers deserve this test; framework layers already had
                it.
              </p>
              <Callout title="Common bugs, in blame order">
                Forgetting to zero gradients between steps (they accumulate by design);
                a non-differentiable op silently cutting the graph (argmax, rounding,
                detached tensors); shape-broadcasting errors that backprop "through"
                without complaint; and loss scales that underflow fp16 — the reason
                mixed-precision training multiplies the loss before backward and
                divides after.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                For modern models the interesting constraints aren't the calculus —
                they're memory and what lies beyond first-order gradients.
              </p>
              <h2 style={art.h2}>Memory: the real constraint</h2>
              <p>
                Caching every activation costs O(depth × batch × width) — at GPT scale,
                far more than the weights. Gradient checkpointing (Chen et al. 2016)
                trades compute for memory: cache only every k-th activation,
                re-compute the rest during the backward sweep — √n memory for ~30%
                extra compute, and the reason large-model training fits on real
                hardware. Reversible architectures (RevNets) go further: layers whose
                inputs are reconstructable from outputs need no cache at all.
                FlashAttention applies the same philosophy to attention: recompute
                rather than store the N² matrix. "What do we keep for backward?" is
                now an architecture-design question.
              </p>
              <h2 style={art.h2}>Beyond first order</h2>
              <p>
                The Hessian is too big to form, but Hessian-<em>vector</em> products
                cost just one more backward pass (Pearlmutter 1994) — enough to power
                curvature estimates, influence functions, and second-order optimizers
                like K-FAC that approximate natural gradients with Kronecker factors.
                Differentiating <em>through</em> optimization (unrolled inner loops,
                implicit function theorem) underpins meta-learning and hyperparameter
                gradients. And as a biological footnote: brains almost certainly don't
                do weight-symmetric backprop (the "weight transport problem");
                feedback alignment shows random feedback weights can still train
                networks — backprop is an engineering optimum, not a law of nature.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Rumelhart, Hinton & Williams', 'Learning representations by back-propagating errors', '1986'],
                  ['Pearlmutter', 'Fast exact multiplication by the Hessian', '1994'],
                  ['Chen et al.', 'Training deep nets with sublinear memory cost', '2016'],
                  ['Baydin et al.', 'Automatic differentiation in machine learning: a survey', '2018'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <BackpropViz />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/deep-learning/conv-building-blocks">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Convolutional building blocks</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/deep-learning/optimization-and-training">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Optimization &amp; training</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Backprop graph</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Math toolkit (chain rule)', 'Activation functions', 'Optimization & training', 'From neurons to networks'].map((t) => (
                <li key={t}><a style={art.relItem}>{t}<span style={art.relArrow}>→</span></a></li>
              ))}
            </ul>

            <div style={art.railTip}>
              <span style={art.railTipDot} />
              <span>Switch <b>Read at</b> to change the math depth of this whole article.</span>
            </div>
          </div>
        </aside>
      </div>
    </article>
  );
}

const art: Record<string, CSSProperties> = {
  root: { maxWidth: 'var(--maxw)', margin: '0 auto', padding: '30px 32px 90px' },
  crumbs: { display: 'flex', alignItems: 'center', gap: 9, fontSize: 13, marginBottom: 26, flexWrap: 'wrap' },
  crumb: { color: 'var(--ink-faint)', cursor: 'pointer', fontWeight: 500 },
  crumbSep: { color: '#cfccc2' },
  crumbHere: { color: 'var(--ink)', fontWeight: 600 },
  layout: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 232px', gap: 56, alignItems: 'start' },
  main: { minWidth: 0 },
  header: { marginBottom: 26 },
  h1: { fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 50, lineHeight: 1.04, letterSpacing: '-.025em', margin: '12px 0 0' },
  dek: { fontFamily: 'var(--serif)', fontSize: 21, lineHeight: 1.5, color: 'var(--ink-soft)', maxWidth: 620, margin: '18px 0 0', textWrap: 'pretty' },
  meta: { display: 'flex', alignItems: 'center', gap: 12, fontSize: 13, color: 'var(--ink-faint)', marginTop: 22 },
  metaDot: { color: '#cfccc2' },
  verified: { color: 'var(--live)', fontWeight: 600 },

  depthWrap: { display: 'flex', alignItems: 'center', gap: 14, padding: '14px 0 0', marginBottom: 8, flexWrap: 'wrap' },
  depthLabel: { fontFamily: 'var(--sans)', fontSize: 11.5, fontWeight: 600, letterSpacing: '.12em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  depthSeg: { display: 'inline-flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 10 },
  depthBtn: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1, fontFamily: 'var(--sans)', padding: '7px 15px', borderRadius: 7, border: 'none', background: 'transparent', cursor: 'pointer', transition: 'all .14s' },
  depthBtnOn: { background: 'var(--card)', boxShadow: 'var(--shadow-sm)' },
  depthBtnL: { fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' },
  depthBtnS: { fontSize: 10.5, color: 'var(--ink-faint)', letterSpacing: '.02em' },

  prose: { animation: 'vl-fade .35s ease both' },
  lead: { fontFamily: 'var(--serif)', fontSize: 20, lineHeight: 1.62, margin: '20px 0 0', color: 'var(--ink)', textWrap: 'pretty' },
  h2: { fontFamily: 'var(--serif)', fontWeight: 600, fontSize: 25, letterSpacing: '-.015em', margin: '34px 0 0' },
  inl: { fontFamily: 'var(--mono)', fontSize: '.88em', background: 'var(--paper-2)', padding: '1px 6px', borderRadius: 4, color: 'var(--accent-ink)' },

  gterm: { borderBottom: '1.5px dotted var(--accent)', color: 'var(--accent-ink)', cursor: 'help', position: 'relative', fontWeight: 500 },
  gpop: { position: 'absolute', left: '50%', bottom: '140%', transform: 'translateX(-50%)', width: 230, background: 'var(--ink)', color: '#f3f1ea', fontFamily: 'var(--sans)', fontSize: 12.5, lineHeight: 1.5, padding: '11px 13px', borderRadius: 8, boxShadow: 'var(--shadow-lg)', opacity: 0, visibility: 'hidden', transition: 'opacity .15s, transform .15s', zIndex: 50, fontWeight: 400 },
  gpopTerm: { display: 'block', fontWeight: 700, marginBottom: 4, color: '#a5b4fc', textTransform: 'capitalize' },

  formula: { fontFamily: 'var(--serif)', fontSize: 24, textAlign: 'center', padding: '22px 8px', margin: '22px 0', background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, flexWrap: 'wrap' },
  fserif: { fontStyle: 'italic', fontWeight: 500 },
  fsubt: { fontSize: 13, fontStyle: 'italic' },
  feq: { margin: '0 12px', color: 'var(--ink-faint)' },
  fdot: { margin: '0 6px' },
  fnumlit: { fontWeight: 500 },

  callout: { borderLeft: '3px solid', borderRadius: '0 var(--rad) var(--rad) 0', padding: '15px 18px', margin: '26px 0' },
  calloutTitle: { fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', marginBottom: 5 },
  calloutBody: { fontFamily: 'var(--serif)', fontSize: 16, lineHeight: 1.55, color: 'var(--ink)' },

  refs: { marginTop: 24, borderTop: '1px solid var(--line)', paddingTop: 18 },
  refsHead: { fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-faint)', marginBottom: 12 },
  ref: { display: 'grid', gridTemplateColumns: '52px 1fr 20px', gap: 12, alignItems: 'baseline', padding: '10px 0', borderBottom: '1px solid var(--line-soft)', fontFamily: 'var(--serif)', fontSize: 15.5, color: 'var(--ink)', cursor: 'pointer' },
  refYear: { fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--ink-faint)' },
  refArrow: { color: 'var(--ink-faint)' },

  pn: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 44 },
  pnCard: { display: 'flex', flexDirection: 'column', gap: 5, padding: '16px 18px', border: '1px solid var(--line)', borderRadius: 'var(--rad)', cursor: 'pointer', background: 'var(--card)', transition: 'border-color .15s, box-shadow .15s' },
  pnDir: { fontSize: 12, fontWeight: 600, color: 'var(--accent)' },
  pnTitle: { fontFamily: 'var(--serif)', fontSize: 17, fontWeight: 500, color: 'var(--ink)' },

  rail: { position: 'relative' },
  railSticky: { position: 'sticky', top: 88 },
  railHead: { fontSize: 11.5, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)', marginBottom: 12 },
  toc: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 9, borderLeft: '2px solid var(--line)', paddingLeft: 14 },
  tocItem: { fontSize: 13.5, color: 'var(--ink-soft)', cursor: 'pointer', lineHeight: 1.3 },
  related: { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 2 },
  relItem: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13.5, color: 'var(--ink)', padding: '7px 0', cursor: 'pointer', borderBottom: '1px solid var(--line-soft)' },
  relArrow: { color: 'var(--ink-faint)' },
  railTip: { display: 'flex', gap: 9, alignItems: 'flex-start', marginTop: 24, padding: '12px 13px', background: 'var(--live-wash)', borderRadius: 'var(--rad)', fontSize: 12.5, lineHeight: 1.5, color: 'var(--ink-soft)' },
  railTipDot: { width: 8, height: 8, borderRadius: 99, background: 'var(--live)', marginTop: 4, flexShrink: 0 },
};
