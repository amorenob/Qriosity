/* ============================================================
   Article / concept page — "Point operations & histograms".
   Working DepthToggle (Intuition / Mechanics / Deep dive) with a
   depth-dependent TOC, glossary hover-links, styled formulas and
   the HistogramLab centerpiece. React island.
   Structured after ArticleSampling.tsx.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import HistogramLab from '../interactive/HistogramLab';

type Depth = 'intuition' | 'mechanics' | 'deep';

/* local glossary for this chapter's terms */
const TERMS: Record<string, string> = {
  'point operation': 'A transform applied to each pixel independently — output depends only on that pixel\'s value, never its neighbors.',
  histogram: 'The count of pixels at each intensity level: the image\'s value distribution, with all spatial layout thrown away.',
  cdf: 'Cumulative distribution function — the running total of the histogram; what fraction of pixels are at or below each level.',
  equalization: 'Remapping intensities through the image\'s own CDF so the output histogram is roughly flat — contrast goes where the pixels are.',
  clahe: 'Contrast-Limited Adaptive Histogram Equalization: equalize per-tile with a clipped histogram, then blend, to boost local contrast without exploding noise.',
  'tone curve': 'The single 1D curve mapping input intensity to output intensity; brightness, contrast and gamma are all just curve shapes.',
  'alpha blending': 'Mixing two images per-pixel with a weight α: out = α·A + (1−α)·B. The basis of compositing.',
  'poisson blending': 'Compositing that pastes a patch\'s gradients instead of its pixels, then solves for the image that matches them — seams vanish.',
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

/* the histogram-equalization mapping, styled (no KaTeX dep) */
function EqFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>v′</span>
      <span style={art.feq}>=</span>
      <span style={art.fnumlit}>255</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>CDF</span>
      <span style={{ fontSize: 20 }}>(</span>
      <span style={art.fserif}>v</span>
      <span style={{ fontSize: 20 }}>)</span>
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

export default function ArticlePointOps() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['One pixel at a time', 'The image\'s fingerprint', 'Spreading the crowd', 'Mixing two images']
      : depth === 'mechanics'
      ? ['LUTs: curves as tables', 'Equalization, derived', 'Thresholding', 'Blending & compositing']
      : ['CLAHE', 'Poisson blending', 'References'];

  return (
    <article style={art.root} className="rise">
      {/* breadcrumb */}
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/foundations">Foundations</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Point operations &amp; histograms</span>
      </nav>

      <div style={art.layout}>
        {/* main column */}
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: '#4f46e5' }}>Pillar A · Foundations</div>
            <h1 style={art.h1}>Point operations &amp; histograms</h1>
            <p style={art.dek}>
              The simplest image transforms never look at a pixel's neighbors — just a
              curve applied to every value independently. Pair them with the histogram,
              the image's value fingerprint, and you can rescue detail a flat photo is
              hiding in plain sight.
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>June 11, 2026</b></span>
              <span style={art.metaDot}>·</span>
              <span>10 min read</span>
              <span style={art.metaDot}>·</span>
              <span style={art.verified}>✓ verified</span>
            </div>
          </header>

          <DepthToggle depth={depth} setDepth={setDepth} />

          {/* ——— body, varies by depth ——— */}
          {depth === 'intuition' && (
            <div style={art.prose} key="i">
              <p style={art.lead}>
                A <GTerm>point operation</GTerm> treats an image like a column of numbers
                in a spreadsheet: pick a rule — "add 30", "stretch around the middle",
                "raise to a power" — and apply it to every pixel, one at a time, no
                neighbors consulted. Brightness, contrast and gamma sliders in every
                photo app are exactly this, and nothing more.
              </p>
              <h2 style={art.h2}>The image's fingerprint</h2>
              <p>
                To see what such a rule should <em>do</em>, forget where pixels are and
                only count what values they have: that's the <GTerm>histogram</GTerm>. A
                foggy photo has a tell-tale fingerprint — all its pixels crowd into a
                narrow band of middle grays, while the available blacks and whites sit
                empty. The detail isn't gone; it's just compressed into differences too
                small to see.
              </p>
              <Callout kind="live" title="Try it yourself">
                The landscape below is exactly that kind of flat. Drag the contrast
                slider and watch the histogram bars spread apart — then press{' '}
                <b>Equalize</b> and let the image compute its own best stretch.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <HistogramLab />
              </div>

              <h2 style={art.h2}>Spreading the crowd</h2>
              <p>
                <GTerm>Equalization</GTerm> is the clever bit: instead of one fixed
                stretch, it gives each intensity level elbow room proportional to how
                many pixels use it. Crowded grays get pulled far apart; empty shadows get
                squeezed. The result uses the full black-to-white range wherever the
                image actually lives.
              </p>
              <h2 style={art.h2}>Mixing two images</h2>
              <p>
                Point operations extend naturally to <em>pairs</em> of images:{' '}
                <GTerm>alpha blending</GTerm> cross-fades them with a per-pixel weight —
                every screen transition, every semi-transparent overlay, every green-screen
                composite. Its famous failure is the visible seam when the pasted patch's
                lighting doesn't match; fixing that needs gradients, not pixels (see the
                Deep dive).
              </p>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                Since output depends only on input value, any point operation over 8-bit
                images is fully described by a 256-entry <GTerm term="tone curve">lookup
                table</GTerm>: <span style={art.inl}>out[i] = LUT[in[i]]</span>. Brightness
                is <span style={art.inl}>v + b</span>, contrast{' '}
                <span style={art.inl}>(v − 128)·c + 128</span>, gamma{' '}
                <span style={art.inl}>255·(v/255)^γ</span> — all just curve shapes,
                applied in O(1) per pixel. (The demo below literally builds this LUT.)
              </p>
              <h2 style={art.h2}>Equalization, derived</h2>
              <p>
                We want a monotone mapping that flattens the histogram. The{' '}
                <GTerm>CDF</GTerm> itself is that mapping: if a fraction{' '}
                <span style={art.inl}>CDF(v)</span> of pixels lie at or below{' '}
                <span style={art.inl}>v</span>, sending <span style={art.inl}>v</span> to
                that fraction of the output range spaces levels by their popularity:
              </p>
              <EqFormula />
              <p>
                Steep CDF regions (crowded values) get stretched; flat regions (unused
                values) collapse. The output CDF becomes a straight diagonal — watch the
                green curve in the demo do exactly this when you hit <b>Equalize</b>.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <HistogramLab />
              </div>

              <h2 style={art.h2}>Thresholding</h2>
              <p>
                The bluntest LUT is a step: <span style={art.inl}>v &lt; t ? 0 : 255</span>,
                turning grayscale into a binary mask — the doorway to the morphology
                chapter. Choosing <span style={art.inl}>t</span> from the histogram is a
                classic: Otsu's method picks the threshold that minimizes intra-class
                variance, i.e. the valley between the histogram's two humps.
              </p>

              <h2 style={art.h2}>Blending &amp; compositing</h2>
              <p>
                Two-image point ops: <span style={art.inl}>out = α·A + (1−α)·B</span>{' '}
                (cross-fade, anti-aliased edges via fractional α), multiply (shadows),
                screen (glows), difference (change detection). With α as a per-pixel{' '}
                <em>matte</em> this is the compositing algebra of Porter &amp; Duff —
                premultiplied alpha exists because interpolating unmultiplied RGBA bleeds
                background color into edges.
              </p>
              <Callout title="Histograms lie about space">
                Two images with identical histograms can look completely different — the
                histogram throws away <em>all</em> spatial arrangement. That's its power
                (cheap, global, orderless) and its limit: it can't tell an edge from
                noise. Neighborhood operations pick up from here.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                Global equalization has a failure mode: one bright sky can eat the whole
                output range, and amplifying contrast also amplifies noise in flat
                regions. The fixes — local adaptation and gradient-domain editing — both
                preview ideas that recur throughout vision.
              </p>
              <h2 style={art.h2}>CLAHE</h2>
              <p>
                <GTerm term="clahe">CLAHE</GTerm> tiles the image (8×8 is typical),
                computes a histogram per tile, and <em>clips</em> each histogram at a
                limit before building the CDF — redistributing the clipped mass so no
                intensity can claim a too-steep slope. Each pixel is then mapped by
                bilinear interpolation between its four neighboring tiles' LUTs, hiding
                tile seams. The clip limit is the knob: 0 ≈ identity, large ≈ full local
                equalization with crawling noise. It remains a standard preprocessing
                step for medical imaging and a common data-augmentation op.
              </p>
              <h2 style={art.h2}>Poisson blending</h2>
              <p>
                Seamless cloning (Pérez et al.) reframes compositing: paste the{' '}
                <em>gradient field</em> of the source patch, then solve for the pixels.
                Formally, minimize <span style={art.inl}>∬ |∇f − ∇g|²</span> over the
                patch with <span style={art.inl}>f = background</span> on the boundary —
                whose Euler–Lagrange equation is the Poisson equation{' '}
                <span style={art.inl}>Δf = Δg</span> with Dirichlet boundary conditions, a
                sparse linear system. The pasted content keeps its <em>texture</em>{' '}
                (gradients) while inheriting the background's absolute colors at the
                seam, which diffuse inward. The lesson generalizes far beyond
                compositing: <GTerm term="poisson blending">edit gradients, solve for
                pixels</GTerm> powers HDR tone mapping and gradient-domain stitching.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Otsu', 'A threshold selection method from gray-level histograms', '1979'],
                  ['Porter & Duff', 'Compositing digital images', '1984'],
                  ['Zuiderveld', 'Contrast limited adaptive histogram equalization', '1994'],
                  ['Pérez, Gangnet & Blake', 'Poisson image editing', '2003'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <HistogramLab />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/foundations/sampling-and-resampling">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Sampling, quantization &amp; resampling</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/foundations/convolution-and-correlation">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Convolution &amp; correlation</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Histogram lab</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Bit depth & dynamic range', 'Thresholding & morphology', 'Convolution & correlation', 'Data augmentation'].map((t) => (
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
