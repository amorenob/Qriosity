/* ============================================================
   Article / concept page — "Optimization & training".
   Pillar B, chapter 5. Working DepthToggle with depth-dependent
   TOC, glossary hover-links, styled formulas and the
   GradientDescent + LrSchedulePlot centerpieces. React island.
   Structured after ArticleNeurons.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import GradientDescent from '../interactive/GradientDescent';
import LrSchedulePlot from '../interactive/LrSchedulePlot';

type Depth = 'intuition' | 'mechanics' | 'deep';
const ACCENT = '#0d9488';

const TERMS: Record<string, string> = {
  'loss landscape': 'The loss as a function of all parameters — a surface in millions of dimensions that training navigates blind.',
  'mini-batch': 'A small random subset of the data used to estimate the gradient each step — cheaper and noisier than the full set.',
  momentum: 'An exponential moving average of past gradients used as the step direction; smooths zigzags, plows through small bumps.',
  'adaptive methods': 'Optimizers (AdaGrad, RMSProp, Adam) that maintain a per-parameter step size from each parameter\'s own gradient history.',
  'learning rate': 'The step-size multiplier η — the single most consequential hyperparameter in deep learning.',
  warmup: 'Starting with a tiny LR and ramping up over the first steps, while random weights and fresh optimizer statistics stabilize.',
  'weight decay': 'Shrinking weights toward zero each step — L2 regularization, properly decoupled from the gradient in AdamW.',
  'mixed precision': 'Computing in fp16/bf16 with fp32 master weights — ~2× memory/speed, with loss scaling to protect tiny gradients.',
  'gradient accumulation': 'Summing gradients over several small batches before stepping — simulating a large batch in limited memory.',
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

function SgdFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>θ</span>
      <span style={art.feq}>←</span>
      <span style={art.fserif}>θ</span>
      <span style={{ margin: '0 8px', color: 'var(--ink-faint)' }}>−</span>
      <span style={art.fserif}>η</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>∇L</span>
      <span style={{ fontSize: 18 }}>(</span>
      <span style={art.fserif}>θ; batch</span>
      <span style={{ fontSize: 18 }}>)</span>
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

export default function ArticleOptimization() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['Downhill, blindfolded', 'Why plain descent struggles', 'Hot then cold', 'The practical knobs']
      : depth === 'mechanics'
      ? ['SGD & the batch', 'Momentum & Nesterov', 'Adaptive methods & AdamW', 'Schedules', 'Scaling knobs']
      : ['The noise is a feature', 'Sharp vs flat minima', 'References'];

  return (
    <article style={art.root} className="rise">
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/deep-learning">Deep Learning</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Optimization &amp; training</span>
      </nav>

      <div style={art.layout}>
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: ACCENT }}>Pillar B · Deep Learning</div>
            <h1 style={art.h1}>Optimization &amp; training</h1>
            <p style={art.dek}>
              Backprop tells you which way is downhill; this chapter is about actually
              getting down — through ravines that make naive descent zigzag, saddles
              where it stalls, and the schedules and optimizers that turned training
              from black art into engineering.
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

          {depth === 'intuition' && (
            <div style={art.prose} key="i">
              <p style={art.lead}>
                Picture the <GTerm>loss landscape</GTerm> as terrain: every possible
                setting of the weights is a place, and altitude is how wrong the
                network is there. Training is hiking downhill in fog — you can't see
                the valley, only feel the slope under your feet. The whole field of
                optimizers is about hiking that blind descent <em>well</em>.
              </p>
              <h2 style={art.h2}>Why plain descent struggles</h2>
              <p>
                On a round bowl, stepping straight downhill works. Real landscapes are
                not round. In a <em>ravine</em> — steep across, gentle along — the
                straight-downhill step points mostly at the opposite wall, so you
                bounce side to side while inching forward. At a <em>saddle</em> the
                ground flattens and you stall. <GTerm>Momentum</GTerm> fixes the
                bouncing the way a rolling ball would: opposite swings cancel,
                consistent progress compounds. <GTerm term="adaptive methods">Adaptive
                optimizers</GTerm> like Adam go further, giving every direction its own
                step size.
              </p>
              <Callout kind="live" title="Race them yourself">
                Put SGD against Adam on the <b>Ravine</b> below, then click around the{' '}
                <b>Multi-minima</b> surface and watch where each lands. Then raise the
                learning rate until one of them flies off the map.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <GradientDescent />
              </div>

              <h2 style={art.h2}>Hot then cold</h2>
              <p>
                The step size itself wants to change over time: big early steps to
                cover ground and escape bad regions, small late steps to settle into a
                good minimum without bouncing back out. That's all a{' '}
                <GTerm term="learning rate">learning-rate</GTerm> schedule is —
                annealing, like cooling metal slowly so it hardens without cracks.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <LrSchedulePlot />
              </div>

              <h2 style={art.h2}>The practical knobs</h2>
              <p>
                Three more levers round out a real training run: the{' '}
                <GTerm>mini-batch</GTerm> size (how many examples vote on each step —
                more votes, smoother but costlier steps),{' '}
                <GTerm>gradient accumulation</GTerm> (fake a big batch on a small GPU),
                and <GTerm>mixed precision</GTerm> (half-size numbers, double the
                speed). None changes the math of descent; all change what fits in
                memory and how fast the fog-hike goes.
              </p>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                The base update is stochastic gradient descent on a{' '}
                <GTerm>mini-batch</GTerm>:
              </p>
              <SgdFormula />
              <p>
                The batch gradient is an unbiased but noisy estimate of the true one;
                batch size trades estimate quality against steps per epoch. Batch GD
                (the whole dataset) wastes compute on precision you don't need;
                batch 1 is pure noise. Practical sizes balance GPU utilization against
                the (mild) generalization cost of very large batches.
              </p>
              <h2 style={art.h2}>Momentum &amp; Nesterov</h2>
              <p>
                Momentum keeps a velocity{' '}
                <span style={art.inl}>v ← βv − η∇L</span>,{' '}
                <span style={art.inl}>θ ← θ + v</span> (β ≈ 0.9): an exponential
                average of gradients. In a ravine the cross-axis components alternate
                signs and cancel; the along-axis components agree and accumulate up to
                a factor <span style={art.inl}>1/(1−β)</span> ≈ 10× — watch exactly
                this in the race. Nesterov evaluates the gradient at the look-ahead
                point <span style={art.inl}>θ + βv</span>, a small but consistently
                helpful correction.
              </p>
              <h2 style={art.h2}>Adaptive methods &amp; AdamW</h2>
              <p>
                AdaGrad divides each coordinate's step by the root of its accumulated
                squared gradients — great for sparse features, but the accumulator only
                grows, so steps decay to zero. RMSProp swaps the sum for an
                exponential average; Adam adds first-moment averaging (momentum) and
                bias corrections for the early steps:{' '}
                <span style={art.inl}>θ ← θ − η·m̂/(√v̂ + ε)</span>. One subtlety
                matters in practice: L2 regularization added to the loss gets{' '}
                <em>rescaled</em> by Adam's denominator, weakening it for
                high-gradient weights. AdamW applies{' '}
                <GTerm>weight decay</GTerm> directly to θ instead — decoupled — and is
                the default for transformers and most modern vision training.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <GradientDescent />
              </div>

              <h2 style={art.h2}>Schedules</h2>
              <p>
                Step decay (×0.1 at milestones) trained the ResNet era;{' '}
                <GTerm>warmup</GTerm> + cosine is today's default — warmup protects
                the run while Adam's second-moment estimates are garbage (few samples)
                and the random init produces wild gradients; the cosine tail anneals
                to near zero with no milestones to tune. One-cycle deliberately
                overshoots the stable LR mid-run as a regularizer.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <LrSchedulePlot />
              </div>

              <h2 style={art.h2}>Scaling knobs</h2>
              <p>
                <GTerm>Gradient accumulation</GTerm>: sum k micro-batch gradients, step
                once — identical math to a k×-larger batch (mind BatchNorm, which
                still sees micro-batches). <GTerm>Mixed precision</GTerm>: compute in
                fp16/bf16, keep fp32 master weights; fp16 needs loss scaling so small
                gradients don't underflow, bf16's wider exponent usually doesn't.
                When batch size changes, scale the LR with it (the linear scaling
                rule) and re-warmup.
              </p>
              <Callout title="A sane default recipe">
                AdamW (β = 0.9/0.999, wd = 0.05) · cosine schedule with 5% warmup ·
                bf16 mixed precision · the largest batch that fits, LR scaled
                linearly with it. Tune the peak LR first; everything else is
                second-order.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                Two ideas separate the modern understanding from the textbook picture:
                gradient noise is functional, and <em>where</em> you land matters as
                much as how low.
              </p>
              <h2 style={art.h2}>The noise is a feature</h2>
              <p>
                SGD's gradient noise acts like a temperature: it lets trajectories
                escape narrow basins and saddle neighborhoods that trap deterministic
                descent (strict-saddle results formalize this — noise makes saddles
                measure-zero events). The implicit-regularization literature goes
                further: SGD's stationary behavior prefers minima whose loss is flat
                across the batch distribution, an effect proportional to lr/batch —
                one reason the "linear scaling rule" (double batch ⇒ double LR) keeps
                not just speed but generalization roughly constant, and why enormous
                batches need tricks (LARS/LAMB layer-wise scaling) to match small-batch
                quality.
              </p>
              <h2 style={art.h2}>Sharp vs flat minima</h2>
              <p>
                Keskar et al. observed large-batch training finds "sharper" minima
                that generalize worse; Dinh et al. countered that sharpness isn't
                reparameterization-invariant, so the story can't be that simple. The
                productive truce: measures like SAM (sharpness-aware minimization,
                which explicitly optimizes worst-case nearby loss) improve
                generalization in practice, and loss-landscape visualization (Li et
                al. 2018) shows skip connections visibly smooth the terrain —
                connecting this chapter back to architecture design. Meanwhile
                Goyal et al.'s "ImageNet in 1 hour" remains the canonical existence
                proof that with warmup + linear scaling, optimization is rarely the
                bottleneck — data and architecture are.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Polyak', 'Some methods of speeding up the convergence of iteration methods', '1964'],
                  ['Kingma & Ba', 'Adam: a method for stochastic optimization', '2015'],
                  ['Goyal et al.', 'Accurate, large minibatch SGD: training ImageNet in 1 hour', '2017'],
                  ['Loshchilov & Hutter', 'Decoupled weight decay regularization (AdamW)', '2019'],
                  ['Li et al.', 'Visualizing the loss landscape of neural nets', '2018'],
                  ['Foret et al.', 'Sharpness-aware minimization (SAM)', '2021'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <GradientDescent />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/deep-learning/backpropagation">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Backpropagation</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/deep-learning/loss-functions">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Loss functions</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Optimizer race</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ LR schedules</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Backpropagation', 'Math toolkit (optimization)', 'Loss functions', 'Regularization'].map((t) => (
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
