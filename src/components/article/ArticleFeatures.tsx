/* ============================================================
   Article / concept page — "Classic features & matching".
   Working DepthToggle (Intuition / Mechanics / Deep dive) with a
   depth-dependent TOC, glossary hover-links, styled formulas and
   the MatchAndRansac centerpiece. React island.
   Structured after ArticleSampling.tsx.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import MatchAndRansac from '../interactive/MatchAndRansac';

type Depth = 'intuition' | 'mechanics' | 'deep';

/* local glossary for this chapter's terms */
const TERMS: Record<string, string> = {
  keypoint: 'A distinctive, re-findable location in an image (typically corner- or blob-like), with a position, scale and orientation.',
  descriptor: 'A vector summarizing the appearance around a keypoint, built to stay similar under viewpoint and lighting changes.',
  sift: 'Scale-Invariant Feature Transform: blob keypoints from a difference-of-Gaussians pyramid + a 128-D gradient-histogram descriptor.',
  'ratio test': 'Trust a match only if its best candidate is much closer than its second-best — ambiguity is a reliable sign of error.',
  ransac: 'RANdom SAmple Consensus: repeatedly fit a model to minimal random subsets and keep the one most points agree with.',
  inlier: 'A data point consistent with the fitted model; RANSAC\'s vote of confidence.',
  homography: 'The 3×3 projective transform relating two views of a plane (or any two views from a rotating camera).',
  'bag of visual words': 'Quantize descriptors into a vocabulary and describe an image by word counts — text retrieval machinery, applied to pixels.',
  'gabor filter': 'An oriented sinusoid under a Gaussian window — a band-pass filter selective for frequency and orientation, much like V1 simple cells.',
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

/* expected RANSAC iteration count, styled (no KaTeX dep) */
function RansacFormula() {
  return (
    <div style={art.formula}>
      <span style={art.fserif}>k</span>
      <span style={art.feq}>=</span>
      <span style={art.fserif}>log(1−p)</span>
      <span style={{ margin: '0 10px', color: 'var(--ink-faint)' }}>/</span>
      <span style={art.fserif}>log(1−w</span>
      <sup style={{ fontSize: 15, fontStyle: 'italic' }}>n</sup>
      <span style={art.fserif}>)</span>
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

export default function ArticleFeatures() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['Landmarks, not pixels', 'Describing a neighborhood', 'Most matches are wrong', 'Consensus finds the truth']
      : depth === 'mechanics'
      ? ['SIFT in four steps', 'Binary descriptors', 'The ratio test', 'RANSAC, quantified']
      : ['Bag of visual words', 'Texture & filter banks', 'The learned successors', 'References'];

  return (
    <article style={art.root} className="rise">
      {/* breadcrumb */}
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/foundations">Foundations</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Classic features &amp; matching</span>
      </nav>

      <div style={art.layout}>
        {/* main column */}
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: '#4f46e5' }}>Pillar A · Foundations</div>
            <h1 style={art.h1}>Classic features &amp; matching</h1>
            <p style={art.dek}>
              Panoramas, 3D reconstruction, and a decade of recognition research all
              rested on one workflow: find re-findable points, describe their
              neighborhoods, match the descriptions — and then, because many matches
              will be wrong, let geometry vote out the liars.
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
                To stitch two photos into a panorama, you need to know which point in
                one photo is which point in the other. Comparing every pixel is
                hopeless — lighting changed, the camera rotated, the scale shifted.
                The classic insight: don't match pixels, match{' '}
                <GTerm term="keypoint">landmarks</GTerm> — a few hundred distinctive
                spots, chosen precisely because they're recognizable from elsewhere.
              </p>
              <h2 style={art.h2}>Describing a neighborhood</h2>
              <p>
                Around each landmark, build a compact summary — a{' '}
                <GTerm>descriptor</GTerm> — designed to survive the transformations
                photos actually undergo. <GTerm term="sift">SIFT</GTerm>, the canonical
                example, measures everything relative to the keypoint's own scale and
                dominant orientation: rotate the photo and the description rotates with
                it, so it reads the same. It then records <em>gradient patterns</em>{' '}
                rather than raw brightness, shrugging off lighting changes too.
              </p>
              <h2 style={art.h2}>Most matches are wrong</h2>
              <p>
                Match descriptors by nearest neighbor and you'll always get an answer —
                including for keypoints whose true partner isn't even in the other
                photo. Repetitive structure (windows, leaves, bricks) makes things
                worse. In real pipelines a third or more of raw matches are simply
                wrong, and averaging over them would wreck any panorama.
              </p>
              <Callout kind="live" title="Try it yourself">
                The demo below is honest about this: about a third of its matches are
                planted lies. Toggle the <b>ratio test</b>, then hit <b>Run RANSAC</b>{' '}
                and watch the green consensus emerge from the noise.
              </Callout>

              <div style={{ margin: '28px 0 10px' }}>
                <MatchAndRansac />
              </div>

              <h2 style={art.h2}>Consensus finds the truth</h2>
              <p>
                <GTerm term="ransac">RANSAC</GTerm>'s logic is almost social: correct
                matches all agree on one story (the true camera motion), while wrong
                matches each tell their own. So: pick a tiny random sample, fit the
                story it implies, and count how many other matches corroborate it.
                Repeat. The story with the most votes wins, and everyone who disagrees
                is discarded as an outlier. It works even when wrong matches outnumber
                right ones — liars can't coordinate.
              </p>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                <GTerm term="sift">SIFT</GTerm> in four steps: <b>(1) detect</b> blobs
                as extrema of a difference-of-Gaussians pyramid across space <em>and</em>{' '}
                scale (this is where the image-pyramid chapter pays off); <b>(2)
                localize</b> each to sub-pixel accuracy and prune edge responses with
                the structure tensor; <b>(3) orient</b> by the dominant gradient
                direction in a local histogram; <b>(4) describe</b> with a 4×4 grid of
                8-bin gradient-orientation histograms — 128 numbers, normalized to
                tame lighting.
              </p>
              <h2 style={art.h2}>Binary descriptors</h2>
              <p>
                When SIFT was too slow for real-time SLAM, BRIEF replaced histograms
                with ~256 pairwise intensity comparisons — each yielding one{' '}
                <em>bit</em> — and matching became Hamming distance (a few XOR/popcount
                instructions). ORB added orientation compensation and a learned,
                decorrelated bit layout. The accuracy/speed trade-off is real but
                modest; ORB still powers most open-source SLAM.
              </p>
              <h2 style={art.h2}>The ratio test</h2>
              <p>
                Lowe's <GTerm>ratio test</GTerm> compares each query descriptor's
                nearest neighbor distance <span style={art.inl}>d₁</span> against the
                second nearest <span style={art.inl}>d₂</span>: accept only if{' '}
                <span style={art.inl}>d₁/d₂ &lt; 0.7–0.8</span>. The rationale: a
                correct match is usually <em>much</em> closer than the runner-up,
                while a spurious match has many near-ties. It's a confidence filter
                that needs no geometry at all — which is exactly why it can't catch
                everything, and geometry must finish the job.
              </p>
              <h2 style={art.h2}>RANSAC, quantified</h2>
              <p>
                To be <span style={art.inl}>p</span> = 99% sure of sampling at least
                one all-inlier minimal set, with inlier fraction{' '}
                <span style={art.inl}>w</span> and sample size{' '}
                <span style={art.inl}>n</span>, you need
              </p>
              <RansacFormula />
              <p>
                iterations — e.g. <span style={art.inl}>w = 0.5</span>,{' '}
                <span style={art.inl}>n = 4</span> (a <GTerm>homography</GTerm>) →
                72 rounds; pennies on modern hardware. Small{' '}
                <span style={art.inl}>n</span> matters enormously: the similarity
                transform in the demo needs only 2 correspondences, a homography 4, a
                fundamental matrix 7–8. After the vote, refit on all{' '}
                <GTerm term="inlier">inliers</GTerm> by least squares for precision.
              </p>

              <div style={{ margin: '28px 0 10px' }}>
                <MatchAndRansac />
              </div>

              <Callout title="The pipeline that built panoramas">
                detect → describe → match → ratio test → RANSAC → refit. Every
                panorama stitcher, most AR trackers, and the front end of every
                classical structure-from-motion system is this exact sequence with
                different models plugged into the RANSAC slot.
              </Callout>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                Before deep learning, local features also carried <em>recognition</em>:
                if descriptors characterize patches, then statistics over descriptors
                can characterize whole images.
              </p>
              <h2 style={art.h2}>Bag of visual words</h2>
              <p>
                Cluster a few million SIFT descriptors (k-means, k ≈ 10⁴–10⁶) into a
                visual vocabulary; describe each image by its histogram of{' '}
                <GTerm term="bag of visual words">word</GTerm> occurrences, weighted by
                TF-IDF, indexed with an inverted file — Google-for-images, literally
                borrowed from text retrieval (Sivic &amp; Zisserman's Video Google).
                With spatial verification (RANSAC on the matched words) this ran
                city-scale landmark search; VLAD and Fisher vectors refined the pooling.
                The pipeline's DNA survives: modern retrieval swaps SIFT for CNN/ViT
                embeddings but keeps the quantize-index-verify skeleton.
              </p>
              <h2 style={art.h2}>Texture &amp; filter banks</h2>
              <p>
                A parallel thread described <em>stuff</em> rather than <em>things</em>:
                texture as the statistics of filter-bank responses.{' '}
                <GTerm term="gabor filter">Gabor filters</GTerm> — oriented sinusoids
                under Gaussian windows, tuned like V1 simple cells — and textons
                (clustered filter responses) classified materials; LBP encoded each
                pixel's neighborhood ordering into a binary code cheap enough for
                embedded face detection. Squint and a filter bank is a fixed,
                hand-designed first convolutional layer — which is precisely what the
                first layer of a trained CNN learns to resemble.
              </p>
              <h2 style={art.h2}>The learned successors</h2>
              <p>
                Each stage has been replaced by a network: SuperPoint (self-supervised
                detection + description), SuperGlue and LightGlue (matching as graph
                attention over both keypoint sets), MAGSAC++ (threshold-free robust
                estimation), and LoFTR (detector-free dense matching). The structure of
                the classic pipeline survives intact underneath — which is why
                understanding this chapter makes those papers readable.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Lowe', 'Distinctive image features from scale-invariant keypoints', '2004'],
                  ['Fischler & Bolles', 'Random sample consensus', '1981'],
                  ['Sivic & Zisserman', 'Video Google: a text retrieval approach to object matching', '2003'],
                  ['Rublee et al.', 'ORB: an efficient alternative to SIFT or SURF', '2011'],
                  ['Sarlin et al.', 'SuperGlue: learning feature matching with graph neural networks', '2020'],
                ] as [string, string, string][]).map(([a, t, y]) => (
                  <a key={t} style={art.ref}>
                    <span style={art.refYear}>{y}</span>
                    <span><b>{a}.</b> {t}</span>
                    <span style={art.refArrow}>↗</span>
                  </a>
                ))}
              </div>

              <div style={{ margin: '28px 0 10px' }}>
                <MatchAndRansac />
              </div>
            </div>
          )}

          {/* prev / next */}
          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/foundations/edges-lines-corners">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Edges, lines &amp; corners</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/foundations/math-toolkit">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Math toolkit</span>
            </a>
          </div>
        </div>

        {/* right rail */}
        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Match &amp; RANSAC</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Harris corners', 'Image pyramids', 'Camera geometry', 'Vision transformers'].map((t) => (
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
