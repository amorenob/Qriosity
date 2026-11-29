/* ============================================================
   Article / concept page — "Nonlinear & morphological filtering".
   Working DepthToggle (Intuition / Mechanics / Deep dive) with a
   depth-dependent TOC, glossary hover-links, styled formulas and
   the BilateralVsGaussian + MorphologyLab centerpieces.
   React island. Structured after ArticleSampling.tsx.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import BilateralVsGaussian from '../interactive/BilateralVsGaussian';
import MorphologyLab from '../interactive/MorphologyLab';

type Depth = 'intuition' | 'mechanics' | 'deep';

/* local glossary for this chapter's terms */
const TERMS: Record<string, string> = {
  'median filter': 'Replace each pixel with the median of its neighborhood — a rank vote that outliers cannot sway.',
  'bilateral filter': 'A blur whose weights depend on distance AND intensity similarity, so it smooths within regions but not across edges.',
  'structuring element': 'The shaped window (square, cross, disc…) that a morphological operator slides over the image — its size and shape define "small" and "thin".',
  erosion: 'Keep a foreground pixel only if the whole structuring element fits inside the foreground: shapes shrink.',
  dilation: 'Mark every pixel the structuring element can touch from the foreground: shapes grow.',
  opening: 'Erosion then dilation — removes specks and protrusions smaller than the structuring element, preserving overall size.',
  closing: 'Dilation then erosion — fills holes and gaps thinner than the structuring element, preserving overall size.',
  'distance transform': 'For each foreground pixel, its distance to the nearest background pixel — turns a binary mask into a terrain.',
  watershed: 'Segmentation by flooding a terrain from its minima; ridge lines where floods meet become region boundaries.',
  'connected components': 'Maximal groups of foreground pixels linked by adjacency — "how many blobs, and which pixel belongs to which".',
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

/* the bilateral filter weight, styled (no KaTeX dep) */
function BilateralFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>w</span>
      <span style={art.feq}>=</span>
      <span style={art.fserif}>G</span><sub style={art.fsubt}>σs</sub>
      <span style={{ fontSize: 20 }}>(</span><span style={art.fserif}>‖p−q‖</span><span style={{ fontSize: 20 }}>)</span>
      <span style={art.fdot}>·</span>
      <span style={art.fserif}>G</span><sub style={art.fsubt}>σr</sub>
      <span style={{ fontSize: 20 }}>(</span><span style={art.fserif}>|I(p)−I(q)|</span><span style={{ fontSize: 20 }}>)</span>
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

export default function ArticleMorphology() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['When averaging fails', 'Votes instead of averages', 'Sculpting binary shapes', 'Specks and holes']
      : depth === 'mechanics'
      ? ['The median as rank filter', 'The bilateral, weighted', 'Erosion & dilation, defined', 'Opening, closing, gradients']
      : ['Beyond bilateral', 'Distance transforms & watershed', 'References'];

  return (
    <article style={art.root} className="rise">
      {/* breadcrumb */}
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/foundations">Foundations</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Nonlinear &amp; morphological filtering</span>
      </nav>

      <div style={art.layout}>
        {/* main column */}
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: '#4f46e5' }}>Pillar A · Foundations</div>
            <h1 style={art.h1}>Nonlinear &amp; morphological filtering</h1>
            <p style={art.dek}>
              Convolution can only average, and averaging smears edges. This chapter's
              filters break the linearity rule — taking votes, checking similarity,
              fitting shapes — and in exchange they can denoise without blurring and
              sculpt binary masks like clay.
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>June 11, 2026</b></span>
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
                A Gaussian blur removes noise the way a steamroller removes potholes:
                effectively, but the road isn't the same afterward. The trouble is
                built into averaging itself — an edge is, by definition, a place where
                neighbors <em>disagree</em>, and averaging disagreeing neighbors
                manufactures a value that belongs to neither side.
              </p>
              <h2 style={art.h2}>Votes instead of averages</h2>
              <p>
                The <GTerm>median filter</GTerm> swaps the average for an election:
                each pixel becomes whatever value the <em>majority</em> of its
                neighborhood supports. A lone dead pixel — however extreme — is simply
                outvoted, and an edge survives because both of its sides keep winning
                their own elections. The <GTerm>bilateral filter</GTerm> is subtler
                still: it averages, but only among neighbors that <em>look similar</em>
                to the center pixel. Smooth regions get smoothed; edges, where
                neighbors look different, are left alone.
              </p>
              <Callout kind="live" title="Try it yourself">
                Switch the noise to <b>salt &amp; pepper</b> below and watch the
                Gaussian smear every white speck into a gray smudge while the median
                erases them outright. Then look at the disc's rim in the bilateral
                panel: smoothed inside, crisp at the boundary.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <BilateralVsGaussian />
              </div>

              <h2 style={art.h2}>Sculpting binary shapes</h2>
              <p>
                After thresholding, an image becomes pure shape — and a different
                toolkit takes over. Mathematical morphology probes a mask with a small
                template (the <GTerm>structuring element</GTerm>): <GTerm>erosion</GTerm>{' '}
                shaves a layer off every boundary, <GTerm>dilation</GTerm> adds one.
                Alone they distort sizes; composed, they become precision tools.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <MorphologyLab />
              </div>

              <h2 style={art.h2}>Specks and holes</h2>
              <p>
                <GTerm>Opening</GTerm> (shrink, then regrow) deletes anything too small
                to survive the shrink — noise specks, thin tendrils — while everything
                bigger returns to size. <GTerm>Closing</GTerm> (grow, then re-shrink)
                does the mirror image: holes and cracks that the growth swallowed stay
                swallowed. Together they're the standard cleanup crew for any
                thresholded mask, from document scans to cell microscopy.
              </p>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                Linear filters compute <span style={art.inl}>Σ w·I</span> with fixed
                weights — and provably cannot keep edges while removing noise. The
                escape hatch: let the operation depend on the <em>values</em>, not just
                positions.
              </p>
              <h2 style={art.h2}>The median as rank filter</h2>
              <p>
                Sort the neighborhood, take the middle: 50% of pixels would have to be
                corrupted before the answer moves — versus a single pixel for the mean.
                That's why it annihilates impulse (salt-and-pepper) noise. The cost:
                medians round corners, erase thin lines (anything occupying &lt;half the
                window loses the vote), and at large radii produce a paint-like flattening.
              </p>
              <h2 style={art.h2}>The bilateral, weighted</h2>
              <p>
                The bilateral filter keeps the weighted average but makes each neighbor{' '}
                <span style={art.inl}>q</span> earn its weight twice — once for spatial
                proximity, once for tonal similarity to the center{' '}
                <span style={art.inl}>p</span>:
              </p>
              <BilateralFormula />
              <p>
                <span style={art.inl}>σs</span> sets the smoothing radius;{' '}
                <span style={art.inl}>σr</span> sets how big an intensity jump counts as
                "an edge". Pixels across an edge differ by ≫ <span style={art.inl}>σr</span>,
                get ~zero weight, and don't contaminate the average. As{' '}
                <span style={art.inl}>σr → ∞</span> it degrades to a plain Gaussian; too
                small and it stops denoising. It's the engine of "smart blur",
                HDR tone-mapping base layers, and portrait skin smoothing.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <BilateralVsGaussian />
              </div>

              <h2 style={art.h2}>Erosion &amp; dilation, defined</h2>
              <p>
                For binary images with structuring element <span style={art.inl}>B</span>:
                erosion <span style={art.inl}>A ⊖ B</span> keeps pixel{' '}
                <span style={art.inl}>x</span> iff <span style={art.inl}>B</span> centered
                at <span style={art.inl}>x</span> fits entirely inside{' '}
                <span style={art.inl}>A</span>; dilation{' '}
                <span style={art.inl}>A ⊕ B</span> marks every{' '}
                <span style={art.inl}>x</span> where <span style={art.inl}>B</span>{' '}
                overlaps <span style={art.inl}>A</span> at all. On grayscale images they
                generalize to min- and max-filters — which makes the median, min, and max
                a family of rank filters.
              </p>
              <h2 style={art.h2}>Opening, closing, gradients</h2>
              <p>
                Opening <span style={art.inl}>A ∘ B = (A ⊖ B) ⊕ B</span> and closing{' '}
                <span style={art.inl}>A • B = (A ⊕ B) ⊖ B</span> are <em>idempotent</em>:
                applying them twice changes nothing more — they're projections onto
                "shapes with no detail smaller than B". Differences build detectors:
                dilation − erosion is the morphological gradient (a boundary extractor);
                image − opening is the top-hat (small bright features); closing − image
                the black-hat (small dark features).
              </p>
              <Callout title="Pick the structuring element like a kernel">
                The structuring element is morphology's hyperparameter: a disc treats
                all directions equally, a horizontal bar preserves only horizontal
                strokes (useful for text lines), and its <em>size</em> is a hard
                threshold on what survives. In the lab above, switch 3×3 → 5×5 and watch
                the thin bar's fate flip.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <MorphologyLab />
              </div>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                Two threads lead onward from this chapter: better edge-aware smoothing,
                and richer structures computed <em>from</em> binary masks.
              </p>
              <h2 style={art.h2}>Beyond the bilateral</h2>
              <p>
                The bilateral filter is a single step of a diffusion process;
                Perona–Malik anisotropic diffusion runs that process continuously,
                shrinking conductivity where gradients are large. Non-local means
                generalizes "similar neighbors" to "similar <em>patches</em> anywhere in
                the image", exploiting self-similarity — the conceptual ancestor of
                BM3D and, arguably, of attention in vision transformers: a weighted
                average over all positions, with data-dependent weights. The guided
                filter (He et al.) achieves bilateral-like behavior in O(1) per pixel
                via local linear models, which is why it ships in phones.
              </p>
              <h2 style={art.h2}>Distance transforms &amp; watershed</h2>
              <p>
                The <GTerm>distance transform</GTerm> converts a mask into terrain:
                each foreground pixel's height is its distance to the background
                (computable exactly in two passes, Felzenszwalb &amp; Huttenlocher).
                Peaks are blob centers; the ridge lines between basins are natural
                split boundaries. <GTerm>Watershed</GTerm> segmentation floods this
                terrain from chosen markers and cuts where floods collide — the classic
                recipe for separating touching cells: threshold → distance transform →
                peaks as markers → watershed. <GTerm>Connected components</GTerm>{' '}
                labeling (union-find or two-pass) then turns regions into countable
                objects. Skeletonization — iterated thinning that preserves topology —
                reduces shapes to their medial axis, the basis of stroke analysis in
                OCR.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Serra', 'Image analysis and mathematical morphology', '1982'],
                  ['Perona & Malik', 'Scale-space and edge detection using anisotropic diffusion', '1990'],
                  ['Tomasi & Manduchi', 'Bilateral filtering for gray and color images', '1998'],
                  ['Buades, Coll & Morel', 'A non-local algorithm for image denoising', '2005'],
                  ['He, Sun & Tang', 'Guided image filtering', '2010'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <MorphologyLab />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/foundations/convolution-and-correlation">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Convolution &amp; correlation</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/foundations/frequency-domain">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>The frequency domain</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Denoise comparison</li>
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Morphology lab</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Convolution & correlation', 'Noise models', 'Thresholding & Otsu', 'Segmentation tasks'].map((t) => (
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
