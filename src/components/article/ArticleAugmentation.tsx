/* ============================================================
   Article / concept page — "Data augmentation".
   Pillar B, chapter 9. DepthToggle with depth-dependent TOC,
   glossary hover-links, and the AugmentationDemo + MixupCutmix
   centerpieces. React island. Structured after
   ArticleRegularization.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import AugmentationDemo from '../interactive/AugmentationDemo';
import MixupCutmix from '../interactive/MixupCutmix';

type Depth = 'intuition' | 'mechanics' | 'deep';
const ACCENT = '#0d9488';

const TERMS: Record<string, string> = {
  'data augmentation': 'Synthesizing new, label-preserving training examples from existing ones — the cheapest, most universal regularizer.',
  invariance: 'A property the output should not change under — flipping, shifting, or recoloring a cat still shows a cat. Augmentation teaches the model which transformations to ignore.',
  mixup: 'Train on convex blends of two images and the matching blend of their labels; encourages linear behavior between classes and calibrates confidence.',
  cutmix: 'Paste a rectangular patch of one image onto another; the label is mixed by the patch\'s area fraction.',
  mosaic: 'Stitch four images into one (YOLO); multiplies context and small-object density per sample.',
  randaugment: 'Apply N random transforms at a single global magnitude M — a two-knob policy that removed the need for expensive learned search.',
  autoaugment: 'A reinforcement-learning search over augmentation policies; powerful but costly, later superseded in practice by RandAugment.',
  'test-time augmentation': 'Average predictions over several augmented copies of a test image to squeeze out a little extra accuracy.',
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

function MixupFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>x̃</span>
      <span style={art.feq}>=</span>
      <span style={art.fserif}>λ·xᵢ</span>
      <span style={{ margin: '0 6px', color: 'var(--ink-faint)' }}>+</span>
      <span style={art.fserif}>(1−λ)·xⱼ</span>
      <span style={{ margin: '0 16px', color: 'var(--ink-faint)' }}>,</span>
      <span style={art.fserif}>ỹ</span>
      <span style={art.feq}>=</span>
      <span style={art.fserif}>λ·yᵢ</span>
      <span style={{ margin: '0 6px', color: 'var(--ink-faint)' }}>+</span>
      <span style={art.fserif}>(1−λ)·yⱼ</span>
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

export default function ArticleAugmentation() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['A bigger dataset, for free', 'Teaching invariance', 'Mixing whole images']
      : depth === 'mechanics'
      ? ['The standard pipeline', 'Mixup & CutMix', 'RandAugment & policies', 'Test-time augmentation']
      : ['Augmentation as a prior', 'What can go wrong', 'References'];

  return (
    <article style={art.root} className="rise">
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/deep-learning">Deep Learning</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Data augmentation</span>
      </nav>

      <div style={art.layout}>
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: ACCENT }}>Pillar B · Deep Learning</div>
            <h1 style={art.h1}>Data augmentation</h1>
            <p style={art.dek}>
              The cheapest way to fight overfitting isn't a clever loss or a bigger
              model — it's to manufacture more data. Transform each training image in
              label-preserving ways and a finite dataset starts behaving like a far
              larger one, while the model is forced to learn what <em>not</em> to care
              about.
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>June 16, 2026</b></span>
              <span style={art.metaDot}>·</span>
              <span>10 min read</span>
              <span style={art.metaDot}>·</span>
              <span style={art.verified}>✓ verified</span>
            </div>
          </header>

          <DepthToggle depth={depth} setDepth={setDepth} />

          {depth === 'intuition' && (
            <div style={art.prose} key="i">
              <p style={art.lead}>
                If a photo of a cat is still a cat when you flip it, crop it, dim the
                lights, or jiggle the colors, then you have a dozen training examples
                hiding inside one. <GTerm>Data augmentation</GTerm> is the discipline of
                generating those variants on the fly — for free, every epoch — so the
                network never sees exactly the same pixels twice.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <AugmentationDemo />
              </div>

              <h2 style={art.h2}>Teaching invariance</h2>
              <p>
                Each transform encodes a belief about the world. Flip and crop say{' '}
                <em>"position and framing don't define the object"</em>; brightness and
                color jitter say <em>"lighting and the camera's white balance don't
                either"</em>; blur and noise say <em>"neither does a cheap sensor."</em>{' '}
                The model can't satisfy all those variations by memorizing crops, so it's
                pushed toward the underlying object — it learns the{' '}
                <GTerm>invariance</GTerm> you baked in. The catch: only augment in ways
                that truly preserve the label. Flipping a cat is fine; flipping a "6"
                into a "9", or mirroring a road sign, teaches a lie.
              </p>

              <h2 style={art.h2}>Mixing whole images</h2>
              <p>
                A stranger family of tricks blends <em>two</em> images at once.{' '}
                <GTerm>Mixup</GTerm> averages their pixels; <GTerm>CutMix</GTerm> pastes a
                patch of one onto the other. The surprise is what happens to the label: it
                blends by exactly the same amount, so the target becomes a soft mixture
                like "60% cat, 40% dog." That alone makes the network humbler and its
                decision boundaries smoother.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <MixupCutmix />
              </div>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                A training pipeline is an ordered stack of random transforms, resampled
                independently per image per epoch. Roughly two families: <b>geometric</b>{' '}
                (flip, crop-and-resize, rotate, affine/perspective, elastic) and{' '}
                <b>photometric</b> (brightness, contrast, hue/saturation, grayscale, blur,
                Gaussian noise, JPEG artifacts). Toggle them in the demo above to see each
                family's effect in isolation.
              </p>
              <p>
                The single most important one for classification is <em>random
                resized crop</em>: sample a random area (e.g. 8–100% of the image) and
                aspect ratio, then resize to the network's input size. It bundles scale,
                translation, and framing invariance into one operation — which is why
                it's in essentially every ImageNet recipe.
              </p>

              <h2 style={art.h2}>Mixup &amp; CutMix</h2>
              <p>
                Mixup draws λ ~ Beta(α, α) and forms a convex combination of both inputs{' '}
                <em>and</em> their one-hot labels:
              </p>
              <MixupFormula />
              <p>
                CutMix instead pastes a box from image j into image i and sets λ to the{' '}
                <em>pasted area fraction</em> — keeping locally coherent textures (no
                ghosting) while acting as strong regional dropout. Both turn hard labels
                into soft ones, so they pair naturally with cross-entropy and overlap in
                spirit with label smoothing (chapter 6). <GTerm>Mosaic</GTerm> (YOLO)
                generalizes the idea to four images for detection.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <MixupCutmix />
              </div>

              <h2 style={art.h2}>RandAugment &amp; policies</h2>
              <p>
                Hand-tuning a dozen transforms and their probabilities is fiddly.{' '}
                <GTerm>AutoAugment</GTerm> searched for good policies with RL — effective
                but enormously expensive. <GTerm>RandAugment</GTerm> collapsed that to two
                knobs: <span style={art.inl}>N</span> (how many transforms to apply) and{' '}
                <span style={art.inl}>M</span> (a single global magnitude), sampled
                uniformly from a fixed menu. It matches the searched policies at a
                fraction of the cost and is the modern default; TrivialAugment later showed
                even <span style={art.inl}>N=1</span> with a random magnitude is
                competitive.
              </p>

              <h2 style={art.h2}>Test-time augmentation</h2>
              <p>
                <GTerm>Test-time augmentation</GTerm> (TTA) runs several augmented copies
                of a test image through the model and averages the predictions — the
                classic being a center crop plus its horizontal flip. It's a small, reliable
                accuracy bump for the price of extra forward passes, useful for
                leaderboards and ensembling but rarely worth the latency in production.
              </p>
              <Callout title="Match the augmentation to the task">
                Strong color jitter helps natural-image classification but can destroy a
                medical or remote-sensing signal where color <em>is</em> the label.
                Heavy rotation hurts text and digits. Augmentation encodes assumptions —
                only add the invariances your task actually has.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                Formally, augmentation is a way of injecting a <em>prior</em>: it expands
                each training point into a distribution of transformed versions and asks
                the model to be invariant (or, for mixing, linear) across that
                distribution. It regularizes by shrinking the space of functions
                consistent with the data, without touching the architecture.
              </p>
              <h2 style={art.h2}>Augmentation as a prior</h2>
              <p>
                Averaging the loss over a transform group is equivalent to a data-dependent
                regularizer (Chen et al. 2020 make the vicinal-risk argument precise for
                Mixup; Dao et al. 2019 cast augmentation as a kernel). It's also the engine
                of modern self-supervised learning: contrastive methods (SimCLR, MoCo) are
                <em>almost entirely</em> a question of which augmentations define "the same
                image" — strong crops + color jitter are what make the pretext task hard
                enough to teach useful features (the bridge to chapter 10's pretraining).
              </p>
              <h2 style={art.h2}>What can go wrong</h2>
              <p>
                Augmentation interacts with everything else. It can fight BatchNorm
                statistics if the augmented distribution drifts too far from test data;
                it can <em>under</em>-regularize if too weak and <em>destroy</em> signal if
                too strong (the magnitude M has a sweet spot, like any regularizer). Label
                preservation is the cardinal rule — RandAugment deliberately excludes
                transforms that flip class identity for a given dataset. And mixing methods
                assume class labels combine linearly, which is sensible for classification
                but needs care for detection/segmentation, where boxes and masks must be
                mixed consistently with the pixels.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Zhang et al.', 'mixup: Beyond empirical risk minimization', '2018'],
                  ['Yun et al.', 'CutMix: regularization strategy to train strong classifiers', '2019'],
                  ['Cubuk et al.', 'AutoAugment: learning augmentation policies from data', '2019'],
                  ['Cubuk et al.', 'RandAugment: practical automated data augmentation', '2020'],
                  ['Chen et al.', 'A simple framework for contrastive learning (SimCLR)', '2020'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <AugmentationDemo />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/deep-learning/regularization">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Regularization &amp; generalization</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/deep-learning/training-dynamics-transfer">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Training dynamics &amp; transfer</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Augmentation pipeline</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Mixup &amp; CutMix</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Regularization & generalization', 'Loss functions (label smoothing)', 'Training dynamics & transfer', 'Normalization (BN & aug)'].map((t) => (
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
  feq: { margin: '0 12px', color: 'var(--ink-faint)' },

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
