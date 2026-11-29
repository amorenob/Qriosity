/* ============================================================
   Article / concept page — "From neurons to networks".
   First chapter of Pillar B (Deep Learning). Working DepthToggle
   (Intuition / Mechanics / Deep dive) with a depth-dependent TOC,
   glossary hover-links, styled formulas and the NeuronPlayground +
   MlpClassifier + FcVsConv centerpieces. React island.
   Structured after ArticleSampling.tsx.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import NeuronPlayground from '../interactive/NeuronPlayground';
import MlpClassifier from '../interactive/MlpClassifier';
import FcVsConv from '../interactive/FcVsConv';

type Depth = 'intuition' | 'mechanics' | 'deep';

const ACCENT = '#0d9488'; // Pillar B eyebrow color

/* local glossary for this chapter's terms */
const TERMS: Record<string, string> = {
  neuron: 'A weighted sum of inputs, plus a bias, passed through a nonlinearity. Geometrically: a hyperplane with a squashing function.',
  perceptron: 'Rosenblatt\'s 1958 learning machine — a single threshold neuron with a weight-update rule, and the ancestor of everything here.',
  mlp: 'Multi-Layer Perceptron: neurons stacked in fully-connected layers, each layer feeding the next through a nonlinearity.',
  'hidden layer': 'Any layer between input and output. Its units learn intermediate features — lines that later layers combine into shapes.',
  'universal approximation': 'A wide-enough single hidden layer can approximate any continuous function — existence guaranteed, learnability not.',
  'decision boundary': 'The surface in input space where the model switches its predicted class.',
  'inductive bias': 'The assumptions an architecture bakes in before seeing data — what it finds easy to learn.',
  'weight sharing': 'Reusing the same weights at every spatial position; the reason a conv layer\'s size is independent of image size.',
  equivariance: 'Shift the input and the output shifts identically — a structural guarantee, not a learned behavior.',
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

/* the neuron equation, styled (no KaTeX dep) */
function NeuronFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>ŷ</span>
      <span style={art.feq}>=</span>
      <span style={art.fserif}>φ</span>
      <span style={{ fontSize: 20 }}>(</span>
      <span style={art.fserif}>w</span>
      <span style={{ fontSize: 20, fontStyle: 'italic' }}>·</span>
      <span style={art.fserif}>x</span>
      <span style={{ margin: '0 8px', color: 'var(--ink-faint)' }}>+</span>
      <span style={art.fserif}>b</span>
      <span style={{ fontSize: 20 }}>)</span>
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

export default function ArticleNeurons() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['A neuron is a line', 'Stacking bends the line', 'Capacity cuts both ways', 'Why images need a better idea']
      : depth === 'mechanics'
      ? ['The neuron, formalized', 'Depth composes features', 'Universal approximation', 'Counting parameters']
      : ['What the theorem doesn\'t say', 'Inductive bias as theory', 'From XOR winter to depth', 'References'];

  return (
    <article style={art.root} className="rise">
      {/* breadcrumb */}
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/deep-learning">Deep Learning</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>From neurons to networks</span>
      </nav>

      <div style={art.layout}>
        {/* main column */}
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: ACCENT }}>Pillar B · Deep Learning</div>
            <h1 style={art.h1}>From neurons to networks</h1>
            <p style={art.dek}>
              Everything in deep learning unfolds from one humble unit: multiply, add,
              squash. This chapter builds from that single neuron to a trained
              multi-layer network — and ends at the question whose answer is the
              convolutional network: what goes wrong when you feed an image to one?
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>June 12, 2026</b></span>
              <span style={art.metaDot}>·</span>
              <span>13 min read</span>
              <span style={art.metaDot}>·</span>
              <span style={art.verified}>✓ verified</span>
            </div>
          </header>

          <DepthToggle depth={depth} setDepth={setDepth} />

          {/* ——— body, varies by depth ——— */}
          {depth === 'intuition' && (
            <div style={art.prose} key="i">
              <p style={art.lead}>
                Strip away the mystique and an artificial <GTerm>neuron</GTerm> does
                three things: multiplies each input by a weight, adds them up (plus a
                bias), and squashes the result. That's it. The geometric payoff: in 2D
                the neuron draws a single straight line and answers "which side are you
                on?" — and learning means rotating and sliding that line until it
                separates the data.
              </p>
              <Callout kind="live" title="Try it yourself">
                Drag the weights below and watch the line tilt; drag the bias and watch
                it slide. Then press <b>Train</b> — gradient descent does the same
                dragging, automatically.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <NeuronPlayground />
              </div>

              <h2 style={art.h2}>Stacking bends the line</h2>
              <p>
                One line can't solve much — famously, it can't even separate "top-right
                and bottom-left vs the other two corners" (the XOR pattern). The fix is
                the <GTerm>mlp</GTerm>: give several neurons the same inputs (each draws
                its own line), then feed their answers to another neuron. The second
                layer isn't combining pixels anymore — it's combining <em>verdicts</em>,
                carving the plane into regions no single line could ever trace.
              </p>
              <Callout kind="live" title="A real network, training live">
                Pick <b>XOR</b> below with 1 layer × 2 units and train. Then try{' '}
                <b>Spiral</b> — watch it fail, add capacity, and watch it succeed. The
                boundary you see is computed by an actual network learning in your tab.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <MlpClassifier />
              </div>

              <h2 style={art.h2}>Capacity cuts both ways</h2>
              <p>
                More layers and units mean a bendier{' '}
                <GTerm>decision boundary</GTerm> — but a boundary that can bend around
                anything will happily bend around noise, memorizing the training points
                instead of the pattern. That tension (fitting vs generalizing) gets a
                whole chapter later; for now, notice in the demo how the big network's
                boundary develops strange private opinions in regions with no data.
              </p>

              <h2 style={art.h2}>Why images need a better idea</h2>
              <p>
                Now try to feed a photo to an MLP. A modest 224×224 image has ~50,000
                pixels; connecting each to each unit of a same-sized layer needs{' '}
                <em>billions</em> of weights — and a cat learned in the top-left corner
                teaches the network nothing about cats in the bottom-right. The
                convolution fixes both at once, by looking only at small neighborhoods
                and reusing the same weights everywhere:
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <FcVsConv />
              </div>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                A <GTerm>neuron</GTerm> with inputs <span style={art.inl}>x ∈ ℝⁿ</span>,
                weights <span style={art.inl}>w</span>, bias{' '}
                <span style={art.inl}>b</span> and nonlinearity{' '}
                <span style={art.inl}>φ</span> computes
              </p>
              <NeuronFormula />
              <p>
                The set where <span style={art.inl}>w·x + b = 0</span> is a hyperplane
                with normal vector <span style={art.inl}>w</span>;{' '}
                <span style={art.inl}>φ</span> (sigmoid in the demo, ReLU in practice)
                turns signed distance into activation. Without{' '}
                <span style={art.inl}>φ</span>, stacking is pointless: a composition of
                linear maps is still linear — <em>the nonlinearity is what depth buys
                bending with</em>. Rosenblatt's <GTerm>perceptron</GTerm> learned this
                unit with a simple mistake-driven update; logistic regression (the
                trainable demo above) is the same geometry with a differentiable loss.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <NeuronPlayground />
              </div>

              <h2 style={art.h2}>Depth composes features</h2>
              <p>
                A layer is just neurons in parallel:{' '}
                <span style={art.inl}>h = φ(Wx + b)</span> with{' '}
                <span style={art.inl}>W ∈ ℝ^(m×n)</span>. With ReLU, each{' '}
                <GTerm term="hidden layer">hidden unit</GTerm> folds the input space
                along its hyperplane; a depth-L network composes folds, producing
                piecewise-linear functions whose number of linear regions grows
                <em> exponentially</em> with depth but only polynomially with width —
                the formal version of "depth is more efficient than width". Watch the
                MLP demo with ReLU: the boundary is visibly a patchwork of straight
                segments.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <MlpClassifier />
              </div>

              <h2 style={art.h2}>Universal approximation</h2>
              <p>
                The <GTerm term="universal approximation">universal approximation
                theorem</GTerm> (Cybenko 1989, Hornik 1991): a single hidden layer with
                enough units can approximate any continuous function on a compact set to
                any accuracy. Read the fine print — "enough units" can be astronomically
                many, and the theorem says nothing about whether gradient descent will{' '}
                <em>find</em> the approximation, or whether it generalizes from finite
                data. It's an existence proof, not an engineering recipe; in practice
                depth + the right priors beat width + prayers.
              </p>

              <h2 style={art.h2}>Counting parameters</h2>
              <p>
                The case against MLPs for vision is arithmetic. An FC layer from an{' '}
                <span style={art.inl}>H×W</span> image to an equal-sized feature map
                costs <span style={art.inl}>(HW)²</span> weights — at 224×224 that's
                2.5 <em>billion</em>, for one layer. A 3×3 conv costs{' '}
                <span style={art.inl}>9·C_in·C_out</span>, independent of resolution,
                because of <GTerm>weight sharing</GTerm>. And sharing buys more than
                economy: the layer is translation-<GTerm term="equivariance">equivariant</GTerm>{' '}
                by construction, so "what" decouples from "where" without spending any
                training data to learn it.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <FcVsConv />
              </div>

              <Callout title="A conv layer is a constrained FC layer">
                Take the FC weight matrix, force most entries to zero (locality), and
                force the survivors to repeat across positions (sharing). Fewer free
                parameters = a smaller hypothesis space = a stronger prior. When the
                prior matches the data — and natural images are translation-statistical
                — you win on every axis: memory, compute, sample efficiency.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                Three threads connect this chapter's toy demos to the modern stack:
                the limits of approximation guarantees, inductive bias as the real
                currency of architecture design, and the strange 30-year path from XOR
                to depth.
              </p>
              <h2 style={art.h2}>What the theorem doesn't say</h2>
              <p>
                Universal approximation is about <em>representation</em>; learning adds
                two more hurdles — optimization (can SGD find good weights?) and
                generalization (do they transfer beyond the training set?). Barron
                (1993) quantified one corner: for functions with bounded Fourier
                spectrum, width-n single-layer nets achieve O(1/n) error, evading the
                curse of dimensionality that dooms fixed basis expansions. Depth
                separations (Telgarsky 2016; Eldan &amp; Shamir 2016) prove there exist
                functions a deep net expresses compactly that any shallow net needs
                exponential width to match — theory's blessing on what practitioners
                had already found empirically.
              </p>
              <h2 style={art.h2}>Inductive bias as theory</h2>
              <p>
                The no-free-lunch theorem says no learner beats another over{' '}
                <em>all</em> data distributions — performance comes entirely from how
                well an architecture's <GTerm>inductive bias</GTerm> matches its world.
                Convolution encodes stationarity and locality of natural images; that's
                why CNNs dominated the small-data era. Vision Transformers relax those
                priors (global attention, no built-in equivariance) and pay for it in
                data hunger — competitive only with enormous pretraining, at which
                point the weaker prior becomes a strength. The entire CNN-vs-ViT
                conversation in the Architectures pillar is this trade, replayed.
              </p>
              <h2 style={art.h2}>From XOR winter to depth</h2>
              <p>
                Minsky &amp; Papert (1969) proved single-layer perceptrons can't
                represent XOR — a true statement about one layer that defunded the
                field for a decade, because no one knew how to train two.
                Backpropagation's popularization (Rumelhart, Hinton &amp; Williams
                1986) answered the training question; LeCun's convolutional LeNet
                (1989–98) added the vision priors; compute and data did the rest. The
                lesson worth keeping: the gap between "provably can't with one layer"
                and "works with two" was a <em>training algorithm</em>, not a
                representation — the next chapter, backpropagation, is that algorithm.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Rosenblatt', 'The perceptron: a probabilistic model for information storage', '1958'],
                  ['Minsky & Papert', 'Perceptrons', '1969'],
                  ['Rumelhart, Hinton & Williams', 'Learning representations by back-propagating errors', '1986'],
                  ['Cybenko', 'Approximation by superpositions of a sigmoidal function', '1989'],
                  ['LeCun et al.', 'Gradient-based learning applied to document recognition', '1998'],
                  ['Telgarsky', 'Benefits of depth in neural networks', '2016'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <MlpClassifier />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/deep-learning">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Deep Learning overview</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/deep-learning/activation-functions">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Activation functions</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Neuron playground</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ MLP classifier</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ FC vs conv</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Convolution & correlation', 'Activation functions', 'Backpropagation', 'Math toolkit'].map((t) => (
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

  formula: { fontFamily: 'var(--serif)', fontSize: 28, textAlign: 'center', padding: '22px 0', margin: '22px 0', background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, flexWrap: 'wrap' },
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
