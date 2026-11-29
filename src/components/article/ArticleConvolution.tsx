/* ============================================================
   Article / concept page — "Convolution & correlation".
   Working DepthToggle (Intuition / Mechanics / Deep dive) with a
   depth-dependent TOC, glossary hover-links, styled formulas and
   the ConvDemo centerpiece. React island.
   Ported from the design prototype (cvexps/project/article.jsx).
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import { GLOSSARY } from '../../data/glossary';
import ConvDemo from '../interactive/ConvDemo';

type Depth = 'intuition' | 'mechanics' | 'deep';

/* glossary hover-link */
function GTerm({ children, term }: { children: ReactNode; term?: string }) {
  const k = (term || (typeof children === 'string' ? children : '')).toLowerCase();
  const def = GLOSSARY[k];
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

function CodeBlock() {
  const [copied, setCopied] = useState(false);
  const code = `import torch.nn.functional as F

# x: (N, C_in, H, W)   weight: (C_out, C_in, kH, kW)
y = F.conv2d(x, weight,
             stride=2,        # step between windows
             padding=1,       # zero-border so edges keep size
             dilation=1)      # spacing between kernel taps

# output H,W  =  floor((H + 2*pad - dilation*(kH-1) - 1) / stride) + 1`;
  return (
    <div style={art.code}>
      <div style={art.codeBar}>
        <span style={art.codeLang}>python · torch</span>
        <button style={art.copyBtn} onClick={() => { navigator.clipboard?.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1400); }}>
          {copied ? '✓ copied' : 'copy'}
        </button>
      </div>
      <pre style={art.pre}><code>
        <span style={cl.kw}>import</span> torch.nn.functional <span style={cl.kw}>as</span> F{'\n\n'}
        <span style={cl.cm}># x: (N, C_in, H, W)   weight: (C_out, C_in, kH, kW)</span>{'\n'}
        y = F.<span style={cl.fn}>conv2d</span>(x, weight,{'\n'}
        {'             '}stride=<span style={cl.num}>2</span>,        <span style={cl.cm}># step between windows</span>{'\n'}
        {'             '}padding=<span style={cl.num}>1</span>,       <span style={cl.cm}># zero-border so edges keep size</span>{'\n'}
        {'             '}dilation=<span style={cl.num}>1</span>)      <span style={cl.cm}># spacing between kernel taps</span>{'\n\n'}
        <span style={cl.cm}># output H,W = floor((H + 2·pad − dil·(kH−1) − 1) / stride) + 1</span>
      </code></pre>
    </div>
  );
}

/* the convolution / cross-correlation formula, styled (no KaTeX dep) */
function ConvFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>S</span>(<span style={art.fit}>i</span>,<span style={art.fit}>j</span>)
      <span style={art.feq}>=</span>
      <span style={art.fsum}>∑<span style={art.fsub}>m</span></span>
      <span style={art.fsum}>∑<span style={art.fsub}>n</span></span>
      <span style={art.fserif}>I</span>(<span style={art.fit}>i</span>+<span style={art.fit}>m</span>,{' '}<span style={art.fit}>j</span>+<span style={art.fit}>n</span>)
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>K</span>(<span style={art.fit}>m</span>,<span style={art.fit}>n</span>)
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

export default function ArticleConvolution() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['Sliding & summing', 'Three dials']
      : depth === 'mechanics'
      ? ['The formula', 'Output shape', 'In PyTorch', 'Receptive field']
      : ['Separability', 'Spectral view', 'References'];

  return (
    <article style={art.root} className="rise">
      {/* breadcrumb */}
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/foundations">Foundations</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Convolution & correlation</span>
      </nav>

      <div style={art.layout}>
        {/* main column */}
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: '#4f46e5' }}>Pillar A · Foundations</div>
            <h1 style={art.h1}>Convolution & correlation</h1>
            <p style={art.dek}>
              The single operation that turns a stack of pixels into features. Slide a small
              window of weights across an image and you get edges, textures, and — eventually —
              everything a vision model knows.
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>Feb 12, 2026</b></span>
              <span style={art.metaDot}>·</span>
              <span>14 min read</span>
              <span style={art.metaDot}>·</span>
              <span style={art.verified}>✓ verified</span>
            </div>
          </header>

          <DepthToggle depth={depth} setDepth={setDepth} />

          {/* ——— body, varies by depth ——— */}
          {depth === 'intuition' && (
            <div style={art.prose} key="i">
              <p style={art.lead}>
                Imagine a tiny <GTerm>kernel</GTerm> — a 3×3 stencil — laid on the top-left corner
                of an image. You multiply each weight by the pixel under it, add up the nine
                results, and write that single number into a new image. Then you slide the stencil
                one step to the right and repeat. That sliding-and-summing is all a convolution is.
              </p>
              <p>
                The new image it produces is a <GTerm>feature map</GTerm>. Different stencils
                reveal different things: one finds vertical edges, another blurs, another sharpens.
                The magic of deep learning is that the network <em>learns</em> what the stencils
                should be, instead of us picking them by hand.
              </p>
              <h2 style={art.h2}>Three dials that change the result</h2>
              <p>
                <GTerm>Stride</GTerm> is how big a step the stencil takes — a bigger step makes a
                smaller, coarser output. <GTerm>Padding</GTerm> adds a border so the stencil can
                reach the very edge pixels without falling off. <GTerm term="dilation">Dilation</GTerm>{' '}
                spreads the stencil's taps apart so it can “see” a wider area without getting bigger.
              </p>
              <Callout kind="live" title="Try it yourself">
                Pick an image and a kernel below, then hover any output cell to watch which input
                pixels it came from. Crank the stride and see the feature map shrink.
              </Callout>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                Formally, what CNNs call “convolution” is <em>cross-correlation</em>: the kernel is
                not flipped. For an input <span style={art.inl}>I</span> and kernel{' '}
                <span style={art.inl}>K</span>, each output value is a sum of element-wise products
                over the kernel's footprint.
              </p>
              <ConvFormula />
              <p>
                With <GTerm>stride</GTerm> <span style={art.inl}>s</span>,{' '}
                <GTerm>padding</GTerm> <span style={art.inl}>p</span> and{' '}
                <GTerm term="dilation">dilation</GTerm> <span style={art.inl}>d</span>, the output
                side length for a <span style={art.inl}>k</span>×<span style={art.inl}>k</span> kernel
                on an <span style={art.inl}>n</span>×<span style={art.inl}>n</span> input is:
              </p>
              <div style={art.formula}>
                <span style={art.fserif}>n</span><sub style={art.fsubt}>out</sub>
                <span style={art.feq}>=</span>
                <span style={art.ffrac}>
                  <span style={art.fnum}>n + 2p − d(k−1) − 1</span>
                  <span style={art.fden}>s</span>
                </span>
                <span style={art.fdot}>{' '}</span>+ 1
              </div>
              <h2 style={art.h2}>In PyTorch</h2>
              <p>
                Every framework exposes this as a single call. The shape formula above is exactly
                what <span style={art.inl}>conv2d</span> uses to allocate its output.
              </p>
              <CodeBlock />
              <Callout title="Receptive field">
                Stack two 3×3 convolutions and each output sees a 5×5 input window — the{' '}
                <GTerm term="receptive field">receptive field</GTerm> grows with depth. Dilation
                grows it faster, without extra parameters.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                A dense 2-D convolution costs{' '}
                <span style={art.inl}>O(n²·k²·C_in·C_out)</span> multiply-accumulates. Most of the
                engineering of efficient CNNs is about attacking those factors.
              </p>
              <h2 style={art.h2}>Separability</h2>
              <p>
                A Gaussian kernel is <em>rank-1</em>: it factors into an outer product of two 1-D
                kernels, so an <span style={art.inl}>k×k</span> blur becomes two{' '}
                <span style={art.inl}>k×1</span> passes — <span style={art.inl}>2k</span> ops instead
                of <span style={art.inl}>k²</span>. Depthwise-separable convolutions (MobileNet)
                generalize the same trick across channels.
              </p>
              <h2 style={art.h2}>Spectral view</h2>
              <p>
                Convolution in space is multiplication in frequency. For large kernels an FFT-based
                convolution beats the direct sum — the crossover is around{' '}
                <span style={art.inl}>k ≈ 11</span> on most hardware, which is why CNN kernels stay
                small and depth does the work instead.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['LeCun et al.', 'Gradient-based learning applied to document recognition', '1998'],
                  ['Simonyan & Zisserman', 'Very deep convolutional networks (VGG)', '2014'],
                  ['Yu & Koltun', 'Multi-scale context aggregation by dilated convolutions', '2016'],
                  ['Howard et al.', 'MobileNets: efficient CNNs for mobile vision', '2017'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* the centerpiece — always shown */}
          <div style={{ margin: '34px 0 10px' }}>
            <ConvDemo />
          </div>

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/foundations/point-operations">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Point operations & histograms</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/foundations/morphological-filtering">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Nonlinear & morphological filtering</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Convolution playground</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Receptive fields', 'Pooling & striding', 'ResNet backbone', 'Transposed convolution'].map((t) => (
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

const cl: Record<string, CSSProperties> = {
  kw: { color: '#7c3aed', fontWeight: 600 },
  fn: { color: '#0d9488', fontWeight: 600 },
  num: { color: '#be123c' },
  cm: { color: '#9b9aa3', fontStyle: 'italic' },
};

const art: Record<string, CSSProperties> = {
  root: { maxWidth: 'var(--maxw)', margin: '0 auto', padding: '30px 32px 90px' },
  crumbs: { display: 'flex', alignItems: 'center', gap: 9, fontSize: 13, marginBottom: 26 },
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

  depthWrap: { display: 'flex', alignItems: 'center', gap: 14, padding: '14px 0 0', marginBottom: 8 },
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

  formula: { fontFamily: 'var(--serif)', fontSize: 25, textAlign: 'center', padding: '22px 0', margin: '22px 0', background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, flexWrap: 'wrap' },
  fserif: { fontStyle: 'italic', fontWeight: 500 },
  fit: { fontStyle: 'italic', color: 'var(--ink-soft)' },
  feq: { margin: '0 12px', color: 'var(--ink-faint)' },
  fsum: { fontSize: 30, position: 'relative', margin: '0 4px', display: 'inline-flex', flexDirection: 'column', alignItems: 'center' },
  fsub: { fontSize: 12, fontStyle: 'italic', marginTop: -6 },
  fsubt: { fontSize: 13, fontStyle: 'italic' },
  fdot: { margin: '0 5px' },
  ffrac: { display: 'inline-flex', flexDirection: 'column', alignItems: 'center', verticalAlign: 'middle', margin: '0 6px' },
  fnum: { fontSize: 18, padding: '0 8px 4px', borderBottom: '1.5px solid var(--ink)' },
  fden: { fontSize: 18, padding: '4px 8px 0', fontStyle: 'italic' },

  callout: { borderLeft: '3px solid', borderRadius: '0 var(--rad) var(--rad) 0', padding: '15px 18px', margin: '26px 0' },
  calloutTitle: { fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', marginBottom: 5 },
  calloutBody: { fontFamily: 'var(--serif)', fontSize: 16, lineHeight: 1.55, color: 'var(--ink)' },

  code: { margin: '22px 0', borderRadius: 'var(--rad)', border: '1px solid var(--line)', overflow: 'hidden', background: '#fcfcfa' },
  codeBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 14px', borderBottom: '1px solid var(--line-soft)', background: 'var(--paper)' },
  codeLang: { fontFamily: 'var(--mono)', fontSize: 11.5, color: 'var(--ink-faint)', letterSpacing: '.03em' },
  copyBtn: { fontFamily: 'var(--sans)', fontSize: 11.5, fontWeight: 600, color: 'var(--ink-soft)', background: 'transparent', border: '1px solid var(--line)', borderRadius: 5, padding: '3px 10px', cursor: 'pointer' },
  pre: { margin: 0, padding: '16px 18px', overflowX: 'auto', fontFamily: 'var(--mono)', fontSize: 13, lineHeight: 1.65, color: 'var(--ink)' },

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
