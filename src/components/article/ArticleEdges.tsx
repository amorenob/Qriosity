/* ============================================================
   Article / concept page — "Edges, lines & corners".
   Working DepthToggle (Intuition / Mechanics / Deep dive) with a
   depth-dependent TOC, glossary hover-links, styled formulas and
   the CannyPipeline centerpiece. React island.
   Structured after ArticleSampling.tsx.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import CannyPipeline from '../interactive/CannyPipeline';

type Depth = 'intuition' | 'mechanics' | 'deep';

/* local glossary for this chapter's terms */
const TERMS: Record<string, string> = {
  edge: 'A place where image intensity changes rapidly — usually the projection of an object boundary, crease, or shadow.',
  gradient: 'The vector (∂I/∂x, ∂I/∂y): the direction of steepest brightening, with magnitude = how fast.',
  'non-maximum suppression': 'Keep a pixel only if it beats its neighbors along the gradient direction — thins thick edge responses to 1-pixel curves.',
  hysteresis: 'Double thresholding with memory: weak edge pixels survive only if connected to a strong one.',
  'hough transform': 'A voting scheme: every edge pixel votes for all lines that could pass through it; real lines collect many votes.',
  'structure tensor': 'The 2×2 matrix of summed gradient outer products in a window — its eigenvalues say flat / edge / corner.',
  corner: 'A point where intensity changes in two independent directions — localizable in both axes, unlike an edge.',
  'aperture problem': 'Seen through a small window, motion along an edge is invisible — only corners pin down position (and motion) fully.',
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

/* the Harris corner response, styled (no KaTeX dep) */
function HarrisFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>R</span>
      <span style={art.feq}>=</span>
      <span style={art.fserif}>λ₁λ₂</span>
      <span style={{ margin: '0 8px', color: 'var(--ink-faint)' }}>−</span>
      <span style={art.fserif}>k</span>
      <span style={art.fdot}>·</span>
      <span style={{ fontSize: 20 }}>(</span>
      <span style={art.fserif}>λ₁+λ₂</span>
      <span style={{ fontSize: 20 }}>)</span>
      <sup style={{ fontSize: 15 }}>2</sup>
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

export default function ArticleEdges() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['Where the information lives', 'A pipeline of fixes', 'From edges to lines', 'Why corners matter more']
      : depth === 'mechanics'
      ? ['Gradients & Sobel', 'NMS & hysteresis', 'Hough voting', 'The structure tensor']
      : ['Canny\'s optimality', 'Hough generalizations', 'From Harris to learned detectors', 'References'];

  return (
    <article style={art.root} className="rise">
      {/* breadcrumb */}
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/foundations">Foundations</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Edges, lines &amp; corners</span>
      </nav>

      <div style={art.layout}>
        {/* main column */}
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: '#4f46e5' }}>Pillar A · Foundations</div>
            <h1 style={art.h1}>Edges, lines &amp; corners</h1>
            <p style={art.dek}>
              Most pixels in an image are redundant — a sketch artist needs only the
              contours. This chapter is classical vision's answer to "which pixels
              matter": find where intensity changes (edges), organize the changes into
              geometry (lines), and mark the spots you could find again (corners).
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
                A line drawing of a face is a few hundred strokes, yet you recognize the
                person instantly. Almost everything vision needs survives in the{' '}
                <GTerm term="edge">edges</GTerm> — the places where brightness changes
                abruptly, because that's where one surface ends and another begins. The
                catch: noise <em>also</em> changes brightness abruptly, everywhere, all
                the time. Edge detection is the art of telling the two apart.
              </p>
              <h2 style={art.h2}>A pipeline of fixes</h2>
              <p>
                The classic solution, Canny's detector, is best understood as four moves,
                each repairing the damage of the one before: blur away the noise; measure
                the remaining change; thin the smeared responses down to crisp curves;
                and finally keep faint segments <em>only</em> when they're attached to
                confident ones — so a contour that fades in the shadows still comes out
                whole.
              </p>
              <Callout kind="live" title="Try it yourself">
                Click through the stages below, then play with the two thresholds.
                Notice how the <GTerm>hysteresis</GTerm> stage rescues the mountain's
                faint ridge line while still rejecting the noise speckle.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <CannyPipeline />
              </div>

              <h2 style={art.h2}>From edges to lines</h2>
              <p>
                An edge map is still just pixels. To get <em>geometry</em> — "there is a
                wall edge here, a horizon there" — the <GTerm>hough transform</GTerm>{' '}
                holds an election: every edge pixel votes for every line that could pass
                through it, and real lines win because all their pixels agree. It's
                wonderfully stubborn: even with half the edge missing, the votes still
                pile up. The same trick finds circles, and it's why document scanners can
                un-rotate your crooked photo of a receipt.
              </p>
              <h2 style={art.h2}>Why corners matter more</h2>
              <p>
                Here's a puzzle: stare at a long straight edge through a keyhole, and you
                can't tell <em>where along the edge</em> you're looking — every spot
                looks identical. That's the <GTerm>aperture problem</GTerm>, and it makes
                edges bad landmarks. A <GTerm>corner</GTerm> — where brightness changes
                in two directions at once — looks like itself and nothing else, so you
                can find it again from another photo, another frame, another viewpoint.
                That's why corners, not edges, became the anchors of tracking, stitching
                and 3D reconstruction — and the bridge to the next chapter.
              </p>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                Everything starts from the <GTerm>gradient</GTerm>{' '}
                <span style={art.inl}>∇I = (∂I/∂x, ∂I/∂y)</span>, estimated by small
                derivative kernels. Sobel's 3×3 pair is a derivative in one axis times a
                smoothing in the other — differentiation amplifies noise, so every
                practical derivative filter smooths sideways while it differentiates.
                Magnitude <span style={art.inl}>‖∇I‖</span> says how edgy; angle{' '}
                <span style={art.inl}>atan2(Iy, Ix)</span> says which way.
              </p>
              <h2 style={art.h2}>NMS &amp; hysteresis</h2>
              <p>
                Thresholding <span style={art.inl}>‖∇I‖</span> alone gives thick ribbons
                — a smooth edge has large gradient for several pixels on each side.{' '}
                <GTerm>Non-maximum suppression</GTerm> keeps a pixel only if it beats its
                two neighbors <em>along the gradient direction</em> (quantized to 45°),
                collapsing ribbons to single-pixel ridges. Then a single threshold faces
                an impossible trade-off — miss faint edges or admit noise — which Canny
                broke with two: strong pixels (≥ t_high) seed the result, weak ones
                (≥ t_low) join only if 8-connected to a kept pixel. Watch the
                "rescued by linking" counter in the demo as you drag t_low.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <CannyPipeline />
              </div>

              <h2 style={art.h2}>Hough voting</h2>
              <p>
                Parameterize a line as{' '}
                <span style={art.inl}>ρ = x·cosθ + y·sinθ</span> (the (ρ,θ) form avoids
                infinite slopes). Each edge pixel (x,y) traces a sinusoid through (ρ,θ)
                space — the set of all lines through it — and increments an accumulator
                along that curve. Lines present in the image appear as bright peaks where
                many sinusoids intersect; extract maxima, and you have geometry from
                pixels. Circles vote in (cx,cy,r) space; gradient direction can prune the
                votes to keep it tractable.
              </p>
              <h2 style={art.h2}>The structure tensor</h2>
              <p>
                Harris asked: how does the patch around a pixel change if we shift the
                window? The answer is governed by the <GTerm>structure tensor</GTerm>{' '}
                <span style={art.inl}>M = Σ w·[Ix², IxIy; IxIy, Iy²]</span>, whose
                eigenvalues λ₁, λ₂ measure intensity variation along its two principal
                directions: both small → flat; one large → edge; both large → corner.
                Harris scores this without eigendecomposition:
              </p>
              <HarrisFormula />
              <p>
                using <span style={art.inl}>det M = λ₁λ₂</span> and{' '}
                <span style={art.inl}>trace M = λ₁+λ₂</span> (k ≈ 0.04–0.06). Shi–Tomasi
                simply uses <span style={art.inl}>min(λ₁, λ₂)</span> — "good features to
                track". Non-max suppression over R gives the corner list.
              </p>
              <Callout title="One matrix, many chapters">
                The structure tensor returns throughout vision: it's the normal matrix
                of Lucas–Kanade optical flow, and the aperture problem is literally M
                being rank-deficient along an edge. Learn it once here, reuse it
                everywhere.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                Canny (1986) didn't propose a heuristic — he <em>derived</em> the
                detector. Formalizing good detection (SNR), good localization, and a
                single response per edge as a variational problem, he showed the optimal
                1D step-edge operator is closely approximated by the derivative of a
                Gaussian — which legitimizes the smooth-then-differentiate pipeline and
                exposes σ as a true scale parameter: each σ detects edges of a
                characteristic blur, foreshadowing scale-space theory.
              </p>
              <h2 style={art.h2}>Hough generalizations</h2>
              <p>
                The accumulator idea extends past analytic shapes: the Generalized Hough
                Transform (Ballard) stores, for each gradient orientation, the offsets to
                a reference point of an arbitrary template — detection becomes voting for
                the template's centroid. Decades later the same mechanism reappears as
                implicit shape models and even in "voting" heads of modern detectors.
                Randomized and probabilistic variants subsample edge pixels to tame the
                accumulator's memory; line-segment detectors like LSD trade global voting
                for region-growing with false-positive control.
              </p>
              <h2 style={art.h2}>From Harris to learned detectors</h2>
              <p>
                Harris corners are rotation-invariant but not scale-invariant: zoom in and
                a corner becomes an edge. Mikolajczyk &amp; Schmid's Harris–Laplace picks
                each corner's characteristic scale by maximizing the Laplacian over a
                pyramid — the conceptual handshake with SIFT (next chapter). FAST made
                corner detection a decision tree over a 16-pixel ring (fast enough for
                real-time SLAM); learned detectors (SuperPoint) now train the whole
                detect-and-describe pipeline with self-supervision, but are still
                evaluated on Harris's criterion: repeatability under viewpoint change.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Canny', 'A computational approach to edge detection', '1986'],
                  ['Duda & Hart', 'Use of the Hough transformation to detect lines and curves in pictures', '1972'],
                  ['Harris & Stephens', 'A combined corner and edge detector', '1988'],
                  ['Shi & Tomasi', 'Good features to track', '1994'],
                  ['Rosten & Drummond', 'Machine learning for high-speed corner detection (FAST)', '2006'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <CannyPipeline />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/foundations/frequency-domain">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>The frequency domain</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/foundations/classic-features-matching">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Classic features &amp; matching</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Canny pipeline</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Derivative filters & Sobel', 'Classic features & matching', 'Gaussian smoothing', 'Optical flow'].map((t) => (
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
