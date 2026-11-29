/* ============================================================
   Article / concept page — "Convolutional building blocks".
   Pillar B, chapter 3. Working DepthToggle with depth-dependent
   TOC, glossary hover-links, styled formulas and the PoolingDemo
   + SeparableConvCost + ReceptiveFieldCalc centerpieces.
   React island. Structured after ArticleNeurons.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import PoolingDemo from '../interactive/PoolingDemo';
import SeparableConvCost from '../interactive/SeparableConvCost';
import ReceptiveFieldCalc from '../interactive/ReceptiveFieldCalc';

type Depth = 'intuition' | 'mechanics' | 'deep';
const ACCENT = '#0d9488';

const TERMS: Record<string, string> = {
  pooling: 'Summarizing each small window of a feature map into one number (max or average) — downsampling plus a dose of translation invariance.',
  'global average pooling': 'Average each channel\'s entire map to a single number — turns any spatial size into a fixed-length vector.',
  '1×1 convolution': 'A conv that looks at one pixel but all channels: pure channel mixing, the cheapest way to grow or shrink depth.',
  'depthwise convolution': 'One spatial filter per channel, no channel mixing — the spatial half of a separable conv.',
  'receptive field': 'The patch of input pixels that can influence one particular output unit.',
  dilation: 'Spacing kernel taps d pixels apart — a k×k kernel covers a (k−1)·d+1 window with the same 9 weights.',
  'transposed convolution': 'A convolution rewired to upsample: each input value stamps a kernel onto a larger output. Also (misleadingly) called deconvolution.',
  'checkerboard artifacts': 'Grid-like patterns from transposed convs when kernel size isn\'t divisible by stride — uneven overlap of the stamped kernels.',
  stride: 'How far the window jumps between applications; stride 2 halves the spatial size.',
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

function RfFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>r</span><sub style={art.fsubt}>ℓ</sub>
      <span style={art.feq}>=</span>
      <span style={art.fserif}>r</span><sub style={art.fsubt}>ℓ−1</sub>
      <span style={{ margin: '0 8px', color: 'var(--ink-faint)' }}>+</span>
      <span style={{ fontSize: 20 }}>(</span>
      <span style={art.fserif}>k−1</span>
      <span style={{ fontSize: 20 }}>)</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>d</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>j</span><sub style={art.fsubt}>ℓ−1</sub>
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

export default function ArticleConvBlocks() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['A small vocabulary', 'Shrinking on purpose', 'Splitting the conv in two', 'How far can a unit see?']
      : depth === 'mechanics'
      ? ['The conv layer, fully specified', 'Pooling & strides', 'Separable & grouped convs', 'RF arithmetic', 'Going back up']
      : ['Effective receptive fields', 'The bottleneck pattern', 'References'];

  return (
    <article style={art.root} className="rise">
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/deep-learning">Deep Learning</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Convolutional building blocks</span>
      </nav>

      <div style={art.layout}>
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: ACCENT }}>Pillar B · Deep Learning</div>
            <h1 style={art.h1}>Convolutional building blocks</h1>
            <p style={art.dek}>
              Every CNN backbone — ResNet, MobileNet, the conv stem of a ViT — is
              assembled from half a dozen Lego bricks: convs of a few flavors, pooling,
              strides, dilation. Learn the bricks and their costs, and architecture
              diagrams stop being wallpaper.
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
                The previous chapter ended with the convolution as an idea — small
                window, shared weights. A real conv <em>layer</em> adds the channel
                dimension: it takes a stack of feature maps in, applies a bank of
                learned filters, and emits a new stack. Everything else in this chapter
                is a variation on three questions: how do maps <b>shrink</b>, what does
                a layer <b>cost</b>, and how far can one output <b>see</b>?
              </p>
              <h2 style={art.h2}>Shrinking on purpose</h2>
              <p>
                Networks downsample relentlessly — 224×224 in, 7×7 out — because
                resolution is expensive and, past a point, uninformative.{' '}
                <GTerm>Pooling</GTerm> is the classic shrinker: summarize each little
                window by its max ("did the feature fire here?") or average. As a
                bonus, the summary barely changes when the input shifts a pixel — a
                first taste of the invariance that lets a classifier not care{' '}
                <em>where</em> the cat sits.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <PoolingDemo />
              </div>

              <h2 style={art.h2}>Splitting the conv in two</h2>
              <p>
                A standard conv does two jobs in one kernel: it looks around in space{' '}
                <em>and</em> blends channels. MobileNet's insight was that you can do
                the jobs separately — first a <GTerm term="depthwise convolution">
                per-channel spatial filter</GTerm>, then a{' '}
                <GTerm term="1×1 convolution">1×1 channel mixer</GTerm> — for roughly
                an eighth of the compute. That arithmetic is the difference between
                cloud and phone:
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <SeparableConvCost />
              </div>

              <h2 style={art.h2}>How far can a unit see?</h2>
              <p>
                A single 3×3 conv sees 3 pixels across. Stack another and the{' '}
                <GTerm>receptive field</GTerm> grows to 5 — slowly. The fast levers are{' '}
                <GTerm term="stride">strides</GTerm> (after a stride-2 layer, every
                later layer's pixels are worth double) and{' '}
                <GTerm>dilation</GTerm> (spread the kernel's fingers apart for free
                reach). Build a few stacks below and watch what actually moves the
                number — a unit can't recognize what it can't see, so detectors of big
                objects live deep, behind strides.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <ReceptiveFieldCalc />
              </div>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                A conv layer maps a <span style={art.inl}>C_in×H×W</span> tensor to{' '}
                <span style={art.inl}>C_out×H′×W′</span> with a weight tensor of shape{' '}
                <span style={art.inl}>C_out×C_in×k×k</span>: each output channel has
                its own k×k filter <em>per input channel</em>, summed over channels.
                Cost: <span style={art.inl}>k²·C_in·C_out</span> params,{' '}
                <span style={art.inl}>k²·C_in·C_out·H′·W′</span> MACs. Output size:{' '}
                <span style={art.inl}>H′ = ⌊(H + 2p − d(k−1) − 1)/s⌋ + 1</span> — the
                same stride/padding/dilation arithmetic as the Foundations ConvDemo,
                now with channels multiplying everything.
              </p>
              <h2 style={art.h2}>Pooling &amp; strides</h2>
              <p>
                Max pooling propagates gradient only to the argmax input (a hard
                routing decision); average pooling spreads it evenly. Neither has
                parameters. A stride-2 conv subsumes pooling — downsampling{' '}
                <em>and</em> a learned transform in one layer — which is why modern
                backbones mostly dropped explicit pooling layers except for the final{' '}
                <GTerm>global average pooling</GTerm>, which collapses{' '}
                <span style={art.inl}>C×H×W → C</span> and freed classifiers from the
                giant FC layers of the AlexNet era.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <PoolingDemo />
              </div>

              <h2 style={art.h2}>Separable &amp; grouped convs</h2>
              <p>
                Grouped convolution splits channels into g independent groups
                (params ÷ g); depthwise is the extreme g = C_in. Depthwise+pointwise
                costs <span style={art.inl}>k²·C_in + C_in·C_out</span> against the
                standard <span style={art.inl}>k²·C_in·C_out</span> — a saving factor
                of <span style={art.inl}>1/(1/C_out + 1/k²)</span>, ≈ k² when C_out is
                large. The demo's split bar shows the punchline people miss: after the
                split, the <em>1×1 mixing</em> dominates the budget, not the spatial
                filtering.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <SeparableConvCost />
              </div>

              <h2 style={art.h2}>RF arithmetic</h2>
              <p>
                Track two numbers down the stack: the jump{' '}
                <span style={art.inl}>j</span> (input pixels between adjacent units at
                this depth, the product of strides so far) and the receptive field:
              </p>
              <RfFormula />
              <p>
                Strides don't enlarge the RF directly — they multiply{' '}
                <span style={art.inl}>j</span>, so every <em>subsequent</em> layer
                contributes double. Dilation multiplies a layer's own contribution by d
                with zero parameter cost, which is why semantic-segmentation backbones
                (DeepLab) swap late strides for dilation: reach without resolution loss.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <ReceptiveFieldCalc />
              </div>

              <h2 style={art.h2}>Going back up</h2>
              <p>
                Dense-prediction tasks must return to full resolution.{' '}
                <GTerm term="transposed convolution">Transposed convs</GTerm> learn the
                upsampling (each input stamps a weighted kernel into the output), but
                uneven stamp overlap causes{' '}
                <GTerm>checkerboard artifacts</GTerm> when k % s ≠ 0 — the famous
                Distill diagnosis. The boring fix won: bilinear-resize then 3×3 conv,
                which is what most modern decoders (and U-Net's better halves) use.
              </p>
              <Callout title="Reading an architecture table">
                Every backbone spec is these bricks in a column: kernel, stride,
                channels, repeats. Cross-check any row with the cost demo above and
                you can audit a paper's FLOPs claim yourself — a skill the
                Architectures pillar leans on heavily.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                Two refinements separate the textbook picture from practice: receptive
                fields aren't what the arithmetic says, and channel bottlenecks — not
                spatial kernels — organize modern blocks.
              </p>
              <h2 style={art.h2}>Effective receptive fields</h2>
              <p>
                Luo et al. (2016) measured what input pixels <em>actually</em> influence
                an output unit and found a Gaussian-ish blob occupying a fraction of the
                theoretical RF — central paths through the network are exponentially
                more numerous than edge-touching ones. The effective RF grows ~√depth,
                shrinks further after training concentrates weights, and explains why
                nominally "global" deep CNNs still miss long-range context — the gap
                attention layers were brought in to fill. Practical corollary: don't
                trust the calculator's number as "what the net sees"; treat it as an
                upper bound.
              </p>
              <h2 style={art.h2}>The bottleneck pattern</h2>
              <p>
                ResNet's bottleneck block — 1×1 reduce, 3×3 process, 1×1 expand — and
                MobileNetV2's <em>inverted</em> bottleneck (1×1 expand, depthwise 3×3,
                1×1 project, with the skip across the <em>narrow</em> ends) are the two
                canonical answers to the same budget question: spend channel capacity
                where features mix, keep spatial filtering cheap. ConvNeXt (2022)
                closed the loop by rebuilding ResNet with transformer-era choices —
                7×7 depthwise kernels, inverted bottlenecks, LayerNorm — and matching
                Swin, demonstrating that the building blocks in this chapter, tuned
                well, remained competitive with attention. The blocks are the unit of
                architecture evolution; the Architectures pillar tracks that story.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Springenberg et al.', 'Striving for simplicity: the all convolutional net', '2015'],
                  ['Luo et al.', 'Understanding the effective receptive field in deep CNNs', '2016'],
                  ['Odena, Dumoulin & Olah', 'Deconvolution and checkerboard artifacts (Distill)', '2016'],
                  ['Howard et al.', 'MobileNets: efficient convolutional networks for mobile vision', '2017'],
                  ['Liu et al.', 'A ConvNet for the 2020s (ConvNeXt)', '2022'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <ReceptiveFieldCalc />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/deep-learning/activation-functions">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Activation functions</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/deep-learning/backpropagation">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Backpropagation</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Pooling demo</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Separable cost</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ RF calculator</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Convolution & correlation', 'From neurons to networks', 'ResNet & ConvNeXt', 'Deployment & FLOPs'].map((t) => (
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
