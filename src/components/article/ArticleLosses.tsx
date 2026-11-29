/* ============================================================
   Article / concept page — "Loss functions".
   Pillar B, chapter 6. Working DepthToggle with depth-dependent
   TOC, glossary hover-links, styled formulas and the FocalVsCE +
   RegressionLoss + IoULossExplorer centerpieces. React island.
   Structured after ArticleNeurons.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import FocalVsCE from '../interactive/FocalVsCE';
import RegressionLoss from '../interactive/RegressionLoss';
import IoULossExplorer from '../interactive/IoULossExplorer';

type Depth = 'intuition' | 'mechanics' | 'deep';
const ACCENT = '#0d9488';

const TERMS: Record<string, string> = {
  loss: 'The single number training minimizes — the entire task specification, as far as gradient descent is concerned.',
  'cross-entropy': '−log of the probability assigned to the true class; the maximum-likelihood loss for classification.',
  'label smoothing': 'Train against 0.9/0.033… instead of 1/0 targets — keeps logits from growing unboundedly and improves calibration.',
  'focal loss': 'Cross-entropy times (1−p)^γ: down-weights already-easy examples so rare hard ones dominate the gradient.',
  huber: 'Quadratic for small errors, linear for large ones — L2\'s smoothness with L1\'s outlier resistance.',
  iou: 'Intersection over Union: overlap area divided by combined area of two boxes or masks.',
  dice: 'Soft set-overlap loss for segmentation, 2|A∩B|/(|A|+|B|) — robust to class imbalance, unlike per-pixel CE.',
  'triplet loss': 'Pull an anchor toward a positive and push it from a negative until a margin separates them — geometry as supervision.',
  infonce: 'Contrastive softmax over one positive and many negatives; the engine of CLIP and SimCLR.',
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

function CeFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>L</span>
      <span style={art.feq}>=</span>
      <span style={{ margin: '0 4px', color: 'var(--ink-faint)' }}>−</span>
      <span style={art.fserif}>log</span>
      <span style={{ margin: '0 6px' }} />
      <span style={art.fserif}>p</span>
      <sub style={art.fsubt}>true class</sub>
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

export default function ArticleLosses() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['The task is the loss', 'Paying for confidence', 'Outliers and stubbornness', 'Boxes need their own ruler']
      : depth === 'mechanics'
      ? ['Cross-entropy & friends', 'Regression losses', 'IoU-family losses', 'Dice & segmentation', 'Metric losses']
      : ['Losses as likelihoods', 'Surrogates & the metric gap', 'References'];

  return (
    <article style={art.root} className="rise">
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/deep-learning">Deep Learning</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Loss functions</span>
      </nav>

      <div style={art.layout}>
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: ACCENT }}>Pillar B · Deep Learning</div>
            <h1 style={art.h1}>Loss functions</h1>
            <p style={art.dek}>
              Gradient descent never sees your task — only a single number to shrink.
              The loss is where "detect pedestrians" or "segment tumors" gets
              translated into that number, and every translation choice quietly
              decides what the model will care about.
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>June 12, 2026</b></span>
              <span style={art.metaDot}>·</span>
              <span>12 min read</span>
              <span style={art.metaDot}>·</span>
              <span style={art.verified}>✓ verified</span>
            </div>
          </header>

          <DepthToggle depth={depth} setDepth={setDepth} />

          {depth === 'intuition' && (
            <div style={art.prose} key="i">
              <p style={art.lead}>
                A network learns whatever its <GTerm>loss</GTerm> pays it to learn —
                nothing more. Most "model problems" are really loss problems: pay
                equally for every pixel and the model ignores the tiny tumor; pay for
                squared errors and one mislabeled point drags the whole fit; pay zero
                whenever boxes don't touch and the detector never learns to reach
                toward a missed object. This chapter is a tour of those bills, one
                widget per failure.
              </p>
              <h2 style={art.h2}>Paying for confidence</h2>
              <p>
                Classification's bill is <GTerm>cross-entropy</GTerm>: the network pays
                −log of whatever probability it gave the right answer. Confidently
                wrong costs a fortune; confidently right is nearly free. <em>Nearly</em>{' '}
                — and that residue is a real problem when easy examples outnumber hard
                ones a thousand to one, as background does in detection. The{' '}
                <GTerm>focal loss</GTerm> fixes the imbalance with an easiness
                discount:
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <FocalVsCE />
              </div>

              <h2 style={art.h2}>Outliers and stubbornness</h2>
              <p>
                For regression, the choice is how harshly to bill large errors.
                Squared error (L2) bills quadratically — so a single far-off point can
                outvote a dozen well-behaved ones. Absolute error (L1) bills everyone
                the same per unit of distance, and <GTerm term="huber">Huber</GTerm>{' '}
                splits the difference. Drag the outlier and watch three philosophies
                of fairness disagree:
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <RegressionLoss />
              </div>

              <h2 style={art.h2}>Boxes need their own ruler</h2>
              <p>
                Detection is judged by overlap (<GTerm term="iou">IoU</GTerm>), so why
                not train on it directly? Because plain IoU has a dead zone: when the
                predicted box misses entirely, every miss scores the same zero, and
                the gradient — the "which way to move" signal — vanishes. GIoU and
                DIoU are patched rulers that keep measuring even in the miss zone:
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <IoULossExplorer />
              </div>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                Classification: softmax the logits, then bill
              </p>
              <CeFormula />
              <p>
                Paired with softmax, the gradient at the logits is simply{' '}
                <span style={art.inl}>p − y</span> — linear, bounded, no saturation
                (the pairing from chapter 2). <GTerm>Label smoothing</GTerm> replaces
                the hard 1/0 target with <span style={art.inl}>1−ε</span> and{' '}
                <span style={art.inl}>ε/(K−1)</span>: logits stop growing without
                bound, calibration improves, ~+0.5 ImageNet points for free.{' '}
                <GTerm term="focal loss">Focal loss</GTerm> multiplies CE by{' '}
                <span style={art.inl}>(1−p)^γ</span> (γ ≈ 2) so the millions of easy
                negatives in dense detection stop drowning the rare positives — the
                RetinaNet result, live in the demo above.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <FocalVsCE />
              </div>

              <h2 style={art.h2}>Regression losses</h2>
              <p>
                L2's gradient <span style={art.inl}>2r</span> grows with the residual
                (outliers dominate); L1's <span style={art.inl}>sign(r)</span> is
                bounded but kinked at zero (jittery convergence near the optimum);{' '}
                <GTerm term="huber">Huber/smooth-L1</GTerm> stitches them at δ:
                quadratic inside, linear outside. The widget's three fits are real
                gradient descent on exactly these gradients — drag and re-fit.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <RegressionLoss />
              </div>

              <h2 style={art.h2}>IoU-family losses</h2>
              <p>
                Training on coordinates (L1 on x, y, w, h) mis-prices errors: a 5-px
                miss matters enormously for a small box, not at all for a huge one.
                IoU is scale-invariant — but zero-gradient when disjoint. GIoU
                subtracts the enclosing-box waste{' '}
                <span style={art.inl}>(|C| − |A∪B|)/|C|</span>; DIoU penalizes
                normalized center distance (steeper, more direct); CIoU adds an
                aspect-ratio term. YOLO lineages default to CIoU/DIoU — and the demo
                shows precisely why the patches exist.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <IoULossExplorer />
              </div>

              <h2 style={art.h2}>Dice &amp; segmentation</h2>
              <p>
                Per-pixel CE on a 1%-foreground mask lets the model score 99% by
                predicting "background" everywhere. <GTerm term="dice">Dice loss</GTerm>{' '}
                <span style={art.inl}>1 − 2|A∩B|/(|A|+|B|)</span> measures overlap of
                the foreground <em>sets</em>, so absent foreground is maximally wrong
                regardless of its area; Tversky reweights its FP/FN terms to trade
                precision against recall. Standard practice: CE + Dice, summed.
              </p>
              <h2 style={art.h2}>Metric losses</h2>
              <p>
                When the output is an embedding space rather than a label,{' '}
                <GTerm>triplet loss</GTerm>{' '}
                <span style={art.inl}>max(0, d(a,p) − d(a,n) + m)</span> sculpts
                geometry directly (FaceNet), and{' '}
                <GTerm term="infonce">InfoNCE</GTerm> generalizes it to a softmax over
                one positive vs many negatives — the loss behind SimCLR and CLIP,
                where the "classes" are pairings, not categories. Hard-negative mining
                decides everything: random negatives are too easy to teach anything.
              </p>
              <Callout title="Composite bills">
                Real systems sum task-specific terms — a detector might pay
                focal (classification) + CIoU (boxes) + BCE (objectness), each with a
                weight λ. Those λs are genuine hyperparameters: they set the exchange
                rate between kinds of mistakes.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                Two lenses organize the zoo. First: most losses are negative
                log-likelihoods in disguise. Second: every loss is a <em>surrogate</em>{' '}
                for a metric you can't differentiate, and the gap between them is
                where research lives.
              </p>
              <h2 style={art.h2}>Losses as likelihoods</h2>
              <p>
                Cross-entropy is the NLL of a categorical distribution; L2 of a
                Gaussian; L1 of a Laplacian — choosing a loss <em>is</em> choosing a
                noise model (the Math-toolkit connection). The view pays off
                practically: heteroscedastic regression learns a per-pixel variance{' '}
                <span style={art.inl}>σ(x)</span> and bills{' '}
                <span style={art.inl}>r²/2σ² + log σ</span>, letting the model say
                "I'm unsure here" instead of being wrong confidently; Kendall &amp;
                Gal built per-task uncertainty weighting for multi-task vision on
                exactly this, replacing hand-tuned λs with learned ones.
              </p>
              <h2 style={art.h2}>Surrogates &amp; the metric gap</h2>
              <p>
                The metrics we report — accuracy, mAP, panoptic quality — are
                step-functions with zero gradient almost everywhere, so we descend on
                smooth surrogates and hope the optimum transfers. It often doesn't,
                quite: CE optimizes likelihood, not accuracy (hence calibration
                drift); per-pixel losses ignore structure (hence Dice, boundary
                losses); box-coordinate L1 ignores overlap (hence the IoU family —
                this chapter's demo is one episode of a long convergence between
                losses and metrics). The frontier keeps moving: DETR replaced
                heuristic anchor matching with a Hungarian-matched set loss, making
                "which prediction owns which object" itself part of the loss; and
                RLHF-style reward optimization in generative vision is the same
                surrogate problem at the next level of abstraction.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Girshick', 'Fast R-CNN (smooth-L1 for boxes)', '2015'],
                  ['Lin et al.', 'Focal loss for dense object detection (RetinaNet)', '2017'],
                  ['Rezatofighi et al.', 'Generalized intersection over union (GIoU)', '2019'],
                  ['Zheng et al.', 'Distance-IoU loss (DIoU/CIoU)', '2020'],
                  ['Kendall & Gal', 'What uncertainties do we need in Bayesian deep learning?', '2017'],
                  ['Carion et al.', 'End-to-end object detection with transformers (DETR)', '2020'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <IoULossExplorer />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/deep-learning/optimization-and-training">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Optimization &amp; training</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/deep-learning/normalization">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Normalization</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Focal vs CE</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Regression losses</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ IoU explorer</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Softmax & temperature', 'Optimization & training', 'Detection benchmarks (mAP)', 'Math toolkit (MLE)'].map((t) => (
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

  formula: { fontFamily: 'var(--serif)', fontSize: 27, textAlign: 'center', padding: '22px 8px', margin: '22px 0', background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, flexWrap: 'wrap' },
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
