/* ============================================================
   SvdImage — low-rank image approximation via a real SVD.
   A 56×56 synthetic image is decomposed (Jacobi eigensolver on
   AᵀA, computed in-browser) and rebuilt from its top-k singular
   triplets; a scree chart shows where the energy lives. Canvas +
   SVG, no external assets. React island.
   ============================================================ */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

const N = 56;        // image is N×N
const VIEW = 240;    // on-screen px per panel

/* test image: strong low-rank structure (bands, gradient) + genuine
   high-rank detail (disc, diagonal) so the scree chart has a story */
function baseImage(): Float64Array {
  const img = new Float64Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let v = 0.35 + 0.3 * (x / N);                                  // horizontal ramp (rank 1)
      v += 0.18 * Math.sin(y * 0.45);                                 // horizontal bands (rank 1)
      if (x > 8 && x < 22 && y > 6 && y < 50) v += 0.22;              // vertical bar (rank 1)
      if (Math.hypot(x - 38, y - 20) < 9) v = 0.92;                   // disc (high rank)
      if (Math.abs((x - 6) - (y - 30) * 1.1) < 2 && y > 28) v = 0.05; // diagonal stroke (high rank)
      img[y * N + x] = Math.min(1, Math.max(0, v));
    }
  return img;
}

/* Jacobi eigendecomposition of the symmetric matrix S = AᵀA.
   Returns eigenvalues + eigenvectors (columns of V), unsorted. */
function jacobiEig(S: Float64Array, n: number): { vals: Float64Array; vecs: Float64Array } {
  const a = Float64Array.from(S);
  const v = new Float64Array(n * n);
  for (let i = 0; i < n; i++) v[i * n + i] = 1;
  for (let sweep = 0; sweep < 30; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) off += a[p * n + q] * a[p * n + q];
    if (off < 1e-12) break;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        const apq = a[p * n + q];
        if (Math.abs(apq) < 1e-14) continue;
        const app = a[p * n + p], aqq = a[q * n + q];
        const tau = (aqq - app) / (2 * apq);
        const t = Math.sign(tau || 1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t), s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k * n + p], akq = a[k * n + q];
          a[k * n + p] = c * akp - s * akq;
          a[k * n + q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p * n + k], aqk = a[q * n + k];
          a[p * n + k] = c * apk - s * aqk;
          a[q * n + k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = v[k * n + p], vkq = v[k * n + q];
          v[k * n + p] = c * vkp - s * vkq;
          v[k * n + q] = s * vkp + c * vkq;
        }
      }
  }
  const vals = new Float64Array(n);
  for (let i = 0; i < n; i++) vals[i] = a[i * n + i];
  return { vals, vecs: v };
}

/* full SVD of the image: singular values (desc) + cumulative rank-k
   reconstructions, precomputed so the slider is O(1) */
function computeSvd(A: Float64Array) {
  // S = AᵀA
  const S = new Float64Array(N * N);
  for (let i = 0; i < N; i++)
    for (let j = i; j < N; j++) {
      let acc = 0;
      for (let k = 0; k < N; k++) acc += A[k * N + i] * A[k * N + j];
      S[i * N + j] = acc; S[j * N + i] = acc;
    }
  const { vals, vecs } = jacobiEig(S, N);
  const order = Array.from({ length: N }, (_, i) => i).sort((p, q) => vals[q] - vals[p]);
  const sigma: number[] = order.map((i) => Math.sqrt(Math.max(0, vals[i])));
  // u_i = A v_i / σ_i ; cumulative reconstructions Σ σ u vᵀ
  const cum: Float64Array[] = [];
  let acc = new Float64Array(N * N);
  for (let r = 0; r < N; r++) {
    const col = order[r], s = sigma[r];
    const vcol = new Float64Array(N);
    for (let i = 0; i < N; i++) vcol[i] = vecs[i * N + col];
    const u = new Float64Array(N);
    if (s > 1e-9) {
      for (let i = 0; i < N; i++) {
        let t = 0;
        for (let k = 0; k < N; k++) t += A[i * N + k] * vcol[k];
        u[i] = t / s;
      }
    }
    const next = Float64Array.from(acc);
    for (let i = 0; i < N; i++) {
      const su = s * u[i];
      for (let j = 0; j < N; j++) next[i * N + j] += su * vcol[j];
    }
    cum.push(next);
    acc = next;
  }
  return { sigma, cum };
}

function draw(cv: HTMLCanvasElement | null, px: Float64Array) {
  const ctx = cv?.getContext('2d');
  if (!cv || !ctx) return;
  const img = ctx.createImageData(N, N);
  for (let i = 0; i < px.length; i++) {
    const v = Math.round(Math.min(1, Math.max(0, px[i])) * 255);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  const tmp = document.createElement('canvas');
  tmp.width = N; tmp.height = N;
  tmp.getContext('2d')?.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIEW, VIEW);
  ctx.drawImage(tmp, 0, 0, N, N, 0, 0, VIEW, VIEW);
}

export default function SvdImage() {
  const origRef = useRef<HTMLCanvasElement | null>(null);
  const reconRef = useRef<HTMLCanvasElement | null>(null);
  const [k, setK] = useState(6);

  const A = useMemo(baseImage, []);
  const svd = useMemo(() => computeSvd(A), [A]);

  const energy = useMemo(() => {
    const tot = svd.sigma.reduce((a, s) => a + s * s, 0);
    const kept = svd.sigma.slice(0, k).reduce((a, s) => a + s * s, 0);
    return (kept / tot) * 100;
  }, [svd, k]);

  useEffect(() => { draw(origRef.current, A); }, [A]);
  useEffect(() => { draw(reconRef.current, svd.cum[k - 1]); }, [svd, k]);

  const storageFull = N * N;
  const storageK = k * (2 * N + 1);

  /* scree chart geometry */
  const SW = 580, SH = 90;
  const sMax = svd.sigma[0] || 1;
  const SHOW = 40; // first 40 singular values tell the story

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Rank-k image approximation (SVD)</div>
        </div>
      </div>

      <div style={s.stage}>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Original<span style={s.shape}>{N}×{N} = {storageFull} numbers</span></figcaption>
          <canvas ref={origRef} width={VIEW} height={VIEW} style={s.canvas} />
        </figure>
        <div style={s.arrow}>≈ Σ σ·u·vᵀ →</div>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Rank {k}<span style={s.shape}>{storageK} numbers</span></figcaption>
          <canvas ref={reconRef} width={VIEW} height={VIEW} style={s.canvas} />
        </figure>
      </div>

      <div style={s.controls}>
        <div style={s.sliderWrap}>
          <div style={s.sliderTop}>
            <span style={s.ctrlLabel}>Singular values kept (k)</span>
            <span style={s.sliderVal}>k = {k} / {N}</span>
          </div>
          <input type="range" min={1} max={N} step={1} value={k}
            onChange={(e) => setK(Number(e.target.value))} style={s.range} />
        </div>
      </div>

      <div style={s.statBox}>
        <div style={s.statRow}>
          <span style={s.statLabel}>Energy captured (Σ top-k σ² / Σ σ²)</span>
          <span style={{ ...s.statMono, color: 'var(--live)' }}>{energy.toFixed(1)}%</span>
        </div>
        <div style={s.statRow}>
          <span style={s.statLabel}>Storage: k·(2n+1) vs n²</span>
          <span style={s.statMono}>{storageK} vs {storageFull} ({(storageFull / storageK).toFixed(1)}× smaller)</span>
        </div>
      </div>

      {/* scree chart */}
      <div style={s.scree}>
        <div style={s.screeHead}>
          <span style={s.ctrlLabel}>Singular value spectrum (first {SHOW})</span>
          <span style={s.sliderVal}><span style={{ color: 'var(--accent)' }}>■ kept</span> · <span style={{ color: '#a8a394' }}>■ discarded</span></span>
        </div>
        <svg width="100%" viewBox={`0 0 ${SW} ${SH + 4}`} preserveAspectRatio="none" style={{ display: 'block' }}>
          {svd.sigma.slice(0, SHOW).map((sv, i) => (
            <rect key={i}
              x={(i / SHOW) * SW + 1}
              y={SH - (sv / sMax) * (SH - 4)}
              width={SW / SHOW - 2}
              height={(sv / sMax) * (SH - 4)}
              fill={i < k ? 'var(--accent)' : '#d8d3c4'} />
          ))}
        </svg>
      </div>

      <div style={s.hint}>
        The SVD rewrites the image as a sum of rank-1 "layers", sorted by importance
        (σ). The first few layers carry the broad strokes — the ramp, the bands, the
        bar all fit in rank 1–3 — which is why the spectrum collapses so fast. The
        disc and the diagonal stroke resist: shapes that aren't axis-aligned products
        of a row and a column pattern need many layers. Slide k and watch <i>which</i>{' '}
        details return last; that order is the image's own importance ranking.
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, gap: 16, flexWrap: 'wrap' },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },

  stage: { display: 'flex', gap: 18, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8 },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  canvas: { width: VIEW, height: VIEW, borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block', background: '#000', imageRendering: 'pixelated' },
  arrow: { fontFamily: 'var(--mono)', fontSize: 13, fontWeight: 600, color: 'var(--ink-faint)', letterSpacing: '.02em' },

  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', margin: '14px 0 12px' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 240 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  statBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 12 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },

  scree: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '12px 16px' },
  screeHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8, flexWrap: 'wrap', gap: 8 },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
