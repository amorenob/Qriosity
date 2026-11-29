/* ============================================================
   Article / concept page — "Image formation & sensing".
   Working DepthToggle (Intuition / Mechanics / Deep dive) with a
   depth-dependent TOC, glossary hover-links, styled formulas and
   the PinholeProjector + BayerDemosaic centerpieces. React island.
   Structured after ArticleSampling.tsx.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import PinholeProjector from '../interactive/PinholeProjector';
import BayerDemosaic from '../interactive/BayerDemosaic';

type Depth = 'intuition' | 'mechanics' | 'deep';

/* local glossary for this chapter's terms */
const TERMS: Record<string, string> = {
  'pinhole camera': 'The simplest camera: a box with a tiny hole. Each scene point sends exactly one ray through the hole onto the image plane.',
  'focal length': 'The distance from the pinhole (or lens center) to the image plane. Bigger f = larger, narrower image: zoom.',
  'perspective projection': 'The mapping (X,Y,Z) → (f·X/Z, f·Y/Z). Dividing by depth is what makes far things small.',
  aperture: 'The opening that admits light, measured as the f-number f/D. Wider aperture = more light but shallower depth of field.',
  'depth of field': 'The range of distances that appear acceptably sharp. Shrinks as the aperture opens.',
  'bayer mosaic': 'The checkerboard of red, green and blue filters over a sensor — each photosite measures only one color.',
  demosaicing: 'Interpolating the two missing color channels at every photosite to recover a full RGB image.',
  'shot noise': 'Randomness in how many photons arrive during the exposure — Poisson-distributed, unavoidable physics.',
  'read noise': 'Electronic noise added when the sensor reads out each photosite, independent of the light level.',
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

/* the perspective projection equation, styled (no KaTeX dep) */
function ProjectionFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>u</span>
      <span style={art.feq}>=</span>
      <span style={art.fserif}>f</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>X</span>
      <span style={art.fdot}>/</span>
      <span style={art.fserif}>Z</span>
      <span style={{ margin: '0 18px', color: 'var(--ink-faint)' }}>,</span>
      <span style={art.fserif}>v</span>
      <span style={art.feq}>=</span>
      <span style={art.fserif}>f</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>Y</span>
      <span style={art.fdot}>/</span>
      <span style={art.fserif}>Z</span>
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

export default function ArticleImageFormation() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['Light through a hole', 'Why lenses, then', 'A sensor is colorblind', 'Where the grain comes from']
      : depth === 'mechanics'
      ? ['Perspective projection', 'Aperture, exposure & DoF', 'Bayer sampling & demosaicing', 'Noise models']
      : ['The thin-lens equation', 'The full noise pipeline', 'ISP vs RAW', 'References'];

  return (
    <article style={art.root} className="rise">
      {/* breadcrumb */}
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/foundations">Foundations</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Image formation &amp; sensing</span>
      </nav>

      <div style={art.layout}>
        {/* main column */}
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: '#4f46e5' }}>Pillar A · Foundations</div>
            <h1 style={art.h1}>Image formation &amp; sensing</h1>
            <p style={art.dek}>
              Before an image is numbers it is light: rays leaving a 3D scene, squeezed
              through an opening, focused by glass, and counted — one color per
              photosite — by a grid of tiny wells. Every quirk of that journey leaves
              fingerprints in the pixels.
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>June 11, 2026</b></span>
              <span style={art.metaDot}>·</span>
              <span>12 min read</span>
              <span style={art.metaDot}>·</span>
              <span style={art.verified}>✓ verified</span>
            </div>
          </header>

          <DepthToggle depth={depth} setDepth={setDepth} />

          {/* ——— body, varies by depth ——— */}
          {depth === 'intuition' && (
            <div style={art.prose} key="i">
              <p style={art.lead}>
                Poke a tiny hole in one wall of a dark box and the outside world paints
                itself, upside-down, on the opposite wall. That's the{' '}
                <GTerm>pinhole camera</GTerm>, and it already explains the single most
                important fact in computer vision: <em>the world is 3D, the image is 2D,
                and the missing dimension is depth</em>. Far things draw small; near
                things draw big; parallel rails meet at the horizon.
              </p>
              <Callout kind="live" title="Try it yourself">
                Drag the distance slider below, then turn on <b>Dolly zoom</b> — the
                house stays the same size while the world deforms behind it. Zoom and
                perspective are two different things, and this is where you feel it.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <PinholeProjector />
              </div>

              <h2 style={art.h2}>Why lenses, then</h2>
              <p>
                A pinhole image is sharp but starved — almost no light gets through. Make
                the hole bigger and you get brightness but blur, because each scene point
                now smears across the wall. A lens solves both at once: a wide opening
                whose glass bends every ray from one scene point back to one image point.
                The price is that this only works perfectly at one distance — everything
                else falls into gradually deepening blur. Photographers buy and sell that
                blur as <GTerm>depth of field</GTerm>: a wide <GTerm>aperture</GTerm>{' '}
                melts backgrounds, a narrow one keeps the whole street sharp.
              </p>

              <h2 style={art.h2}>A sensor is colorblind</h2>
              <p>
                Here is the industry's best-kept open secret: your camera's sensor cannot
                see color. Each photosite just counts photons. To get color, a{' '}
                <GTerm term="bayer mosaic">checkerboard of tiny colored filters</GTerm>{' '}
                sits on top, so each pixel measures only red, <em>or</em> green,{' '}
                <em>or</em> blue — and software invents the other two by looking at the
                neighbors. Two thirds of every photo's color values are educated guesses.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <BayerDemosaic />
              </div>

              <h2 style={art.h2}>Where the grain comes from</h2>
              <p>
                Photos taken in the dark look gritty because light itself is grainy:
                photons arrive at random, like raindrops on a tin roof, and a short
                exposure simply doesn't collect enough of them to average out the
                randomness. That's <GTerm>shot noise</GTerm>, and no sensor can engineer
                it away — the only cures are more light, more time, or smarter denoising
                (a recurring guest later in this pillar, and a star of the deep-learning
                ones).
              </p>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                Put the pinhole at the origin, the Z axis pointing into the scene, and the
                image plane at distance <span style={art.inl}>f</span> — the{' '}
                <GTerm>focal length</GTerm>. Similar triangles give{' '}
                <GTerm>perspective projection</GTerm>:
              </p>
              <ProjectionFormula />
              <p>
                Everything photographic hides in that division by{' '}
                <span style={art.inl}>Z</span>. Image size depends only on the ratio{' '}
                <span style={art.inl}>f/Z</span> — which is why "zoom in" and "walk
                closer" look similar but not identical. Walking changes each object's{' '}
                <span style={art.inl}>Z</span> by the same <em>amount</em> but a different{' '}
                <em>fraction</em>, so foreground and background rescale differently:
                that's perspective distortion, and the dolly-zoom toggle in the demo
                isolates it.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <PinholeProjector />
              </div>

              <h2 style={art.h2}>Aperture, exposure &amp; depth of field</h2>
              <p>
                A lens of diameter <span style={art.inl}>D</span> has f-number{' '}
                <span style={art.inl}>N = f/D</span>. Light gathered scales with area, so
                each f-stop (×√2 in N) halves the light; exposure trades it against
                shutter time and sensor gain (ISO). Geometrically, a point off the focus
                distance images to a <em>circle of confusion</em> whose diameter grows
                with <span style={art.inl}>D</span> — hence wide apertures (small N) give
                shallow <GTerm>depth of field</GTerm> and f/16 keeps the landscape sharp.
              </p>

              <h2 style={art.h2}>Bayer sampling &amp; demosaicing</h2>
              <p>
                The RGGB <GTerm>bayer mosaic</GTerm> is literally sub-sampling per channel
                — green at half the sites, red and blue at a quarter. So{' '}
                <GTerm>demosaicing</GTerm> is an interpolation problem, and everything
                from the sampling chapter applies: bilinear interpolation across an edge
                blends values that shouldn't blend, producing zipper patterns and false
                color exactly where gradients are steep. Production ISPs use
                edge-directed interpolation (interpolate <em>along</em> the edge, not
                across it); learned demosaicing is now common.
              </p>
              <Callout title="It's aliasing again">
                Fine repeating texture beyond the mosaic's per-channel Nyquist limit
                aliases <em>differently in each channel</em> — that's why moiré on fabric
                shimmers in rainbow colors. Many cameras add an optical low-pass filter
                (a deliberate blur!) in front of the sensor to pre-filter it away.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <BayerDemosaic />
              </div>

              <h2 style={art.h2}>Noise models</h2>
              <p>
                A photosite collecting an expected <span style={art.inl}>λ</span> photons
                actually receives a Poisson-distributed count: variance{' '}
                <span style={art.inl}>= λ</span>, so signal-to-noise grows as{' '}
                <span style={art.inl}>√λ</span> — quadruple the light to double the
                quality. On top of that, readout electronics add roughly Gaussian{' '}
                <GTerm>read noise</GTerm> of constant variance. The standard model is{' '}
                <span style={art.inl}>var(I) = a·I + b</span>: signal-dependent shot
                noise plus a constant floor. Dead pixels and transmission glitches add
                the salt-and-pepper impulses that the median filter (chapter 6) eats for
                breakfast.
              </p>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                The pinhole is the <span style={art.inl}>D → 0</span> limit of the
                thin-lens model. A thin lens of focal length{' '}
                <span style={art.inl}>f</span> focuses an object at distance{' '}
                <span style={art.inl}>z₀</span> onto a plane at{' '}
                <span style={art.inl}>zᵢ</span> with{' '}
                <span style={art.inl}>1/z₀ + 1/zᵢ = 1/f</span>.
              </p>
              <h2 style={art.h2}>The thin-lens equation &amp; the circle of confusion</h2>
              <p>
                A point at the wrong depth focuses in front of or behind the sensor and
                spreads into a disc of diameter{' '}
                <span style={art.inl}>c = D·|zᵢ − z_s|/zᵢ</span> on a sensor at{' '}
                <span style={art.inl}>z_s</span> — the defocus point-spread function.
                Solving <span style={art.inl}>c ≤ c_max</span> for object distance yields
                the near/far depth-of-field limits and the hyperfocal distance{' '}
                <span style={art.inl}>H ≈ f²/(N·c_max)</span>. Defocus is thus a depth
                cue: depth-from-defocus inverts this geometry, and coded apertures shape
                the PSF to make the inversion well-posed.
              </p>
              <h2 style={art.h2}>The full noise pipeline</h2>
              <p>
                Radiometrically, a RAW value is{' '}
                <span style={art.inl}>I = g·(Poisson(λ) + N(0, σ_r²)) + offset</span>,
                quantized to 10–14 bits. The Poisson–Gaussian model is the basis of
                practical denoisers: a variance-stabilizing transform (Anscombe,{' '}
                <span style={art.inl}>2√(x+3/8)</span>) makes the noise approximately
                unit-Gaussian so Gaussian denoisers apply; unprocessing networks
                (Brooks et al.) synthesize realistic RAW noise to train on. Crucially,
                noise is Poisson in <em>linear</em> RAW — after gamma and tone mapping
                its statistics warp, which is why serious denoising and HDR fusion work
                in RAW space.
              </p>
              <h2 style={art.h2}>ISP vs RAW</h2>
              <p>
                Between sensor and JPEG sits the image signal processor: black-level
                subtraction, lens-shading correction, white balance,{' '}
                <GTerm>demosaicing</GTerm>, denoising, color-space transform, tone curve,
                sharpening, compression. Each stage destroys information a vision model
                might have used; that's why RAW-domain perception is a live research
                thread, and why models trained on JPEGs inherit every ISP's hidden
                choices as dataset bias.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Szeliski', 'Computer Vision: Algorithms and Applications — ch. 2, Image formation', '2022'],
                  ['Bayer', 'Color imaging array (US Patent 3,971,065)', '1976'],
                  ['Foi et al.', 'Practical Poissonian-Gaussian noise modeling for single-image raw data', '2008'],
                  ['Brooks et al.', 'Unprocessing images for learned raw denoising', '2019'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <BayerDemosaic />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/foundations/digital-images">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>What is a digital image</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/foundations/sampling-and-resampling">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Sampling, quantization &amp; resampling</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Pinhole projector</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Bayer demosaic</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Sampling & aliasing', 'Camera models & calibration', 'Median & bilateral filtering', 'What is a digital image'].map((t) => (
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
