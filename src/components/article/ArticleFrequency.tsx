/* ============================================================
   Article — "Frequency domain" (Foundations Ch. 7).
   DepthToggle (Intuition / Mechanics / Deep dive), glossary hover,
   styled formulas, and the FourierExplorer centerpiece.
   Structured like ArticleConvolution.tsx.
   ============================================================ */
import { useState, type ReactNode, type CSSProperties } from 'react';
import { GLOSSARY } from '../../data/glossary';
import FourierExplorer from '../interactive/FourierExplorer';

type Depth = 'intuition' | 'mechanics' | 'deep';

const GLOSS: Record<string, string> = {
  ...GLOSSARY,
  'fourier transform': 'A change of basis that re-expresses an image as a sum of sinusoidal waves of different frequencies, orientations and phases.',
  frequency: 'How fast intensity varies across space. Low frequency = broad gradients and shapes; high frequency = fine edges and texture.',
  spectrum: 'The grid of Fourier coefficients — one complex number per spatial frequency. Usually shown as log-magnitude with the zero frequency (DC) at the center.',
  magnitude: 'The strength of each frequency component, |F(u,v)|. It says how much of each wave is present, but not where.',
  phase: 'The shift of each sinusoid. Phase encodes where structure sits — swap two images’ phases and the content follows the phase.',
  dc: 'The zero-frequency coefficient: the average brightness of the whole image.',
};

function GTerm({ children, term }: { children: ReactNode; term?: string }) {
  const k = (term || (typeof children === 'string' ? children : '')).toLowerCase();
  const def = GLOSS[k];
  return (
    <span style={art.gterm} className="gterm" tabIndex={0}>
      {children}
      {def && <span style={art.gpop} className="gpop"><span style={art.gpopTerm}>{k}</span>{def}</span>}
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

export default function ArticleFrequency() {
  const [depth, setDepth] = useState<Depth>('intuition');

  const toc =
    depth === 'intuition'
      ? ['Images as waves', 'Low vs high frequency']
      : depth === 'mechanics'
      ? ['The 2D DFT', 'Magnitude & phase', 'Filtering in frequency']
      : ['FFT complexity', 'DCT & JPEG', 'References'];

  return (
    <article style={art.root} className="rise">
      <nav style={art.crumbs} className="sans">
        <a style={art.crumb} href="/">Home</a>
        <span style={art.crumbSep}>/</span>
        <a style={art.crumb} href="/foundations">Foundations</a>
        <span style={art.crumbSep}>/</span>
        <span style={art.crumbHere}>Frequency domain</span>
      </nav>

      <div style={art.layout}>
        <div style={art.main}>
          <header style={art.header}>
            <div className="eyebrow" style={{ color: '#4f46e5' }}>Pillar A · Foundations</div>
            <h1 style={art.h1}>Frequency domain</h1>
            <p style={art.dek}>
              Every image is a recipe of waves. Re-express it as a sum of sinusoids and a whole
              toolbox opens up — blurring, sharpening and compression all become the same move:
              keeping some frequencies and throwing the rest away.
            </p>
            <div style={art.meta} className="sans">
              <span>Updated <b>May 29, 2026</b></span>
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
                Pluck a guitar string and the note you hear is a blend of pure tones. The{' '}
                <GTerm term="fourier transform">Fourier transform</GTerm> does the same thing for an
                image: it decomposes the picture into pure 2-D <GTerm>frequency</GTerm> patterns —
                smooth ripples of light and dark at every orientation and scale.
              </p>
              <p>
                Add up enough of those ripples, each at the right strength, and you rebuild the image
                exactly. The remarkable part: most of the picture lives in just a <em>few</em> of
                them. In the demo below, keep only the strongest 8% of coefficients and the image is
                already recognizable — that is the same insight that makes JPEG work.
              </p>
              <h2 style={art.h2}>Low vs high frequency</h2>
              <p>
                <strong>Low frequencies</strong> are the broad shapes and gradients — the gist of the
                scene. <strong>High frequencies</strong> are the fine print: edges, texture, noise.
                Delete the highs and the image blurs; keep only the highs and you are left with the
                outlines. Try the <em>Filter</em> mode to feel the split.
              </p>
              <Callout kind="live" title="Try it yourself">
                Switch between <b>Reconstruct</b> (rebuild from the top coefficients) and{' '}
                <b>Filter</b> (low/high/band-pass). Watch the highlighted cells in the spectrum —
                they cluster near the center, where the low frequencies live.
              </Callout>
            </div>
          )}

          {depth === 'mechanics' && (
            <div style={art.prose} key="m">
              <p style={art.lead}>
                The 2-D <GTerm term="fourier transform">discrete Fourier transform</GTerm> (DFT) maps an
                <span style={art.inl}>N×N</span> image <span style={art.inl}>f(x,y)</span> to an{' '}
                <span style={art.inl}>N×N</span> grid of complex coefficients{' '}
                <span style={art.inl}>F(u,v)</span>:
              </p>
              <div style={art.formula}>
                <span style={art.fserif}>F</span>(<span style={art.fit}>u</span>,<span style={art.fit}>v</span>)
                <span style={art.feq}>=</span>
                <span style={art.fsum}>∑<span style={art.fsub}>x</span></span>
                <span style={art.fsum}>∑<span style={art.fsub}>y</span></span>
                <span style={art.fserif}>f</span>(<span style={art.fit}>x</span>,<span style={art.fit}>y</span>)
                <span style={art.fdot}>·</span>
                <span style={art.finl}>e<sup style={art.fsupt}>−2πi(ux+vy)/N</sup></span>
              </div>
              <p>
                Each coefficient is one wave. Its <GTerm>magnitude</GTerm> says how strong that wave
                is; its <GTerm>phase</GTerm> says where it sits. The <GTerm term="dc">DC</GTerm> term
                <span style={art.inl}>F(0,0)</span> is just the average brightness.
              </p>
              <h2 style={art.h2}>Magnitude & phase</h2>
              <p>
                The <GTerm>spectrum</GTerm> images you see plot log-magnitude with DC shifted to the
                center. But structure actually lives in the <em>phase</em>: swap the phase of one
                photo onto the magnitude of another and the content follows the phase, not the
                magnitude.
              </p>
              <h2 style={art.h2}>Filtering in frequency</h2>
              <p>
                The convolution theorem is the punchline: convolution in space equals multiplication
                in frequency. So a blur (a low-pass <GTerm>kernel</GTerm>) is just multiplying the
                spectrum by a mask that keeps the center and zeroes the rim — exactly the{' '}
                <em>Filter</em> mode below.
              </p>
              <div style={art.formula}>
                <span style={art.fserif}>f</span> <span style={art.fdot}>∗</span> <span style={art.fserif}>g</span>
                <span style={art.feq}>⇌</span>
                <span style={art.fserif}>F</span> <span style={art.fdot}>·</span> <span style={art.fserif}>G</span>
              </div>
            </div>
          )}

          {depth === 'deep' && (
            <div style={art.prose} key="d">
              <p style={art.lead}>
                A direct DFT costs <span style={art.inl}>O(N²)</span> per output, or{' '}
                <span style={art.inl}>O(N⁴)</span> for an <span style={art.inl}>N×N</span> image. The
                transform is <em>separable</em>, so doing rows then columns drops it to{' '}
                <span style={art.inl}>O(N³)</span> — which is exactly how the demo computes it.
              </p>
              <h2 style={art.h2}>FFT complexity</h2>
              <p>
                The Fast Fourier Transform exploits the symmetry of the twiddle factors to reach{' '}
                <span style={art.inl}>O(N log N)</span> per 1-D transform, so a full image is{' '}
                <span style={art.inl}>O(N² log N)</span>. This is why FFT-based convolution overtakes
                the direct spatial sum once kernels get large.
              </p>
              <h2 style={art.h2}>DCT & JPEG</h2>
              <p>
                JPEG uses the closely-related Discrete Cosine Transform on 8×8 blocks, then{' '}
                <em>quantizes</em> — coarsely rounding the high-frequency coefficients to zero. Crank
                the compression and you see the 8×8 blocking artifacts: the high frequencies, gone.
                Wavelets generalize this to a multi-resolution basis (JPEG-2000), localizing in both
                space and frequency at once.
              </p>
              <div style={art.refs}>
                <div style={art.refsHead} className="sans">References</div>
                {([
                  ['Cooley & Tukey', 'An algorithm for the machine calculation of complex Fourier series', '1965'],
                  ['Ahmed, Natarajan & Rao', 'Discrete cosine transform', '1974'],
                  ['Oppenheim & Schafer', 'Discrete-Time Signal Processing', '2009'],
                  ['Gonzalez & Woods', 'Digital Image Processing (ch. 4)', '2018'],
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

          {/* centerpiece — always shown */}
          <div style={{ margin: '34px 0 10px' }}>
            <FourierExplorer />
          </div>

          <div style={art.pn} className="sans">
            <a style={art.pnCard} href="/foundations/morphological-filtering">
              <span style={art.pnDir}>← Previous</span>
              <span style={art.pnTitle}>Nonlinear & morphological filtering</span>
            </a>
            <a style={{ ...art.pnCard, textAlign: 'right', alignItems: 'flex-end' }} href="/foundations/edges-lines-corners">
              <span style={art.pnDir}>Next →</span>
              <span style={art.pnTitle}>Edges, lines & corners</span>
            </a>
          </div>
        </div>

        <aside style={art.rail} className="sans">
          <div style={art.railSticky}>
            <div style={art.railHead}>On this page</div>
            <ul style={art.toc}>
              {toc.map((t) => <li key={t} style={art.tocItem}>{t}</li>)}
              <li style={{ ...art.tocItem, color: 'var(--live)', fontWeight: 600 }}>◆ Fourier explorer</li>
            </ul>

            <div style={{ ...art.railHead, marginTop: 26 }}>Related</div>
            <ul style={art.related}>
              {['Convolution & correlation', 'Sampling & aliasing', 'Wavelets & DCT', 'Image compression'].map((t) => (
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

  gterm: { borderBottom: '1.5px dotted var(--accent)', color: 'var(--accent-ink)', cursor: 'help', position: 'relative', fontWeight: 500 },
  gpop: { position: 'absolute', left: '50%', bottom: '140%', transform: 'translateX(-50%)', width: 230, background: 'var(--ink)', color: '#f3f1ea', fontFamily: 'var(--sans)', fontSize: 12.5, lineHeight: 1.5, padding: '11px 13px', borderRadius: 8, boxShadow: 'var(--shadow-lg)', opacity: 0, visibility: 'hidden', transition: 'opacity .15s, transform .15s', zIndex: 50, fontWeight: 400 },
  gpopTerm: { display: 'block', fontWeight: 700, marginBottom: 4, color: '#a5b4fc', textTransform: 'capitalize' },

  formula: { fontFamily: 'var(--serif)', fontSize: 25, textAlign: 'center', padding: '22px 0', margin: '22px 0', background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, flexWrap: 'wrap' },
  fserif: { fontStyle: 'italic', fontWeight: 500 },
  fit: { fontStyle: 'italic', color: 'var(--ink-soft)' },
  feq: { margin: '0 12px', color: 'var(--ink-faint)' },
  fsum: { fontSize: 30, position: 'relative', margin: '0 4px', display: 'inline-flex', flexDirection: 'column', alignItems: 'center' },
  fsub: { fontSize: 12, fontStyle: 'italic', marginTop: -6 },
  finl: { fontFamily: 'var(--serif)', fontStyle: 'italic' },
  fsupt: { fontSize: 12 },
  fdot: { margin: '0 6px' },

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
