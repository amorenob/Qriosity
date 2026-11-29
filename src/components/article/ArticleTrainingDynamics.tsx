/* ============================================================
   Article / concept page — "Training dynamics & transfer".
   Pillar B, chapter 10 (final). DepthToggle with depth-dependent
   TOC, glossary hover-links, and the InitVariance +
   FineTuneStrategy centerpieces. React island. Structured
   after ArticleRegularization.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import InitVariance from '../interactive/InitVariance';
import FineTuneStrategy from '../interactive/FineTuneStrategy';

type Depth = 'intuition' | 'mechanics' | 'deep';
const ACCENT = '#0d9488';

const TERMS: Record<string, string> = {
  initialization: 'The random starting values of the weights. Their scale decides whether activation and gradient variance survive depth — before any learning happens.',
  'xavier': 'Glorot init: draw weights with variance 1/n (fan-in) so a symmetric activation preserves signal variance across layers.',
  'he': 'Kaiming init: variance 2/n, the factor of 2 compensating for ReLU zeroing half its inputs.',
  'transfer learning': 'Reusing a model pretrained on a large dataset as the starting point for a new, usually smaller, task.',
  'fine-tuning': 'Continuing to train (some of) a pretrained model\'s weights on the new task, as opposed to using it as a fixed feature extractor.',
  'linear probing': 'Freezing the whole backbone and training only a new linear head — the strongest, cheapest transfer baseline for small data.',
  'self-supervised': 'Learning representations from unlabeled images by solving a pretext task — contrastive (SimCLR, MoCo), masked modeling (MAE), or self-distillation (DINO).',
  distillation: 'Training a small "student" to match a large "teacher" model\'s soft outputs — transferring knowledge into a cheaper network.',
  'catastrophic forgetting': 'When fine-tuning at too high a learning rate erases the useful pretrained features instead of adapting them.',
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

function HeFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>Var(W)</span>
      <span style={art.feq}>=</span>
      <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', margin: '0 4px' }}>
        <span style={art.fserif}>2</span>
        <span style={{ borderTop: '1.5px solid var(--ink)', padding: '0 4px' }}><span style={art.fserif}>n</span><sub style={art.fsubt}>in</sub></span>
      </span>
      <span style={{ margin: '0 16px', color: 'var(--ink-faint)', fontSize: 16 }}>(He, for ReLU)</span>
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

export default function ArticleTrainingDynamics() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['The first step matters', 'Standing on giants', 'Learning without labels']
      : depth === 'mechanics'
      ? ['Initialization, exactly', 'Transfer & fine-tuning', 'Self-supervised pretraining', 'Distillation & friends']
      : ['Why init scaling works', 'The pretraining era', 'References'];

  return (
    <article style={art.root} className="rise">
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/deep-learning">Deep Learning</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Training dynamics &amp; transfer</span>
      </nav>

      <div style={art.layout}>
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: ACCENT }}>Pillar B · Deep Learning</div>
            <h1 style={art.h1}>Training dynamics &amp; transfer</h1>
            <p style={art.dek}>
              Two questions bracket every training run: where do the weights{' '}
              <em>start</em>, and do they have to start from scratch at all? The first is
              initialization; the second is transfer learning — and together they explain
              why modern vision rarely trains from zero.
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>June 16, 2026</b></span>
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
                Before a network learns anything, someone has to fill its weights with
                random numbers. It sounds like a formality — but the <em>scale</em> of
                those numbers decides whether a deep net can train at all. Too small and
                the signal fades to nothing as it passes through the layers; too large and
                it blows up. <GTerm>Initialization</GTerm> is the art of picking the one
                scale that keeps the signal alive all the way down.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <InitVariance />
              </div>

              <h2 style={art.h2}>Standing on giants</h2>
              <p>
                The bigger idea is that you usually shouldn't start from random at all. A
                model pretrained on millions of images has already learned to see — edges
                and textures in its early layers, object parts in its late ones.{' '}
                <GTerm>Transfer learning</GTerm> reuses that: keep the pretrained backbone,
                attach a fresh head for your task, and either freeze the backbone or gently
                <GTerm term="fine-tuning"> fine-tune</GTerm> it. The less data you have, the
                more you should freeze.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <FineTuneStrategy />
              </div>

              <h2 style={art.h2}>Learning without labels</h2>
              <p>
                Where do the pretrained weights themselves come from? Increasingly, from{' '}
                <em>unlabeled</em> images. <GTerm>Self-supervised</GTerm> methods invent a
                task that needs no human annotation — "are these two crops from the same
                photo?" (contrastive), or "fill in the 75% of patches I hid" (masked image
                modeling) — and in solving it the network learns features that transfer
                beautifully. It's how vision learned to bootstrap itself.
              </p>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                Initialization picks the variance of the random weights so that activation
                variance is preserved layer to layer. For a layer with{' '}
                <span style={art.inl}>n</span> inputs, <GTerm>Xavier</GTerm>/Glorot uses
                Var(W) = 1/n (good for symmetric activations like tanh); <GTerm>He</GTerm>/
                Kaiming uses
              </p>
              <HeFormula />
              <p>
                — the factor of 2 paying back the variance ReLU destroys by zeroing half
                its inputs. The demo above is this equation, measured: push a standard-normal
                vector through 14 layers and watch the std hold near 1 for the matched
                init/activation pair, and vanish or explode otherwise.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <InitVariance />
              </div>

              <h2 style={art.h2}>Transfer &amp; fine-tuning</h2>
              <p>
                The standard recipe: replace the classification head, then choose how much
                of the backbone to unfreeze. <GTerm>Linear probing</GTerm> trains only the
                head — fast, hard to overfit, the strongest baseline for a few hundred to a
                few thousand images. Full fine-tuning updates everything and wins when data
                is plentiful. In between, unfreeze the last stage(s). Two practical knobs:
                use a <em>lower</em> learning rate than from-scratch training (you're
                adapting, not rebuilding), and often a <em>discriminative</em> rate —
                smaller for early layers, larger near the head.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <FineTuneStrategy />
              </div>

              <h2 style={art.h2}>Self-supervised pretraining</h2>
              <p>
                Three families dominate. <b>Contrastive</b> (SimCLR, MoCo) pulls together
                two augmentations of the same image and pushes apart different images — and
                is almost entirely about <em>which</em> augmentations (chapter 9).{' '}
                <b>Masked image modeling</b> (MAE, BEiT) hides most patches and reconstructs
                them, a vision analogue of masked language modeling that scales well with
                ViTs. <b>Self-distillation</b> (DINO) trains a student to match a slowly-
                updated teacher's output on different views, producing features good enough
                to segment objects with no labels at all.
              </p>

              <h2 style={art.h2}>Distillation &amp; friends</h2>
              <p>
                <GTerm>Distillation</GTerm> trains a small student to match a large teacher's
                soft probabilities — the teacher's "dark knowledge" (its relative confidence
                across wrong classes) is a richer target than a one-hot label. Alongside it
                live the label-efficient regimes: <em>semi-supervised</em> learning
                (pseudo-labeling unlabeled data), <em>curriculum</em> learning (easy
                examples first), and <em>weak supervision</em> (noisy web labels at scale).
              </p>
              <Callout title="Fine-tune gently">
                The most common transfer failure is <GTerm term="catastrophic forgetting">
                catastrophic forgetting</GTerm>: too high a learning rate wipes out the
                pretrained features before they can adapt. Warm up, use a small LR, and
                consider freezing for the first few epochs — then unfreeze.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                Init scaling and pretraining are two answers to the same problem: deep
                networks are hard to optimize, and a good starting point is worth more than
                any single clever trick during training.
              </p>
              <h2 style={art.h2}>Why init scaling works</h2>
              <p>
                Glorot &amp; Bengio (2010) derived 1/n by demanding that both the forward
                activations and the backward gradients keep constant variance across layers;
                He et al. (2015) corrected the constant to 2/n for ReLU's rectified
                distribution, which is what finally let very deep plain CNNs train. The same
                accounting motivates residual connections and normalization (chapters 3, 7):
                each is another way to keep the per-layer Jacobian near isometry, so signal
                and gradient neither vanish nor explode. Modern recipes lean on all three at
                once, which is why init alone matters less than it did in 2012 — but get it
                badly wrong and nothing else saves you, as the demo shows.
              </p>
              <h2 style={art.h2}>The pretraining era</h2>
              <p>
                Transfer reframed the field: the expensive, general work happens once during
                pretraining, and each downstream task is a cheap adaptation. Supervised
                ImageNet pretraining dominated for years (and He et al. 2019, "Rethinking
                ImageNet Pre-training", usefully cautioned that it mostly buys <em>speed</em>,
                not a ceiling, when target data is abundant). Self-supervision then removed
                the label bottleneck — SimCLR/MoCo, then MAE and DINO — so pretraining could
                ride the entire web of unlabeled images. The throughline of this whole
                pillar: architecture, optimization, regularization, augmentation, and
                initialization all exist to make that one pretraining run land in a flat,
                transferable basin — and everything after is a short walk from there.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Glorot & Bengio', 'Understanding the difficulty of training deep feedforward nets', '2010'],
                  ['He et al.', 'Delving deep into rectifiers (He initialization)', '2015'],
                  ['He et al.', 'Rethinking ImageNet pre-training', '2019'],
                  ['Chen et al.', 'A simple framework for contrastive learning (SimCLR)', '2020'],
                  ['He et al.', 'Masked autoencoders are scalable vision learners (MAE)', '2022'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <FineTuneStrategy />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/deep-learning/data-augmentation">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Data augmentation</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/deep-learning">
              <span style={art.pnDir}>Up →</span>
              <span style={art.pnTitle}>Deep Learning — all chapters</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Init variance probe</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Fine-tune strategy</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Optimization & training', 'Normalization', 'Data augmentation', 'Activation functions'].map((t) => (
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
