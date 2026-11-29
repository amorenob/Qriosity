/* ============================================================
   Article / concept page — "Regularization & generalization".
   Pillar B, chapter 8. Working DepthToggle with depth-dependent
   TOC, glossary hover-links, styled formulas and the
   BiasVarianceFit + DropoutMask centerpieces. React island.
   Structured after ArticleNeurons.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import BiasVarianceFit from '../interactive/BiasVarianceFit';
import DropoutMask from '../interactive/DropoutMask';

type Depth = 'intuition' | 'mechanics' | 'deep';
const ACCENT = '#0d9488';

const TERMS: Record<string, string> = {
  overfitting: 'Fitting the training set\'s noise and accidents instead of its pattern — train error falls while validation error rises.',
  underfitting: 'A model too rigid to capture even the real trend — both errors stay high.',
  'bias–variance': 'The decomposition of expected error into systematic rigidity (bias) and sensitivity to the particular training sample (variance).',
  'weight decay': 'Shrinking every weight toward zero each step; a Gaussian prior on weights, a.k.a. L2 regularization (decoupled, in AdamW).',
  dropout: 'Randomly muting units during training so the network trains as an implicit ensemble of thinned subnetworks.',
  'stochastic depth': 'Randomly skipping entire residual blocks during training — dropout at the layer level; standard in modern ViT recipes.',
  'early stopping': 'Halt training when validation error stops improving — capacity control via time rather than architecture.',
  'double descent': 'Past the interpolation point, making the model even bigger can make validation error fall again — the modern second act after the classic U.',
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

function DecayFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>θ</span>
      <span style={art.feq}>←</span>
      <span style={{ fontSize: 20 }}>(</span>
      <span style={art.fserif}>1 − ηλ</span>
      <span style={{ fontSize: 20 }}>)</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>θ</span>
      <span style={{ margin: '0 8px', color: 'var(--ink-faint)' }}>−</span>
      <span style={art.fserif}>η</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>∇L</span>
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

export default function ArticleRegularization() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['Memorizing vs learning', 'The U-curve', 'Sabotage that helps', 'Knowing when to stop']
      : depth === 'mechanics'
      ? ['Bias–variance, decomposed', 'Weight decay', 'Dropout & stochastic depth', 'Early stopping & friends']
      : ['Double descent', 'Why big nets generalize anyway', 'References'];

  return (
    <article style={art.root} className="rise">
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/deep-learning">Deep Learning</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Regularization &amp; generalization</span>
      </nav>

      <div style={art.layout}>
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: ACCENT }}>Pillar B · Deep Learning</div>
            <h1 style={art.h1}>Regularization &amp; generalization</h1>
            <p style={art.dek}>
              The training set is the question sheet, but the exam is new data. This
              chapter is about the gap between the two — why flexible models memorize,
              and the toolbox of productive handicaps that force them to learn instead.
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
                A student who memorizes the textbook's example problems aces the
                homework and fails the exam. Networks do exactly this:{' '}
                <GTerm>overfitting</GTerm> is acing the training set by memorizing its
                noise — the accidents of <em>this particular</em> sample — instead of
                the pattern that will repeat in new data. Its mirror image,{' '}
                <GTerm>underfitting</GTerm>, is the student who only skimmed: wrong on
                homework and exam alike.
              </p>
              <h2 style={art.h2}>The U-curve</h2>
              <p>
                Plot exam performance against how much the student crams and you get
                machine learning's most famous curve. Slide the capacity below and
                watch it happen: the fit first finds the trend (both errors fall),
                then starts threading through individual noisy points (train keeps
                falling, validation turns up).
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <BiasVarianceFit />
              </div>

              <h2 style={art.h2}>Sabotage that helps</h2>
              <p>
                Deep learning's answer to overfitting is strange: keep the huge model,
                but make its life harder. <GTerm term="weight decay">Weight
                decay</GTerm> taxes large weights, biasing toward smoother functions.{' '}
                <GTerm>Dropout</GTerm> mutes random units every step, so no neuron can
                build its strategy around a specific partner — like a sports team
                practicing with random players benched, it's forced to develop
                redundant, robust plays. The punchline: training this way secretly
                trains an enormous <em>ensemble</em> of smaller networks at once.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <DropoutMask />
              </div>

              <h2 style={art.h2}>Knowing when to stop</h2>
              <p>
                The cheapest regularizer is a clock. Networks tend to learn broad
                patterns early and noise late, so{' '}
                <GTerm term="early stopping">stopping when validation stops
                improving</GTerm> harvests the pattern and skips the memorization.
                Add data augmentation (next chapter) — the only regularizer that
                works by making the question sheet bigger — and you have the
                practical kit that ships in every training recipe.
              </p>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                Expected error decomposes:{' '}
                <span style={art.inl}>E[err] = bias² + variance + noise</span>. Bias is
                being systematically wrong (a line fit to a curve); variance is
                changing your answer when the training sample changes (a degree-9
                polynomial re-fit to new noise looks completely different). Capacity
                moves you along the trade-off — the demo's two error curves are this
                equation, measured. (The classic picture; its modern epilogue is in
                the Deep dive.)
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <BiasVarianceFit />
              </div>

              <h2 style={art.h2}>Weight decay</h2>
              <p>
                Add <span style={art.inl}>λ‖θ‖²/2</span> to the loss and the update
                becomes
              </p>
              <DecayFormula />
              <p>
                — every step, weights shrink by a factor before the gradient speaks.
                Bayesian reading: a Gaussian prior on weights (MAP from the math
                toolkit). Functional reading: small weights ⇒ small Lipschitz constant
                ⇒ smoother functions that can't gyrate between datapoints. With Adam,
                use the <em>decoupled</em> version (AdamW, chapter 5) — λ ≈ 0.05 for
                ViTs, 1e-4 for classic CNNs with SGD.
              </p>
              <h2 style={art.h2}>Dropout &amp; stochastic depth</h2>
              <p>
                Training: multiply activations by a Bernoulli(1−p) mask (and divide by
                1−p, "inverted dropout", so expectations match). Inference: identity.
                The ensemble view is exact for one layer and a good story for many:
                2^n weight-sharing subnetworks averaged.{' '}
                <GTerm>Stochastic depth</GTerm> applies the same coin to entire
                residual blocks — at p up to 0.5 for the deepest blocks, it
                regularizes <em>and</em> shortens expected training depth; it's in
                every modern ViT/ConvNeXt recipe. Where BatchNorm supplies its own
                noise, conv dropout mostly disappeared — regularizers stack until
                they collide.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <DropoutMask />
              </div>

              <h2 style={art.h2}>Early stopping &amp; friends</h2>
              <p>
                <GTerm>Early stopping</GTerm> bounds how far θ travels from its init —
                for linear models provably equivalent to L2 regularization with
                λ ∝ 1/(η·t). In practice: monitor validation, keep the best
                checkpoint, stop after k stagnant epochs. Label smoothing (chapter 6)
                and augmentation (chapter 9) complete the standard kit; each targets a
                different failure (confidence, invariance) so they compose well.
              </p>
              <Callout title="Diagnose before medicating">
                Large train–val gap → variance problem: add regularization or data.
                Both errors high → bias problem: bigger model, longer training,
                better features — more dropout will only hurt. The two failure modes
                have opposite cures; the U-curve tells you which side you're on.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                The classic U-curve has a modern second act: keep growing the model
                past the point where it can memorize everything, and validation error
                often falls <em>again</em>.
              </p>
              <h2 style={art.h2}>Double descent</h2>
              <p>
                At the interpolation threshold — capacity just barely enough to fit
                every training point — the model is maximally strained: the few
                functions that thread all points exactly tend to be wild between them
                (the validation spike). Past it, in the overparameterized regime, many
                interpolating solutions exist, and SGD's implicit bias picks
                small-norm, smooth ones; test error descends again (Belkin et al.
                2019; Nakkiran et al. 2020 showed the same curve in epochs and data,
                not just width). This is why "the model has more parameters than
                datapoints" stopped being an argument against deep nets: modern
                vision models live happily on the far slope.
              </p>
              <h2 style={art.h2}>Why big nets generalize anyway</h2>
              <p>
                Zhang et al. (2017) showed standard CNNs can perfectly fit ImageNet
                with <em>random labels</em> — so classical capacity measures
                (VC-dimension, Rademacher) can't explain why the same nets generalize
                on real labels. The working synthesis: generalization lives in the{' '}
                <em>fit between data structure and optimizer bias</em>, not in
                architecture-counting. SGD reaches flat, low-norm basins first; real
                labels are learnable by such basins, random labels only by sharp ones
                (fit later, forgotten faster). Practical residue: regularizers in
                deep learning are less about capping capacity and more about shaping{' '}
                <em>which</em> interpolating solution you land on — which is also the
                right way to think about everything in this chapter.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Srivastava et al.', 'Dropout: a simple way to prevent neural networks from overfitting', '2014'],
                  ['Huang et al.', 'Deep networks with stochastic depth', '2016'],
                  ['Zhang et al.', 'Understanding deep learning requires rethinking generalization', '2017'],
                  ['Belkin et al.', 'Reconciling modern machine-learning practice and the bias–variance trade-off', '2019'],
                  ['Nakkiran et al.', 'Deep double descent: where bigger models and more data hurt', '2020'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <BiasVarianceFit />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/deep-learning/normalization">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Normalization</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/deep-learning">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Data augmentation (planned)</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Bias–variance fit</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Dropout mask</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Optimization & training', 'Data augmentation', 'MLP classifier (overfit it!)', 'Math toolkit (MAP)'].map((t) => (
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

  formula: { fontFamily: 'var(--serif)', fontSize: 26, textAlign: 'center', padding: '22px 8px', margin: '22px 0', background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, flexWrap: 'wrap' },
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
