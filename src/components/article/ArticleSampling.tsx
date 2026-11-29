/* ============================================================
   Article / concept page — "Sampling, quantization & resampling".
   Working DepthToggle (Intuition / Mechanics / Deep dive) with a
   depth-dependent TOC, glossary hover-links, styled formulas and
   the AliasingDemo + InterpolationCompare centerpieces. React island.
   Structured after ArticleConvolution.tsx.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import AliasingDemo from '../interactive/AliasingDemo';
import InterpolationCompare from '../interactive/InterpolationCompare';

type Depth = 'intuition' | 'mechanics' | 'deep';

/* local glossary for this chapter's terms (shared GLOSSARY is convolution-only) */
const TERMS: Record<string, string> = {
  sampling: 'Reading a continuous signal at a discrete grid of points to turn it into pixels.',
  nyquist: 'The Nyquist limit: to capture a signal exactly you must sample above twice its highest frequency.',
  aliasing: 'When under-sampling, high frequencies fold down and impersonate lower ones — false patterns appear.',
  moiré: 'The interference pattern produced when a fine repeating texture is sampled too coarsely.',
  quantization: 'Rounding each sample to one of a finite set of intensity levels; the second, amplitude-axis discretization.',
  dithering: 'Adding structured noise before quantizing so the eye averages it back into apparent extra levels.',
  interpolation: 'Estimating values between known samples — the core of resizing an image.',
  'image pyramid': 'A stack of progressively smaller, blurred copies of an image for multi-scale processing.',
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

/* the Nyquist sampling condition, styled (no KaTeX dep) */
function NyquistFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>f</span><sub style={art.fsubt}>s</sub>
      <span style={art.feq}>&gt;</span>
      <span style={art.fnumlit}>2</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>f</span><sub style={art.fsubt}>max</sub>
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

export default function ArticleSampling() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['Two grids, two axes', 'When sampling lies', 'Counting colors', 'Making it bigger']
      : depth === 'mechanics'
      ? ['The Nyquist condition', 'Pre-filter, then sample', 'Quantization & dithering', 'Interpolation kernels']
      : ['Reconstruction & sinc', 'Image pyramids', 'References'];

  return (
    <article style={art.root} className="rise">
      {/* breadcrumb */}
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/foundations">Foundations</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Sampling, quantization &amp; resampling</span>
      </nav>

      <div style={art.layout}>
        {/* main column */}
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: '#4f46e5' }}>Pillar A · Foundations</div>
            <h1 style={art.h1}>Sampling, quantization &amp; resampling</h1>
            <p style={art.dek}>
              An image is a continuous scene squeezed onto a finite grid of finite numbers.
              Both squeezes — where you measure, and how finely you record — can quietly
              invent detail that was never there, or destroy detail that was.
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>May 29, 2026</b></span>
              <span style={art.metaDot}>·</span>
              <span>11 min read</span>
              <span style={art.metaDot}>·</span>
              <span style={art.verified}>✓ verified</span>
            </div>
          </header>

          <DepthToggle depth={depth} setDepth={setDepth} />

          {/* ——— body, varies by depth ——— */}
          {depth === 'intuition' && (
            <div style={art.prose} key="i">
              <p style={art.lead}>
                Turning a real scene into a digital photo means two separate roundings.
                First, <GTerm>sampling</GTerm>: you only measure the light at a grid of
                points — the pixels. Second, <GTerm>quantization</GTerm>: at each point you
                round the brightness to one of a fixed set of levels. Get either too coarse
                and the picture starts telling lies.
              </p>
              <h2 style={art.h2}>When sampling lies</h2>
              <p>
                If the scene has detail finer than your pixel grid can keep up with,
                something strange happens: the fine pattern doesn't just blur — it folds
                back into a <em>completely different</em>, coarser pattern that isn't really
                there. That's <GTerm>aliasing</GTerm>, and the swirly rings it makes are{' '}
                <GTerm>moiré</GTerm>. It's the same reason wagon wheels spin backwards in old
                films, and why striped shirts shimmer on video.
              </p>
              <Callout kind="live" title="Try it yourself">
                Drag the sampling-rate slider below. Watch ghostly rings appear in the
                sampled copy when you sample too slowly — then flip on the pre-filter and
                see the lie disappear.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <AliasingDemo />
              </div>

              <h2 style={art.h2}>Counting colors</h2>
              <p>
                Quantization is the other axis. With only a handful of brightness levels,
                smooth gradients break into visible bands. A clever trick called{' '}
                <GTerm>dithering</GTerm> sprinkles a little noise before rounding, so your eye
                blends neighboring dots into shades that the limited palette can't actually
                store — how newspapers printed photographs with nothing but black ink.
              </p>

              <h2 style={art.h2}>Making it bigger</h2>
              <p>
                Resizing an image asks: what color belongs <em>between</em> the pixels we
                have? Copy the nearest one and you get blocky stair-steps; blend the
                neighbors and you get something smooth. The widget below upscales a tiny
                12×12 icon sixteen times so you can see each method's personality.
              </p>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                The <GTerm>nyquist</GTerm>–Shannon sampling theorem makes "too slow" precise.
                A signal whose highest frequency is <span style={art.inl}>f_max</span> is
                perfectly recoverable from its samples only if the sampling rate{' '}
                <span style={art.inl}>f_s</span> exceeds twice that:
              </p>
              <NyquistFormula />
              <p>
                Sample any slower and frequencies above <span style={art.inl}>f_s/2</span>{' '}
                (the <em>Nyquist frequency</em>) fold down by reflection and add themselves to
                lower frequencies — indistinguishable afterward. There is no un-aliasing in
                post: the information is gone.
              </p>
              <h2 style={art.h2}>Pre-filter, then sample</h2>
              <p>
                The fix is to remove the un-keepable detail <em>before</em> sampling with a
                low-pass (blur) filter — an anti-aliasing pre-filter. Camera optical low-pass
                filters and GPU mipmapping both do exactly this. In the demo above, the
                pre-filter toggle box-averages a neighborhood per sample; the moiré rings
                vanish because the high frequencies that produced them are gone.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <AliasingDemo />
              </div>

              <h2 style={art.h2}>Quantization &amp; dithering</h2>
              <p>
                Quantizing to <span style={art.inl}>L</span> levels maps intensity{' '}
                <span style={art.inl}>x ∈ [0,1]</span> to{' '}
                <span style={art.inl}>round(x·(L−1)) / (L−1)</span>. Halving the bit depth
                halves the number of levels and doubles the step, producing visible{' '}
                <em>banding</em>. <GTerm>Dithering</GTerm> (Floyd–Steinberg error diffusion,
                ordered/Bayer matrices) pushes each pixel's rounding error into its neighbors,
                trading deterministic bands for high-frequency noise the eye tolerates far
                better.
              </p>

              <h2 style={art.h2}>Interpolation kernels</h2>
              <p>
                Resampling re-evaluates the image at new coordinates by convolving the samples
                with a reconstruction kernel. <span style={art.inl}>Nearest</span> uses a box
                (1 tap); <span style={art.inl}>bilinear</span> a triangle (2×2 taps);{' '}
                <span style={art.inl}>bicubic</span> a cubic over 4×4 taps;{' '}
                <span style={art.inl}>Lanczos</span> a windowed sinc over a larger support.
                Wider, sinc-like kernels approach the ideal reconstructor at the cost of ringing
                near sharp edges.
              </p>
              <Callout title="Downscaling needs a pre-filter too">
                Shrinking is just sampling at a coarser rate — so the same Nyquist rule
                applies. Naïvely dropping pixels aliases; that's why good resamplers blur
                (area-average) <em>before</em> decimating.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <InterpolationCompare />
              </div>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                In the frequency domain, sampling at rate <span style={art.inl}>f_s</span>{' '}
                replicates the signal's spectrum at every multiple of{' '}
                <span style={art.inl}>f_s</span>. If the original spectrum is wider than{' '}
                <span style={art.inl}>f_s/2</span>, the replicas overlap — that overlap{' '}
                <em>is</em> aliasing.
              </p>
              <h2 style={art.h2}>Reconstruction &amp; the sinc</h2>
              <p>
                The ideal reconstruction filter is a brick-wall low-pass, whose spatial
                kernel is the <span style={art.inl}>sinc</span> function{' '}
                <span style={art.inl}>sin(πx)/(πx)</span>. It has infinite support and
                negative lobes, so practical resamplers approximate it: bicubic mimics its
                central lobe; Lanczos windows the true sinc to <span style={art.inl}>a</span>{' '}
                lobes (typically 2–3), the usual sweet spot between sharpness and ringing.
              </p>
              <h2 style={art.h2}>Image pyramids</h2>
              <p>
                Multi-scale vision wants the image at many resolutions at once. A{' '}
                <GTerm term="image pyramid">Gaussian pyramid</GTerm> repeatedly blurs (the
                anti-alias pre-filter) and halves the image; level <span style={art.inl}>ℓ</span>{' '}
                is <span style={art.inl}>G_ℓ = downsample(blur(G_(ℓ−1)))</span>. The{' '}
                <em>Laplacian pyramid</em> stores each level minus the upsampled next coarser
                level, <span style={art.inl}>L_ℓ = G_ℓ − up(G_(ℓ+1))</span> — a band-pass
                decomposition that reconstructs the original <em>exactly</em> by reversing the
                recurrence, the basis of Burt &amp; Adelson blending and SIFT's scale space.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Shannon', 'Communication in the presence of noise', '1949'],
                  ['Burt & Adelson', 'The Laplacian pyramid as a compact image code', '1983'],
                  ['Floyd & Steinberg', 'An adaptive algorithm for spatial greyscale', '1976'],
                  ['Duchon', 'Lanczos filtering in one and two dimensions', '1979'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <InterpolationCompare />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/foundations/image-formation">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Image formation &amp; sensing</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/foundations/point-operations">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Point operations &amp; histograms</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Aliasing demo</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Interpolation compare</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Convolution & correlation', 'Bit depth & dynamic range', 'Frequency domain basics', 'Gaussian smoothing'].map((t) => (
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
