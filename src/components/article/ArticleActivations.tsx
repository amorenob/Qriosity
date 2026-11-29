/* ============================================================
   Article / concept page — "Activation functions".
   Pillar B, chapter 2. Working DepthToggle with depth-dependent
   TOC, glossary hover-links, styled formulas and the
   ActivationExplorer + GradientFlowMeter + SoftmaxBars
   centerpieces. React island. Structured after ArticleNeurons.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import ActivationExplorer from '../interactive/ActivationExplorer';
import GradientFlowMeter from '../interactive/GradientFlowMeter';
import SoftmaxBars from '../interactive/SoftmaxBars';

type Depth = 'intuition' | 'mechanics' | 'deep';
const ACCENT = '#0d9488';

const TERMS: Record<string, string> = {
  activation: 'The nonlinearity applied after a layer\'s weighted sum — the part that lets stacking produce more than a linear map.',
  saturation: 'A flat region of an activation where the derivative is ≈ 0; gradients passing through are annihilated.',
  'vanishing gradient': 'Gradients shrinking geometrically as they propagate back through many layers, leaving early layers untrained.',
  'dying relu': 'A ReLU unit whose input is always negative outputs 0 with 0 gradient — it can never recover.',
  softmax: 'Exponentiate each logit and normalize: turns a score vector into a probability distribution.',
  logit: 'A raw, unnormalized score emitted by the network\'s final layer, before softmax.',
  temperature: 'A divisor applied to logits before softmax: low T sharpens the distribution, high T flattens it.',
  gelu: 'Gaussian Error Linear Unit, x·Φ(x) — the smooth default of transformers.',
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
      <span style={art.fserif}>∂L/∂h₁</span>
      <span style={art.feq}>=</span>
      <span style={art.fserif}>∂L/∂h_L</span>
      <span style={art.fdot}>·</span>
      <span style={{ fontSize: 22 }}>∏</span>
      <span style={art.fserif}>&nbsp;Wₗᵀ</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>φ′(zₗ)</span>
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

export default function ArticleActivations() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['The gradient is the product', 'A zoo with one question', 'Death by flatness', 'Scores into beliefs']
      : depth === 'mechanics'
      ? ['Saturation, quantified', 'The modern menagerie', 'Softmax & temperature', 'Choosing in practice']
      : ['Self-gating & search', 'Initialization interplay', 'References'];

  return (
    <article style={art.root} className="rise">
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/deep-learning">Deep Learning</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Activation functions</span>
      </nav>

      <div style={art.layout}>
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: ACCENT }}>Pillar B · Deep Learning</div>
            <h1 style={art.h1}>Activation functions</h1>
            <p style={art.dek}>
              The squashing function looks like the least important part of a neuron —
              one line of code, no parameters. But gradients must pass through its
              derivative at every layer, and that detail decided when deep learning
              became possible.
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
                Training a network means sending an error signal backwards, layer by
                layer, telling each weight how to improve. At every layer the signal
                must squeeze through the <GTerm>activation</GTerm>'s slope at the point
                where it's operating. Slope near 1: the signal passes intact. Slope near
                0: the signal dies right there — and every layer behind it learns
                nothing.
              </p>
              <h2 style={art.h2}>A zoo with one question</h2>
              <p>
                So the question to ask of any activation isn't "what shape is f?" but
                "what shape is f′?" The classic sigmoid looks innocent until you plot
                its derivative: a low bump peaking at 0.25, flat almost everywhere.
                ReLU — embarrassingly simple, kinked, not even differentiable at zero —
                has a derivative that is exactly 1 across half its domain. That
                difference, compounded across dozens of layers, is everything.
              </p>
              <Callout kind="live" title="Try it yourself">
                Flip through the functions below with an eye on the dashed line (f′)
                and the shaded dead zones. Then watch the second demo compound the
                effect through a real 12-layer network.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <ActivationExplorer />
              </div>

              <h2 style={art.h2}>Death by flatness</h2>
              <p>
                Multiply 0.25 by itself twelve times and you get a number with seven
                zeros after the decimal point. That's the{' '}
                <GTerm>vanishing gradient</GTerm> problem in one sentence, and the demo
                below shows it happening in a real network — same weights, same data,
                only the activation changed. ReLU has its own quieter failure: a unit
                pushed permanently into its flat negative half is{' '}
                <GTerm term="dying relu">dead</GTerm> — zero output, zero gradient, zero
                chance of recovery — which is why its descendants (Leaky ReLU, GELU,
                SiLU) all keep a faint pulse below zero.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <GradientFlowMeter />
              </div>

              <h2 style={art.h2}>Scores into beliefs</h2>
              <p>
                One activation lives only at the very end: <GTerm>softmax</GTerm> turns
                the network's raw class scores into a probability distribution — and a
                single <GTerm>temperature</GTerm> knob tunes how opinionated that
                distribution is, from timid to certain.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <SoftmaxBars />
              </div>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                Backprop through L layers multiplies, per layer, by the weight matrix
                transpose and the activation's derivative at the operating point:
              </p>
              <ChainFormula />
              <p>
                The product's norm grows or shrinks geometrically with depth. Sigmoid
                contributes a factor ≤ 0.25 per layer (its derivative's maximum) —
                guaranteed decay. tanh reaches 1 only exactly at zero, so it decays
                too, just slower. ReLU contributes exactly 1 for active units and 0 for
                inactive ones: gradients don't shrink, they just get masked. The flow
                meter below is this equation, measured rather than derived.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <GradientFlowMeter />
              </div>

              <h2 style={art.h2}>The modern menagerie</h2>
              <p>
                Every post-ReLU activation is a patch for the dead zone:{' '}
                <span style={art.inl}>LeakyReLU(x) = max(αx, x)</span> keeps slope α
                below zero; <span style={art.inl}>ELU = e^x − 1</span> (x &lt; 0)
                saturates smoothly at −1, centering means;{' '}
                <span style={art.inl}>GELU = x·Φ(x)</span> weights x by the Gaussian
                probability of "passing"; <span style={art.inl}>SiLU = x·σ(x)</span> is
                its sigmoid-gated sibling. The smooth ones are non-monotonic with a
                small dip below zero — probe it in the explorer — which empirically
                helps optimization. None of them carries parameters worth mentioning;
                all cost a transcendental per unit, which is why ReLU still rules
                latency-critical deployment.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <ActivationExplorer />
              </div>

              <h2 style={art.h2}>Softmax &amp; temperature</h2>
              <p>
                <span style={art.inl}>softmax(z)ᵢ = e^(zᵢ/T) / Σⱼ e^(zⱼ/T)</span>.
                Invariant to adding a constant to all <GTerm term="logit">logits</GTerm>{' '}
                (which is why implementations subtract the max for stability), sensitive
                only to their differences. Temperature scales those differences:
                distillation runs T ≈ 3–5 so the teacher's "dark knowledge" (relative
                probabilities of wrong classes) survives into the student's targets.
                Paired with cross-entropy, softmax has the gradient{' '}
                <span style={art.inl}>p − y</span> — clean, bounded, no saturation at
                the output. That pairing is not a coincidence; it's chapter 6.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <SoftmaxBars />
              </div>

              <Callout title="Choosing in practice">
                CNN backbone → ReLU (or SiLU if you can afford it). Transformer → GELU,
                by convention strong enough to be a standard. Output layer → none
                (regression), sigmoid (binary / multi-label), softmax (single-label).
                Hidden sigmoids/tanh → legacy code or gates (LSTMs), nowhere else.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                Two research threads run through the activation story: gating as the
                underlying pattern, and the interaction between activations and
                initialization statistics.
              </p>
              <h2 style={art.h2}>Self-gating &amp; search</h2>
              <p>
                Swish (<span style={art.inl}>x·σ(βx)</span>) wasn't designed — it was
                found by reinforcement-learning search over activation formulas
                (Ramachandran et al. 2017), and it independently rediscovered what GLU
                variants and LSTM gates already knew: multiplying a signal by a learned
                or input-dependent gate beats squashing it. GELU arrived from another
                direction entirely (stochastic regularization — expected value of
                randomly zeroing inputs by Φ(x)), and converged on nearly the same
                curve. When two unrelated derivations meet at the same function, that's
                usually the signal it's the right one. The transformer era's gated
                MLPs (SwiGLU, GEGLU) push the pattern further: the activation{' '}
                <em>is</em> a gate.
              </p>
              <h2 style={art.h2}>Initialization interplay</h2>
              <p>
                An activation's statistics dictate its initialization. Xavier/Glorot
                init preserves variance for symmetric activations like tanh; ReLU
                halves the variance (it zeroes half its inputs), so He init compensates
                with a factor of 2 — get this wrong and activations collapse or explode
                before training begins (chapter 10 makes this interactive). Klambauer's
                SELU goes furthest: with a specific (α, λ) pair, activations provably
                converge to zero mean / unit variance through depth — normalization by
                construction, no BatchNorm needed. It never displaced ReLU + norm
                layers in practice, but it's the cleanest demonstration that{' '}
                <em>activation, init and normalization are one design problem</em>, not
                three.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Nair & Hinton', 'Rectified linear units improve restricted Boltzmann machines', '2010'],
                  ['Glorot, Bordes & Bengio', 'Deep sparse rectifier neural networks', '2011'],
                  ['Hendrycks & Gimpel', 'Gaussian error linear units (GELUs)', '2016'],
                  ['Ramachandran, Zoph & Le', 'Searching for activation functions (Swish)', '2017'],
                  ['Klambauer et al.', 'Self-normalizing neural networks (SELU)', '2017'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <ActivationExplorer />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/deep-learning/neurons-to-networks">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>From neurons to networks</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/deep-learning/conv-building-blocks">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Convolutional building blocks</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Activation explorer</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Gradient flow meter</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Softmax bars</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['From neurons to networks', 'Backpropagation', 'Initialization', 'Normalization'].map((t) => (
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

  formula: { fontFamily: 'var(--serif)', fontSize: 25, textAlign: 'center', padding: '22px 8px', margin: '22px 0', background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, flexWrap: 'wrap' },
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
