/* ============================================================
   BilateralVsGaussian — edge-preserving smoothing, compared.
   One synthetic image with crisp edges is corrupted by selectable
   noise, then denoised three ways side-by-side: Gaussian blur,
   median filter, bilateral filter. Canvas, no external assets.
   React island.
   ============================================================ */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react';

const N = 96;       // image resolution
const VIEW = 188;   // on-screen px per panel

type Noise = 'gaussian' | 'saltpepper';

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/* clean test card: flat regions + crisp edges + a thin line + a soft ramp */
function cleanImage(): Float32Array {
  const img = new Float32Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let v = 0.28 + 0.4 * (x / N); // background ramp
      if (Math.hypot(x - 32, y - 34) < 19) v = 0.88;                 // bright disc
      if (x > 56 && x < 88 && y > 52 && y < 84) v = 0.12;            // dark square
      if (Math.abs(y - (14 + 0.25 * x)) < 1.2) v = 0.95;             // thin line
      img[y * N + x] = v;
    }
  return img;
}

function addNoise(img: Float32Array, kind: Noise, amount: number, seed: number): Float32Array {
  const out = new Float32Array(img);
  const rnd = rand(seed);
  if (kind === 'gaussian') {
    for (let i = 0; i < out.length; i++) {
      const g = (rnd() + rnd() + rnd() + rnd() - 2) / 2; // approx N(0, ~0.29)
      out[i] = Math.min(1, Math.max(0, out[i] + g * amount));
    }
  } else {
    for (let i = 0; i < out.length; i++)
      if (rnd() < amount * 0.45) out[i] = rnd() > 0.5 ? 1 : 0;
  }
  return out;
}

/* 5×5 Gaussian, σ≈1.1 */
function gaussianFilter(img: Float32Array): Float32Array {
  const out = new Float32Array(N * N);
  const k = [1, 4, 7, 4, 1];
  const tmp = new Float32Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let acc = 0, wsum = 0;
      for (let d = -2; d <= 2; d++) {
        const nx = Math.min(N - 1, Math.max(0, x + d));
        acc += k[d + 2] * img[y * N + nx]; wsum += k[d + 2];
      }
      tmp[y * N + x] = acc / wsum;
    }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let acc = 0, wsum = 0;
      for (let d = -2; d <= 2; d++) {
        const ny = Math.min(N - 1, Math.max(0, y + d));
        acc += k[d + 2] * tmp[ny * N + x]; wsum += k[d + 2];
      }
      out[y * N + x] = acc / wsum;
    }
  return out;
}

/* 3×3 median */
function medianFilter(img: Float32Array): Float32Array {
  const out = new Float32Array(N * N);
  const win: number[] = new Array(9);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = Math.min(N - 1, Math.max(0, x + dx));
          const ny = Math.min(N - 1, Math.max(0, y + dy));
          win[n++] = img[ny * N + nx];
        }
      win.sort((a, b) => a - b);
      out[y * N + x] = win[4];
    }
  return out;
}

/* 7×7 bilateral: spatial σ=2, range σ adjustable */
function bilateralFilter(img: Float32Array, sigmaR: number): Float32Array {
  const out = new Float32Array(N * N);
  const R = 3, s2 = 2 * 2 * 2;
  const spatial: number[][] = [];
  for (let dy = -R; dy <= R; dy++) {
    spatial[dy + R] = [];
    for (let dx = -R; dx <= R; dx++) spatial[dy + R][dx + R] = Math.exp(-(dx * dx + dy * dy) / s2);
  }
  const r2 = 2 * sigmaR * sigmaR;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const c = img[y * N + x];
      let acc = 0, wsum = 0;
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const nx = Math.min(N - 1, Math.max(0, x + dx));
          const ny = Math.min(N - 1, Math.max(0, y + dy));
          const v = img[ny * N + nx];
          const w = spatial[dy + R][dx + R] * Math.exp(-((v - c) * (v - c)) / r2);
          acc += w * v; wsum += w;
        }
      out[y * N + x] = acc / wsum;
    }
  return out;
}

function draw(cv: HTMLCanvasElement | null, px: Float32Array) {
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

function rmse(a: Float32Array, b: Float32Array): number {
  let e = 0;
  for (let i = 0; i < a.length; i++) e += (a[i] - b[i]) * (a[i] - b[i]);
  return Math.sqrt(e / a.length) * 255;
}

export default function BilateralVsGaussian() {
  const noisyRef = useRef<HTMLCanvasElement | null>(null);
  const gaussRef = useRef<HTMLCanvasElement | null>(null);
  const medianRef = useRef<HTMLCanvasElement | null>(null);
  const bilatRef = useRef<HTMLCanvasElement | null>(null);
  const [noiseKind, setNoiseKind] = useState<Noise>('gaussian');
  const [amount, setAmount] = useState(0.12);

  const clean = useMemo(cleanImage, []);
  const noisy = useMemo(() => addNoise(clean, noiseKind, amount, 99), [clean, noiseKind, amount]);
  const gauss = useMemo(() => gaussianFilter(noisy), [noisy]);
  const median = useMemo(() => medianFilter(noisy), [noisy]);
  const bilat = useMemo(() => bilateralFilter(noisy, 0.15), [noisy]);

  useEffect(() => { draw(noisyRef.current, noisy); }, [noisy]);
  useEffect(() => { draw(gaussRef.current, gauss); }, [gauss]);
  useEffect(() => { draw(medianRef.current, median); }, [median]);
  useEffect(() => { draw(bilatRef.current, bilat); }, [bilat]);

  const errs = useMemo(() => ({
    noisy: rmse(clean, noisy),
    gauss: rmse(clean, gauss),
    median: rmse(clean, median),
    bilat: rmse(clean, bilat),
  }), [clean, noisy, gauss, median, bilat]);

  const best = Math.min(errs.gauss, errs.median, errs.bilat);

  const panels: [string, string, RefObject<HTMLCanvasElement | null>, number][] = [
    ['Noisy input', noiseKind === 'gaussian' ? `gaussian σ=${(amount * 255).toFixed(0)}` : `${(amount * 45).toFixed(0)}% impulses`, noisyRef, errs.noisy],
    ['Gaussian 5×5', 'blurs everything', gaussRef, errs.gauss],
    ['Median 3×3', 'rank, not average', medianRef, errs.median],
    ['Bilateral 7×7', 'edge-aware weights', bilatRef, errs.bilat],
  ];

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Gaussian vs median vs bilateral</div>
        </div>
        <div style={s.seg}>
          {([['gaussian', 'Gaussian noise'], ['saltpepper', 'Salt & pepper']] as [Noise, string][]).map(([k, l]) => (
            <button key={k} style={{ ...s.segBtn, ...(noiseKind === k ? s.segBtnOn : {}) }} onClick={() => setNoiseKind(k)}>{l}</button>
          ))}
        </div>
      </div>

      <div style={s.stage}>
        {panels.map(([title, sub, ref, err]) => (
          <figure key={title} style={s.fig}>
            <figcaption style={s.cap}>{title}<span style={s.shape}>{sub}</span></figcaption>
            <canvas ref={ref} width={VIEW} height={VIEW} style={s.canvas} />
            <div style={{ ...s.err, ...(err === best ? s.errBest : {}) }}>
              RMSE {err.toFixed(1)}{err === best ? ' ✓ best' : ''}
            </div>
          </figure>
        ))}
      </div>

      <div style={s.controls}>
        <div style={s.sliderWrap}>
          <div style={s.sliderTop}>
            <span style={s.ctrlLabel}>Noise amount</span>
            <span style={s.sliderVal}>{(amount * 100).toFixed(0)}%</span>
          </div>
          <input type="range" min={0.02} max={0.3} step={0.01} value={amount}
            onChange={(e) => setAmount(Number(e.target.value))} style={s.range} />
        </div>
      </div>

      <div style={s.hint}>
        All three replace each pixel using its neighborhood — the difference is{' '}
        <b>how neighbors get a vote</b>. Gaussian weights by distance only, so edges
        blur like everything else. The median takes a rank vote, so a few extreme
        impulses are simply outvoted — switch to <b>salt &amp; pepper</b> and watch it
        win outright. The bilateral weights by distance <i>and</i> similarity: pixels
        across an edge look different from the center, get ~zero weight, and the edge
        survives smoothing. Zoom in on the disc's rim to compare.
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
  seg: { display: 'inline-flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 10, alignSelf: 'center' },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, padding: '7px 13px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },

  stage: { display: 'flex', gap: 14, alignItems: 'flex-start', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  canvas: { width: VIEW, height: VIEW, borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block', background: '#000' },
  err: { fontFamily: 'var(--mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--ink-faint)', padding: '3px 10px', borderRadius: 99, background: 'var(--paper-2)' },
  errBest: { color: 'var(--live)', background: 'var(--live-wash)' },

  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', margin: '14px 0 4px' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 240 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
