/* ============================================================
   Article / concept page — "Math toolkit".
   Working DepthToggle (Intuition / Mechanics / Deep dive) with a
   depth-dependent TOC, glossary hover-links, styled formulas and
   the SvdImage centerpiece. React island.
   Structured after ArticleSampling.tsx.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import SvdImage from '../interactive/SvdImage';

type Depth = 'intuition' | 'mechanics' | 'deep';

/* local glossary for this chapter's terms */
const TERMS: Record<string, string> = {
  svd: 'Singular Value Decomposition: any matrix = rotation · axis-aligned scaling · rotation. The master factorization behind compression, least squares and PCA.',
  eigenvector: 'A direction a matrix only stretches, never turns; the stretch factor is its eigenvalue.',
  'least squares': 'Fitting by minimizing the sum of squared errors — solvable in closed form with linear algebra.',
  jacobian: 'The matrix of all first partial derivatives of a vector-valued function: its best local linear approximation.',
  'chain rule': 'The derivative of a composition multiplies the derivatives of its stages — the engine of backpropagation.',
  'gradient descent': 'Iteratively step opposite the gradient — downhill — to minimize a function you can differentiate.',
  mle: 'Maximum Likelihood Estimation: choose parameters that make the observed data most probable.',
  map: 'Maximum A Posteriori: MLE plus a prior — the Bayesian view of regularization.',
  gaussian: 'The bell-curve distribution; closed under linear maps and products, maximum-entropy for a given variance — vision\'s default noise model.',
  convexity: 'A function whose every chord lies above its graph; any local minimum is global, so optimization is "easy".',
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

/* the SVD factorization, styled (no KaTeX dep) */
function SvdFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>A</span>
      <span style={art.feq}>=</span>
      <span style={art.fserif}>U</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>Σ</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>V</span>
      <sup style={{ fontSize: 15, fontStyle: 'italic' }}>T</sup>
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

export default function ArticleMathToolkit() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['Images are matrices', 'One decomposition to rule them', 'Slopes in many dimensions', 'Uncertainty as a first language']
      : depth === 'mechanics'
      ? ['SVD & least squares', 'Gradients, Jacobians, chain rule', 'MLE, MAP & Gaussians', 'Gradient descent']
      : ['PCA = SVD of data', 'Why squared error ⇔ Gaussian', 'Convexity & its absence', 'References'];

  return (
    <article style={art.root} className="rise">
      {/* breadcrumb */}
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/foundations">Foundations</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Math toolkit</span>
      </nav>

      <div style={art.layout}>
        {/* main column */}
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: '#4f46e5' }}>Pillar A · Foundations</div>
            <h1 style={art.h1}>Math toolkit</h1>
            <p style={art.dek}>
              Four refreshers — linear algebra, calculus, probability, optimization —
              tuned for what vision actually uses. Not a course; a field guide to the
              handful of ideas every later chapter will quietly assume.
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>June 11, 2026</b></span>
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
                A grayscale image <em>is</em> a matrix — chapter one said so. Which
                means every tool linear algebra owns applies to pictures directly, and
                the deepest of those tools is the <GTerm term="svd">SVD</GTerm>: a way
                of rewriting any matrix as a stack of layers, sorted from "carries the
                big picture" down to "barely matters".
              </p>
              <Callout kind="live" title="Try it yourself">
                Slide k below: with 56 layers available, the image is recognizable by
                layer 3 and essentially perfect by 15. The bar chart shows why — the
                importance scores collapse almost immediately.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <SvdImage />
              </div>

              <h2 style={art.h2}>One decomposition to rule them</h2>
              <p>
                The same trick under other names: keep the top layers of a{' '}
                <em>data</em> matrix and you get PCA, the standard way to compress
                feature vectors; "low-rank" structure is why recommendation engines and
                LoRA fine-tuning work. When you meet an <GTerm>eigenvector</GTerm> in
                the Harris corner detector or a <GTerm>least squares</GTerm> solve in
                camera calibration, it's this machinery again.
              </p>
              <h2 style={art.h2}>Slopes in many dimensions</h2>
              <p>
                Calculus enters vision through one question: <em>if I nudge this, how
                does that change?</em> The gradient answers it for one output; the{' '}
                <GTerm>jacobian</GTerm> for many. And the <GTerm>chain rule</GTerm> —
                derivatives of composed steps multiply — is, almost verbatim, the
                backpropagation algorithm that trains every network in the deep
                learning pillar.
              </p>
              <h2 style={art.h2}>Uncertainty as a first language</h2>
              <p>
                Sensors are noisy, matches are unreliable, labels are wrong. Probability
                gives vision a vocabulary for "how sure": noise is usually modeled{' '}
                <GTerm term="gaussian">Gaussian</GTerm>, fitting a model means making
                the data look likely (<GTerm term="mle">MLE</GTerm>), and adding prior
                beliefs (<GTerm term="map">MAP</GTerm>) is the principled version of
                every regularizer you'll meet. Optimization then turns all of it into
                algorithms: define a cost, follow the downhill slope
                (<GTerm term="gradient descent">gradient descent</GTerm>), and hope the
                landscape is kind.
              </p>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                The <GTerm term="svd">SVD</GTerm> factors any m×n matrix into rotations
                and a diagonal stretch:
              </p>
              <SvdFormula />
              <p>
                with <span style={art.inl}>U, V</span> orthonormal and{' '}
                <span style={art.inl}>Σ = diag(σ₁ ≥ σ₂ ≥ …)</span>. Truncating to k
                terms gives the <em>best</em> rank-k approximation in least-squares
                sense (Eckart–Young) — the demo's slider is this theorem made tactile.
                It also solves <GTerm>least squares</GTerm>: the minimum-norm solution
                of <span style={art.inl}>min ‖Ax − b‖²</span> is{' '}
                <span style={art.inl}>x = V Σ⁺ Uᵀ b</span>, numerically stable even when
                A is rank-deficient — which is why calibration and homography code calls{' '}
                <span style={art.inl}>svd()</span> instead of inverting matrices.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <SvdImage />
              </div>

              <h2 style={art.h2}>Gradients, Jacobians, chain rule</h2>
              <p>
                For <span style={art.inl}>f: ℝⁿ → ℝ</span>, the gradient{' '}
                <span style={art.inl}>∇f</span> points uphill steepest; for{' '}
                <span style={art.inl}>f: ℝⁿ → ℝᵐ</span> the{' '}
                <GTerm>jacobian</GTerm> <span style={art.inl}>J ∈ ℝᵐˣⁿ</span> stacks the
                m gradients. Compositions multiply Jacobians:{' '}
                <span style={art.inl}>J_(g∘f) = J_g · J_f</span>. Backprop is just this
                product evaluated right-to-left (vector–Jacobian products), which is
                cheap when the output is a scalar loss. You already used these ideas:
                image gradients (chapter 8) are ∇ of intensity; Lucas–Kanade flow solves
                a tiny least-squares with the structure tensor as its normal matrix.
              </p>
              <h2 style={art.h2}>MLE, MAP &amp; Gaussians</h2>
              <p>
                Given data <span style={art.inl}>D</span> and parameters{' '}
                <span style={art.inl}>θ</span>: <GTerm term="mle">MLE</GTerm> maximizes{' '}
                <span style={art.inl}>p(D|θ)</span>; <GTerm term="map">MAP</GTerm>{' '}
                maximizes <span style={art.inl}>p(D|θ)·p(θ)</span>. Take logs and
                Gaussian likelihoods become squared errors — minimizing{' '}
                <span style={art.inl}>‖error‖²</span> <em>is</em> MLE under Gaussian
                noise, and a Gaussian prior on θ <em>is</em> L2 regularization. The{' '}
                <GTerm>gaussian</GTerm> earns its ubiquity: closed under linear
                transforms, fully specified by mean and covariance (whose eigenvectors
                are PCA again), and the central limit theorem keeps producing it.
              </p>
              <h2 style={art.h2}>Gradient descent</h2>
              <p>
                <span style={art.inl}>θ ← θ − η·∇L(θ)</span>: the workhorse. The step
                size η trades stability for speed; curvature (the Hessian's eigenvalues)
                sets the safe range. Stochastic variants estimate ∇L from mini-batches —
                noise that costs precision but buys speed and, empirically, better
                minima. Momentum and Adam reshape the step using gradient history.
                That's 90% of what the deep-learning pillar needs from optimization.
              </p>
              <Callout title="Lagrange multipliers, in one line">
                To optimize under a constraint g(θ)=0, demand ∇L ∥ ∇g. That single idea
                produces the eigenvalue problems behind PCA and the trust-region steps
                in bundle adjustment.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                Three connections worth internalizing before the deep-learning pillar —
                each ties a tool from this chapter to a result you'll use.
              </p>
              <h2 style={art.h2}>PCA = SVD of the data matrix</h2>
              <p>
                Stack n centered data vectors as rows of X. The covariance is{' '}
                <span style={art.inl}>XᵀX/n</span>, and its eigenvectors are exactly the
                right singular vectors of X — so PCA is the SVD applied to data, and
                Eckart–Young says projecting onto the top-k components is the best
                k-dimensional linear summary. Eigenfaces (Turk &amp; Pentland) did face
                recognition this way in 1991: faces ≈ low-rank. The spiritual successor
                is every learned embedding space; the diagnostic habit — look at the
                spectrum to see how many dimensions matter — transfers unchanged.
              </p>
              <h2 style={art.h2}>Why squared error ⇔ Gaussian (and when not)</h2>
              <p>
                <span style={art.inl}>−log</span> of a Gaussian is a quadratic: every
                least-squares cost silently assumes Gaussian noise. The assumption fails
                exactly where vision lives — outliers from wrong matches have far
                heavier tails — and the fixes form a ladder you've already climbed:
                L1/Huber losses (heavy-tailed likelihoods), M-estimators with
                redescending influence, and RANSAC (chapter 9) as the extreme case where
                outliers get zero influence. Robust statistics isn't a luxury topic in
                vision; it's the default condition.
              </p>
              <h2 style={art.h2}>Convexity &amp; its absence</h2>
              <p>
                <GTerm>Convexity</GTerm> buys certainty: one basin, global optimum,
                convergence guarantees. Least squares, Lasso and SVMs live there. Almost
                nothing in modern vision does — yet SGD on wildly non-convex deep nets
                finds excellent minima anyway. Partial explanations
                (over-parameterization smoothing the landscape, the neural tangent
                kernel regime, implicit regularization of SGD noise) are an active
                research area; the practical takeaway is humbler: non-convexity is why
                initialization, learning-rate schedules and architecture choices matter
                at all.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Eckart & Young', 'The approximation of one matrix by another of lower rank', '1936'],
                  ['Turk & Pentland', 'Eigenfaces for recognition', '1991'],
                  ['Huber', 'Robust estimation of a location parameter', '1964'],
                  ['Strang', 'Linear algebra and learning from data', '2019'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <SvdImage />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/foundations/classic-features-matching">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Classic features &amp; matching</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/foundations">
              <span style={art.pnDir}>Up next →</span>
              <span style={art.pnTitle}>Foundations overview</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ SVD compressor</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Harris & the structure tensor', 'RANSAC & robust fitting', 'Backpropagation', 'What is a digital image'].map((t) => (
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
