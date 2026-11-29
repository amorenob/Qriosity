/* ============================================================
   Article / concept page — "What is a digital image".
   DepthToggle (Intuition / Mechanics / Deep dive) with a depth-
   dependent TOC, glossary hover-links, styled formulas, and the
   PixelInspector + ChannelSplitter centerpieces. React island.
   Structured after ArticleConvolution.tsx.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import { GLOSSARY } from '../../data/glossary';
import PixelInspector from '../interactive/PixelInspector';
import ChannelSplitter from '../interactive/ChannelSplitter';

type Depth = 'intuition' | 'mechanics' | 'deep';

/* local glossary for terms specific to this chapter; falls back to shared GLOSSARY */
const LOCAL: Record<string, string> = {
  pixel: 'A picture element — one sampled cell of the image grid, storing an intensity (grayscale) or a triple of channel values (color).',
  channel: 'One plane of an image holding a single component, e.g. the red, green or blue intensity at every pixel.',
  'bit depth': 'The number of bits used per channel per pixel. 8-bit gives 256 levels (0–255); 16-bit gives 65,536.',
  'dynamic range': 'The ratio between the brightest and darkest representable values — how much tonal latitude the format holds.',
  grayscale: 'A single-channel image of luminance only, with no color information.',
  luminance: 'Perceived brightness — a weighted sum of R, G, B that matches the eye’s sensitivity (greener weights heaviest).',
  gamma: 'A nonlinear transfer curve, value^(1/γ), used to encode/decode intensity so bits track perceived brightness.',
  srgb: 'The standard color space of the web and most displays: a defined RGB primaries set plus a ~2.2 gamma transfer curve.',
  quantization: 'Rounding a continuous signal to a finite set of levels — the lossy step that turns light into integers.',
};

function GTerm({ children, term }: { children: ReactNode; term?: string }) {
  const k = (term || (typeof children === 'string' ? children : '')).toLowerCase();
  const def = LOCAL[k] || GLOSSARY[k];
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

export default function ArticleDigitalImages() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['The grid of numbers', 'Color = three grids', 'Brightness has limits', 'A color is a coordinate']
      : depth === 'mechanics'
      ? ['Image as a function', 'Channels & grayscale', 'Bit depth & range', 'Color spaces']
      : ['Gamma & sRGB', 'Perceptual spaces (Lab)', 'Why linear light matters', 'References'];

  return (
    <article style={art.root} className="rise">
      {/* breadcrumb */}
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/foundations">Foundations</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>What is a digital image</span>
      </nav>

      <div style={art.layout}>
        {/* main column */}
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: '#4f46e5' }}>Pillar A · Foundations</div>
            <h1 style={art.h1}>What is a digital image</h1>
            <p style={art.dek}>
              Strip away the picture and you find a grid of numbers. Understanding how light becomes
              those numbers — pixels, channels, bit depth and color spaces — is the bedrock every
              other vision idea is built on.
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>May 29, 2026</b></span>
              <span style={art.metaDot}>·</span>
              <span>9 min read</span>
              <span style={art.metaDot}>·</span>
              <span style={art.verified}>✓ verified</span>
            </div>
          </header>

          <DepthToggle depth={depth} setDepth={setDepth} />

          {/* ——— Intuition ——— */}
          {depth === 'intuition' && (
            <div style={art.prose} key="i">
              <p style={art.lead}>
                Zoom far enough into any photo and the scene dissolves into tiny squares of flat
                color. Each square is a <GTerm>pixel</GTerm>, and behind every pixel is just a number
                — how bright that spot is. A digital image is nothing more than a grid of those
                numbers, laid out in rows and columns.
              </p>
              <p>
                Hover the scene below and a magnifying loupe reveals the raw grid: under your cursor,
                a handful of cells, each labeled with its value. Flip it to grayscale and every pixel
                collapses to a single number from 0 (black) to 255 (white).
              </p>

              <div style={art.embed}><PixelInspector /></div>

              <h2 style={art.h2}>Color is just three grids stacked</h2>
              <p>
                A color pixel isn't one number but three: how much <em>red</em>, <em>green</em> and{' '}
                <em>blue</em> light it emits. Stack a red grid, a green grid and a blue grid on top of
                each other and your eye blends them into full color. Split them apart and surprises
                appear — the sun is bright in red and green but dark in blue, and green hills almost
                vanish from the red grid.
              </p>

              <div style={art.embed}><ChannelSplitter /></div>

              <h2 style={art.h2}>Brightness has limits</h2>
              <p>
                Those numbers can't go on forever. Most images give each color 256 steps — that's{' '}
                <GTerm term="bit depth">8 bits</GTerm>. Cram a smooth sunset into too few steps and
                you see <em>banding</em>: ugly stripes where a gradient should be smooth. More bits
                buy a wider <GTerm term="dynamic range">dynamic range</GTerm>, the gap between the
                deepest shadow and the brightest highlight.
              </p>

              <h2 style={art.h2}>A color is a coordinate</h2>
              <p>
                Red-green-blue is one way to name a color, but not the only one. The same orange can
                be a point in the RGB cube, an angle-and-saturation in the HSV cylinder, or a spot in
                a perceptual Lab solid. Each coordinate system exists because it makes some task —
                picking, compressing, or comparing colors — easier.
              </p>

              <Callout kind="live" title="Try it yourself">
                In the inspector, switch to grayscale and watch the formula: gray is a{' '}
                <em>weighted</em> mix of R, G, B — green counts most because your eyes are most
                sensitive to it. In the splitter, toggle planes off and predict what disappears.
              </Callout>
            </div>
          )}

          {/* ——— Mechanics ——— */}
          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                Formally, an image is a sampled 2-D function. The continuous scene{' '}
                <span style={art.inl}>I(x, y)</span> is measured on a discrete grid of{' '}
                <span style={art.inl}>H × W</span> pixels, and each sample is{' '}
                <GTerm>quantization</GTerm>-rounded to an integer.
              </p>
              <div style={art.formula}>
                <span style={art.fserif}>I</span>:{' '}
                <span style={art.fit}>[0,H)</span> × <span style={art.fit}>[0,W)</span>
                <span style={art.feq}>→</span>
                <span>{'{'}0, 1, …, 2<sup style={art.fsubt}>b</sup>−1{'}'}</span>
                <span style={art.fdot}> </span>
                <span style={art.fit}>per channel</span>
              </div>

              <h2 style={art.h2}>Channels & grayscale</h2>
              <p>
                A color image is a tensor of shape <span style={art.inl}>(H, W, 3)</span> — three{' '}
                <GTerm>channel</GTerm> planes, R, G, B. Collapse it to{' '}
                <GTerm>grayscale</GTerm> with the Rec. 601 <GTerm>luminance</GTerm> weights, which
                track the eye's spectral sensitivity:
              </p>
              <div style={art.formula}>
                <span style={art.fserif}>Y</span>
                <span style={art.feq}>=</span>
                <span style={art.fnumc}>0.299</span> <span style={art.fserif}>R</span>
                <span style={art.fdot}>+</span>
                <span style={art.fnumc}>0.587</span> <span style={art.fserif}>G</span>
                <span style={art.fdot}>+</span>
                <span style={art.fnumc}>0.114</span> <span style={art.fserif}>B</span>
              </div>

              <div style={art.embed}><PixelInspector /></div>

              <h2 style={art.h2}>Bit depth & dynamic range</h2>
              <p>
                <GTerm term="bit depth">Bit depth</GTerm> <span style={art.inl}>b</span> fixes the
                number of levels at <span style={art.inl}>2^b</span>: 8-bit → 256, 10-bit → 1024,
                16-bit → 65,536. Too few levels and smooth gradients show <em>banding</em>; the cure
                is more bits or dithering. HDR pipelines store <span style={art.inl}>float32</span>{' '}
                linear radiance and tone-map down only at display time.
              </p>

              <h2 style={art.h2}>Channels, split apart</h2>
              <p>
                Decomposing into planes makes color reasoning concrete. Yellow pixels are bright in
                both R and G; foliage is near-zero in R. This is exactly why a naive "redness"
                threshold segments skin or fruit but fails on leaves.
              </p>

              <div style={art.embed}><ChannelSplitter /></div>

              <h2 style={art.h2}>Color spaces</h2>
              <p>
                Beyond RGB, vision code constantly converts. <span style={art.inl}>HSV</span>{' '}
                separates hue from brightness — handy for color thresholding under changing light.{' '}
                <span style={art.inl}>YCbCr</span> splits luma from chroma so JPEG can subsample
                color. <span style={art.inl}>CIELab</span> is engineered so Euclidean distance ≈
                perceived color difference — the right metric for "are these two colors close?"
              </p>
              <Callout title="Practical gotcha">
                OpenCV loads images as <span style={art.inl}>BGR</span>, not RGB. A swapped-channel
                bug turns skies orange — always check your channel order before trusting a model's
                input.
              </Callout>
            </div>
          )}

          {/* ——— Deep dive ——— */}
          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                The pixel values you read are almost never linear in light. They are{' '}
                <GTerm>gamma</GTerm>-encoded, and ignoring that quietly corrupts blends, resizes and
                filtering.
              </p>
              <h2 style={art.h2}>Gamma & sRGB</h2>
              <p>
                <GTerm>sRGB</GTerm> encodes intensity with a curve close to{' '}
                <span style={art.inl}>V_enc = V_lin^(1/2.2)</span>. This is not a display quirk to
                "fix" — it's <em>perceptually efficient coding</em>: human brightness perception is
                roughly logarithmic, so spending equal code values on perceptual steps puts the
                limited 8 bits where the eye can see them, avoiding banding in shadows.
              </p>
              <div style={art.formula}>
                <span style={art.fserif}>V</span><sub style={art.fsubt}>lin</sub>
                <span style={art.feq}>=</span>
                <span style={art.ffrac}>
                  <span style={art.fnum}>V<sub style={art.fsubt}>enc</sub> + 0.055</span>
                  <span style={art.fden}>1.055</span>
                </span>
                <sup style={art.fsubt}>2.4</sup>
                <span style={art.fdot}> </span>
                <span style={art.fit}>(for V<sub style={art.fsubt}>enc</sub> &gt; 0.04045)</span>
              </div>

              <h2 style={art.h2}>Perceptual spaces (Lab)</h2>
              <p>
                CIELab is derived from the CIE XYZ tristimulus values through a cube-root nonlinearity
                that approximates the eye's response. Its axes — <span style={art.inl}>L*</span>{' '}
                (lightness), <span style={art.inl}>a*</span> (green↔red),{' '}
                <span style={art.inl}>b*</span> (blue↔yellow) — make{' '}
                <span style={art.inl}>ΔE = ‖Lab₁ − Lab₂‖</span> a near-uniform measure of perceived
                difference, the basis of color-accurate matching and delta-E QA.
              </p>

              <h2 style={art.h2}>Why linear light matters</h2>
              <p>
                Convolution, downsampling and alpha compositing are <em>linear</em> operations, so
                they must run on linear-light values. Averaging two sRGB-encoded pixels gives a result
                darker than the true physical average — the classic "gray gradient is too dark"
                artifact. Correct pipelines decode to linear, operate, then re-encode. Deep-learning
                inputs usually skip this (they normalize the encoded values), which is fine because the
                network learns around it — but it bites anyone doing physically-based blending.
              </p>

              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Gonzalez & Woods', 'Digital Image Processing (ch. 2: digital image fundamentals)', '2018'],
                  ['Szeliski', 'Computer Vision: Algorithms and Applications (ch. 2: image formation)', '2022'],
                  ['IEC 61966-2-1', 'sRGB default RGB colour space', '1999'],
                  ['CIE 15', 'Colorimetry — CIELAB & color difference', '2004'],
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

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/foundations">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Foundations overview</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/foundations/image-formation">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Image formation & sensing</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Pixel inspector</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Channel splitter</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Convolution & correlation', 'Sampling & aliasing', 'Histograms & equalization', 'Bayer demosaicing'].map((t) => (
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
  embed: { margin: '28px 0 6px' },

  gterm: { borderBottom: '1.5px dotted var(--accent)', color: 'var(--accent-ink)', cursor: 'help', position: 'relative', fontWeight: 500 },
  gpop: { position: 'absolute', left: '50%', bottom: '140%', transform: 'translateX(-50%)', width: 230, background: 'var(--ink)', color: '#f3f1ea', fontFamily: 'var(--sans)', fontSize: 12.5, lineHeight: 1.5, padding: '11px 13px', borderRadius: 8, boxShadow: 'var(--shadow-lg)', opacity: 0, visibility: 'hidden', transition: 'opacity .15s, transform .15s', zIndex: 50, fontWeight: 400 },
  gpopTerm: { display: 'block', fontWeight: 700, marginBottom: 4, color: '#a5b4fc', textTransform: 'capitalize' },

  formula: { fontFamily: 'var(--serif)', fontSize: 23, textAlign: 'center', padding: '22px 18px', margin: '22px 0', background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, flexWrap: 'wrap' },
  fserif: { fontStyle: 'italic', fontWeight: 500 },
  fit: { fontStyle: 'italic', color: 'var(--ink-soft)', fontSize: '.8em' },
  fnumc: { fontFamily: 'var(--mono)', fontSize: '.7em', color: 'var(--accent-ink)' },
  feq: { margin: '0 12px', color: 'var(--ink-faint)' },
  fsubt: { fontSize: 13, fontStyle: 'italic' },
  fdot: { margin: '0 6px', color: 'var(--ink-faint)' },
  ffrac: { display: 'inline-flex', flexDirection: 'column', alignItems: 'center', verticalAlign: 'middle', margin: '0 6px' },
  fnum: { fontSize: 17, padding: '0 8px 4px', borderBottom: '1.5px solid var(--ink)' },
  fden: { fontSize: 17, padding: '4px 8px 0' },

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
