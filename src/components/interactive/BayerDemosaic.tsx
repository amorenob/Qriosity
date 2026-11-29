/* ============================================================
   BayerDemosaic — how a single-chip sensor fakes color.
   A synthetic RGB scene is sampled through an RGGB Bayer mosaic
   (each photosite records ONE channel), then demosaiced back to
   full RGB with a selectable algorithm. Canvas, no external
   assets. React island.
   ============================================================ */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

const N = 36;       // sensor resolution (N×N photosites)
const VIEW = 216;   // on-screen px per panel

type Algo = 'nearest' | 'bilinear';

/* Synthetic truth scene: sky→ground gradient, sun, red roof house, green tree. */
function truthScene(): Float32Array {
  const img = new Float32Array(N * N * 3);
  const put = (x: number, y: number, r: number, g: number, b: number) => {
    const i = (y * N + x) * 3;
    img[i] = r; img[i + 1] = g; img[i + 2] = b;
  };
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const t = y / (N - 1);
      // sky gradient → warm ground
      let r = 0.45 + 0.3 * t, g = 0.62 - 0.15 * t, b = 0.95 - 0.65 * t;
      if (t > 0.72) { r = 0.55; g = 0.42; b = 0.25; } // ground
      put(x, y, r, g, b);
    }
  }
  // sun
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
    if (Math.hypot(x - 28, y - 7) < 4) put(x, y, 1, 0.9, 0.3);
  // house body + red roof
  for (let y = 16; y < 26; y++) for (let x = 6; x < 16; x++) put(x, y, 0.92, 0.9, 0.84);
  for (let y = 11; y < 16; y++) {
    const half = (y - 10) + 1;
    for (let x = 11 - half; x <= 11 + half - 1; x++) if (x >= 0 && x < N) put(x, y, 0.85, 0.15, 0.12);
  }
  // tree: trunk + canopy
  for (let y = 19; y < 26; y++) for (let x = 24; x < 26; x++) put(x, y, 0.4, 0.26, 0.13);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
    if (Math.hypot(x - 24.5, y - 15) < 5.5) put(x, y, 0.12, 0.55, 0.18);
  return img;
}

/* RGGB: which channel does photosite (x,y) record? 0=R 1=G 2=B */
const bayerCh = (x: number, y: number) => (y % 2 === 0 ? (x % 2 === 0 ? 0 : 1) : (x % 2 === 0 ? 1 : 2));

/* demosaic: fill each pixel's two missing channels from neighbors */
function demosaic(raw: Float32Array, algo: Algo): Float32Array {
  const out = new Float32Array(N * N * 3);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      for (let c = 0; c < 3; c++) {
        if (bayerCh(x, y) === c) { out[(y * N + x) * 3 + c] = raw[y * N + x]; continue; }
        if (algo === 'nearest') {
          // copy from the closest photosite that records channel c
          let best = 0, bestD = 1e9;
          for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= N || ny >= N || bayerCh(nx, ny) !== c) continue;
            const d = dx * dx + dy * dy;
            if (d < bestD) { bestD = d; best = raw[ny * N + nx]; }
          }
          out[(y * N + x) * 3 + c] = best;
        } else {
          // bilinear: average the channel-c photosites in the 3×3 neighborhood
          let acc = 0, n = 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= N || ny >= N || bayerCh(nx, ny) !== c) continue;
            acc += raw[ny * N + nx]; n++;
          }
          out[(y * N + x) * 3 + c] = n ? acc / n : 0;
        }
      }
    }
  }
  return out;
}

function drawRGB(cv: HTMLCanvasElement | null, rgb: Float32Array) {
  const ctx = cv?.getContext('2d');
  if (!cv || !ctx) return;
  const img = ctx.createImageData(N, N);
  for (let p = 0; p < N * N; p++) {
    img.data[p * 4] = Math.round(Math.min(1, rgb[p * 3]) * 255);
    img.data[p * 4 + 1] = Math.round(Math.min(1, rgb[p * 3 + 1]) * 255);
    img.data[p * 4 + 2] = Math.round(Math.min(1, rgb[p * 3 + 2]) * 255);
    img.data[p * 4 + 3] = 255;
  }
  const tmp = document.createElement('canvas');
  tmp.width = N; tmp.height = N;
  tmp.getContext('2d')?.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIEW, VIEW);
  ctx.drawImage(tmp, 0, 0, N, N, 0, 0, VIEW, VIEW);
}

export default function BayerDemosaic() {
  const truthRef = useRef<HTMLCanvasElement | null>(null);
  const mosaicRef = useRef<HTMLCanvasElement | null>(null);
  const outRef = useRef<HTMLCanvasElement | null>(null);
  const [algo, setAlgo] = useState<Algo>('bilinear');

  const truth = useMemo(truthScene, []);
  /* what the sensor records: one number per photosite */
  const raw = useMemo(() => {
    const r = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
      r[y * N + x] = truth[(y * N + x) * 3 + bayerCh(x, y)];
    return r;
  }, [truth]);
  const result = useMemo(() => demosaic(raw, algo), [raw, algo]);

  const mae = useMemo(() => {
    let e = 0;
    for (let i = 0; i < truth.length; i++) e += Math.abs(truth[i] - result[i]);
    return (e / truth.length) * 255;
  }, [truth, result]);

  useEffect(() => { drawRGB(truthRef.current, truth); }, [truth]);
  useEffect(() => {
    // mosaic view: each photosite tinted by the one channel it measured
    const rgb = new Float32Array(N * N * 3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
      rgb[(y * N + x) * 3 + bayerCh(x, y)] = raw[y * N + x];
    drawRGB(mosaicRef.current, rgb);
  }, [raw]);
  useEffect(() => { drawRGB(outRef.current, result); }, [result]);

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Bayer mosaic &amp; demosaicing</div>
        </div>
        <div style={s.seg}>
          {(['nearest', 'bilinear'] as Algo[]).map((a) => (
            <button key={a} style={{ ...s.segBtn, ...(algo === a ? s.segBtnOn : {}) }} onClick={() => setAlgo(a)}>
              {a}
            </button>
          ))}
        </div>
      </div>

      <div style={s.stage}>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Scene<span style={s.shape}>full RGB truth</span></figcaption>
          <canvas ref={truthRef} width={VIEW} height={VIEW} style={s.canvas} />
        </figure>
        <div style={s.arrow}>→ sensor →</div>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Raw mosaic<span style={s.shape}>1 channel / photosite</span></figcaption>
          <canvas ref={mosaicRef} width={VIEW} height={VIEW} style={s.canvas} />
        </figure>
        <div style={s.arrow}>→ demosaic →</div>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Reconstructed<span style={s.shape}>{algo}</span></figcaption>
          <canvas ref={outRef} width={VIEW} height={VIEW} style={s.canvas} />
        </figure>
      </div>

      <div style={s.stats}>
        <div style={s.statRow}>
          <span style={s.statLabel}>Pattern</span>
          <span style={s.statMono}>RGGB — 50% green, 25% red, 25% blue</span>
        </div>
        <div style={s.statRow}>
          <span style={s.statLabel}>Values measured / values displayed</span>
          <span style={s.statMono}>{N * N} / {N * N * 3} &nbsp;(⅔ interpolated)</span>
        </div>
        <div style={s.statRow}>
          <span style={s.statLabel}>Mean reconstruction error ({algo})</span>
          <span style={s.statMono}>{mae.toFixed(1)} / 255 per channel</span>
        </div>
      </div>

      <div style={s.hint}>
        Each photosite sits under a single color filter, so the sensor measures one
        channel per pixel — the other two are <b>interpolated from neighbors</b>.
        Switch between <i>nearest</i> and <i>bilinear</i> and look along the red roof
        edge: color fringes and zipper artifacts are demosaicing guesses gone wrong.
        Green gets twice the sites because human vision weighs it most for detail.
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
  segBtn: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, padding: '7px 16px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s', textTransform: 'capitalize' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },

  stage: { display: 'flex', gap: 14, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8 },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  canvas: { width: VIEW, height: VIEW, borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block', background: '#000', imageRendering: 'pixelated' },
  arrow: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink-faint)', letterSpacing: '.04em' },

  stats: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '13px 16px', display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
