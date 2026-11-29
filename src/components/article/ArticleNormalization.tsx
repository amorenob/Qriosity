/* ============================================================
   Article / concept page — "Normalization".
   Pillar B, chapter 7. Working DepthToggle with depth-dependent
   TOC, glossary hover-links, styled formulas and the NormAxes
   centerpiece. React island. Structured after ArticleNeurons.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import NormAxes from '../interactive/NormAxes';

type Depth = 'intuition' | 'mechanics' | 'deep';
const ACCENT = '#0d9488';

const TERMS: Record<string, string> = {
  normalization: 'Standardizing activations (subtract a mean, divide by a deviation) somewhere inside the network, every forward pass.',
  batchnorm: 'Normalize each channel over the whole batch and all positions; the 2015 technique that made deep nets dramatically easier to train.',
  layernorm: 'Normalize each sample over its own channels/features — batch-independent, the transformer default.',
  groupnorm: 'Normalize within groups of channels per sample; batch-independent BatchNorm substitute for small-batch vision tasks.',
  'running statistics': 'Exponential averages of batch means/variances collected during training, frozen and reused at inference.',
  'train/eval mode': 'BatchNorm behaves differently in training (batch stats) vs evaluation (running stats) — the classic source of "works in train, fails in eval" bugs.',
  'internal covariate shift': 'The original (now disputed) explanation for BatchNorm: each layer\'s input distribution keeps moving as earlier layers update.',
  'γ and β': 'Learned per-channel scale and shift applied after normalizing — so the network can undo the standardization where it hurts.',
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

function NormFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>ŷ</span>
      <span style={art.feq}>=</span>
      <span style={art.fserif}>γ</span>
      <span style={art.fdot}>·</span>
      <span style={{ fontSize: 20 }}>(</span>
      <span style={art.fserif}>x − μ</span>
      <span style={{ fontSize: 20 }}>)</span>
      <span style={{ margin: '0 8px', color: 'var(--ink-faint)' }}>/</span>
      <span style={art.fserif}>σ</span>
      <span style={{ margin: '0 8px', color: 'var(--ink-faint)' }}>+</span>
      <span style={art.fserif}>β</span>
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

export default function ArticleNormalization() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['Keeping signals in range', 'One formula, four slices', 'The batch catch']
      : depth === 'mechanics'
      ? ['The shared formula', 'Choosing the slice', 'Train vs eval', 'The small-batch problem']
      : ['Why BN actually helps', 'Norm placement & norm-free nets', 'References'];

  return (
    <article style={art.root} className="rise">
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/deep-learning">Deep Learning</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Normalization</span>
      </nav>

      <div style={art.layout}>
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: ACCENT }}>Pillar B · Deep Learning</div>
            <h1 style={art.h1}>Normalization</h1>
            <p style={art.dek}>
              Batch, Layer, Instance, Group — four names that sound like a taxonomy
              exam are actually one operation with one question attached: which slice
              of the activation tensor do you average over? Answer that, and every
              trade-off follows.
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>June 12, 2026</b></span>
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
                Deep networks are assembly lines where every station's output feeds the
                next station's input — and during training, every station keeps
                changing. Signals drift: one layer's outputs grow hot, the next layer's
                activations saturate, gradients misbehave.{' '}
                <GTerm>Normalization</GTerm> inserts thermostats: at chosen points,
                re-center and re-scale the signal so each layer always receives inputs
                in a familiar range, no matter what the layers before it just did.
              </p>
              <h2 style={art.h2}>One formula, four slices</h2>
              <p>
                Every normalization layer computes the same thing — subtract a mean,
                divide by a standard deviation, then let learned knobs (
                <GTerm term="γ and β">γ and β</GTerm>) re-scale and re-shift. The only
                design decision is <em>which values get averaged together</em> to make
                that mean. Average across the whole batch? Across one image's channels?
                One feature map alone? That single choice is the entire difference
                between BatchNorm, LayerNorm, InstanceNorm and GroupNorm.
              </p>
              <Callout kind="live" title="See the slices">
                Click any tile below and flip between the four norms — the indigo
                region is exactly the set of values pooled into that tile's statistics.
                The whole taxonomy is this picture.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <NormAxes />
              </div>

              <h2 style={art.h2}>The batch catch</h2>
              <p>
                <GTerm term="batchnorm">BatchNorm</GTerm>'s slice crosses{' '}
                <em>samples</em>: your image's activations get standardized using
                statistics from whoever else shares the batch. With 256 images that's a
                stable average; with 2 (common in detection and segmentation, where
                images are huge) it's noise — and at inference there's no batch at all,
                so BN must carry frozen <GTerm term="running statistics">running
                averages</GTerm> from training. The other three norms stay inside a
                single sample, which is why transformers (LayerNorm) and detectors
                (GroupNorm) reach for them: no batch, no catch.
              </p>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                Over its chosen slice, a norm layer computes μ and σ², then:
              </p>
              <NormFormula />
              <p>
                (with an ε inside the root for safety). The learned per-channel γ, β
                matter: normalization alone would forbid the network from ever having a
                large-mean or high-variance representation; γ and β return that freedom
                while keeping the <em>optimization</em> benefits of standardized
                intermediate signals. In code, the four norms differ in one line — the
                axes passed to <span style={art.inl}>mean()</span> /{' '}
                <span style={art.inl}>var()</span>.
              </p>
              <h2 style={art.h2}>Choosing the slice</h2>
              <p>
                <GTerm term="batchnorm">BatchNorm</GTerm>: pool (N, H, W) per channel —
                strongest statistics, batch-coupled.{' '}
                <GTerm term="layernorm">LayerNorm</GTerm>: pool (C, H, W) per sample —
                batch-proof, the transformer default (per token, pooling the embedding
                dimension). InstanceNorm: pool (H, W) per sample <em>and</em> channel —
                erases per-image contrast/style, hence style transfer and AdaIN.{' '}
                <GTerm term="groupnorm">GroupNorm</GTerm>: pool (C/G, H, W) — Wu &amp;
                He's interpolation that holds accuracy from batch 32 down to batch 1.
                Click through all four in the widget; the counts panel shows how many
                numbers feed each estimate, which is the stability story in miniature.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <NormAxes />
              </div>

              <h2 style={art.h2}>Train vs eval</h2>
              <p>
                During training BN normalizes with the <em>current batch's</em> μ, σ
                and updates running averages{' '}
                <span style={art.inl}>μ_run ← (1−m)·μ_run + m·μ_batch</span>; at eval
                it uses the frozen running averages — a genuinely different function.
                Forgetting <span style={art.inl}>model.eval()</span> (or fine-tuning
                with BN layers unfrozen on a tiny dataset, corrupting the running
                stats) remains one of the most common bugs in applied vision. None of
                this applies to Layer/Instance/Group norm — same computation in both
                modes.
              </p>
              <Callout title="The small-batch problem, quantified">
                BN's μ_batch is an estimate whose variance scales like 1/N. Below
                N ≈ 8 the noise becomes regularization-by-accident at best and
                divergence at worst; GroupNorm's per-sample statistics don't care.
                That's the entire reason detection frameworks default to GN or to
                "SyncBN" (pool statistics across GPUs to recover an effective large N).
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                BatchNorm arrived with a theory — reducing{' '}
                <GTerm>internal covariate shift</GTerm> — that probably isn't why it
                works. The aftermath is a useful case study in how empirics outrun
                explanations.
              </p>
              <h2 style={art.h2}>Why BN actually helps</h2>
              <p>
                Santurkar et al. (2018) showed BN helps even when covariate shift is
                deliberately re-injected; their measurements point instead to a{' '}
                <em>smoother optimization landscape</em> — more predictable gradients
                tolerating larger learning rates. Complementary results: BN makes the
                network invariant to weight-scale (decoupling weight norm from
                direction, interacting oddly with weight decay), acts as a mild
                regularizer through batch-statistics noise (part of why BN models
                sometimes drop accuracy when batch grows), and biases residual
                networks toward identity at init, taming early training. The honest
                summary: BN is several entangled effects, and "covariate shift" was a
                name, not a mechanism.
              </p>
              <h2 style={art.h2}>Norm placement &amp; norm-free nets</h2>
              <p>
                Where the norm sits matters as much as which: post-norm transformers
                (norm after the residual add) train unstably at depth; pre-norm (norm
                inside the branch) keeps the residual path clean and is now standard —
                echoing ResNet v2's "identity mappings" finding for CNNs. RMSNorm
                drops the mean-centering and just divides by the RMS — cheaper, and
                the default in modern LLMs. And norm-free research (Fixup, SkipInit,
                NFNets with adaptive gradient clipping) demonstrates normalization is
                a <em>sufficient</em> tool for trainability, not a necessary one —
                careful init and clipping can substitute, at the cost of fragility.
                For vision practice the decision tree stays short: CNN + big batches →
                BN; small batches → GN; transformer → pre-norm LN (or RMSNorm).
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Ioffe & Szegedy', 'Batch normalization: accelerating deep network training', '2015'],
                  ['Ba, Kiros & Hinton', 'Layer normalization', '2016'],
                  ['Wu & He', 'Group normalization', '2018'],
                  ['Santurkar et al.', 'How does batch normalization help optimization?', '2018'],
                  ['Brock et al.', 'High-performance large-scale image recognition without normalization (NFNets)', '2021'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <NormAxes />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/deep-learning/loss-functions">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Loss functions</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/deep-learning/regularization">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Regularization &amp; generalization</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Norm axes</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Activation functions', 'Initialization', 'Optimization & training', 'Transformers & LayerNorm'].map((t) => (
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
