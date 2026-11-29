/* ============================================================
   CannyPipeline — Canny edge detection, one stage at a time.
   A synthetic scene runs through the real pipeline: Gaussian
   smoothing → Sobel gradients → non-maximum suppression →
   hysteresis thresholding (with draggable low/high thresholds).
   Click a stage thumbnail to inspect it full-size. Canvas,
   no external assets. React island.
   ============================================================ */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

const N = 120;        // processing resolution
const VIEW = 300;     // main view px
const THUMB = 86;     // thumbnail px

function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/* test scene: gradient sky, dark mountain triangle, bright disc, thin pole, noise */
function scene(): Float32Array {
  const img = new Float32Array(N * N);
  const rnd = rand(31);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let v = 0.55 + 0.25 * (1 - y / N);                          // sky ramp
      if (y > 78 + 18 * Math.sin(x * 0.05)) v = 0.30;             // rolling ground
      if (y > 110 - x * 0.55 && x < 70 && y > 40) v = 0.18;       // mountain
      if (Math.hypot(x - 88, y - 30) < 13) v = 0.92;              // sun disc
      if (x >= 95 && x <= 97 && y > 60) v = 0.10;                 // thin pole
      v += (rnd() - 0.5) * 0.07;                                  // noise
      img[y * N + x] = Math.min(1, Math.max(0, v));
    }
  return img;
}

/* separable 5×5 Gaussian, σ≈1.4 */
function smooth(img: Float32Array): Float32Array {
  const k = [2, 4, 5, 4, 2];
  const tmp = new Float32Array(N * N), out = new Float32Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let acc = 0, w = 0;
      for (let d = -2; d <= 2; d++) {
        const nx = Math.min(N - 1, Math.max(0, x + d));
        acc += k[d + 2] * img[y * N + nx]; w += k[d + 2];
      }
      tmp[y * N + x] = acc / w;
    }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let acc = 0, w = 0;
      for (let d = -2; d <= 2; d++) {
        const ny = Math.min(N - 1, Math.max(0, y + d));
        acc += k[d + 2] * tmp[ny * N + x]; w += k[d + 2];
      }
      out[y * N + x] = acc / w;
    }
  return out;
}

/* Sobel gradients → {mag (normalized 0..1), dir (radians)} */
function sobel(img: Float32Array): { mag: Float32Array; dir: Float32Array } {
  const mag = new Float32Array(N * N), dir = new Float32Array(N * N);
  let max = 1e-9;
  const at = (x: number, y: number) => img[Math.min(N - 1, Math.max(0, y)) * N + Math.min(N - 1, Math.max(0, x))];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const gx =
        -at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1) +
        at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1);
      const gy =
        -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1) +
        at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1);
      const m = Math.hypot(gx, gy);
      mag[y * N + x] = m;
      dir[y * N + x] = Math.atan2(gy, gx);
      if (m > max) max = m;
    }
  for (let i = 0; i < mag.length; i++) mag[i] /= max;
  return { mag, dir };
}

/* non-maximum suppression: keep a pixel only if it beats both neighbors
   along the gradient direction (quantized to 4 orientations) */
function nms(mag: Float32Array, dir: Float32Array): Float32Array {
  const out = new Float32Array(N * N);
  for (let y = 1; y < N - 1; y++)
    for (let x = 1; x < N - 1; x++) {
      const m = mag[y * N + x];
      if (m === 0) continue;
      let a = dir[y * N + x] * (180 / Math.PI);
      if (a < 0) a += 180;
      let dx = 1, dy = 0;                       // 0° → compare left/right
      if (a >= 22.5 && a < 67.5) { dx = 1; dy = 1; }
      else if (a >= 67.5 && a < 112.5) { dx = 0; dy = 1; }
      else if (a >= 112.5 && a < 157.5) { dx = -1; dy = 1; }
      if (m >= mag[(y + dy) * N + (x + dx)] && m >= mag[(y - dy) * N + (x - dx)])
        out[y * N + x] = m;
    }
  return out;
}

/* hysteresis: 0 = none, 1 = weak (rejected), 2 = weak (linked), 3 = strong */
function hysteresis(thin: Float32Array, tLow: number, tHigh: number): Uint8Array {
  const cls = new Uint8Array(N * N);
  const stack: number[] = [];
  for (let i = 0; i < thin.length; i++) {
    if (thin[i] >= tHigh) { cls[i] = 3; stack.push(i); }
    else if (thin[i] >= tLow) cls[i] = 1;
  }
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % N, y = (i / N) | 0;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        const j = ny * N + nx;
        if (cls[j] === 1) { cls[j] = 2; stack.push(j); }
      }
  }
  return cls;
}

type Stage = 0 | 1 | 2 | 3 | 4;
const STAGES: [string, string][] = [
  ['Input', 'noisy scene'],
  ['1 · Smooth', 'Gaussian σ≈1.4'],
  ['2 · Gradient', 'Sobel |∇I|'],
  ['3 · Thin', 'non-max suppression'],
  ['4 · Edges', 'hysteresis'],
];

export default function CannyPipeline() {
  const mainRef = useRef<HTMLCanvasElement | null>(null);
  const thumbRefs = [useRef<HTMLCanvasElement | null>(null), useRef<HTMLCanvasElement | null>(null), useRef<HTMLCanvasElement | null>(null), useRef<HTMLCanvasElement | null>(null), useRef<HTMLCanvasElement | null>(null)];
  const [stage, setStage] = useState<Stage>(4);
  const [tLow, setTLow] = useState(0.08);
  const [tHigh, setTHigh] = useState(0.22);

  const input = useMemo(scene, []);
  const blurred = useMemo(() => smooth(input), [input]);
  const grad = useMemo(() => sobel(blurred), [blurred]);
  const thin = useMemo(() => nms(grad.mag, grad.dir), [grad]);
  const cls = useMemo(() => hysteresis(thin, Math.min(tLow, tHigh), tHigh), [thin, tLow, tHigh]);

  const counts = useMemo(() => {
    let strong = 0, linked = 0, rejected = 0;
    for (let i = 0; i < cls.length; i++) {
      if (cls[i] === 3) strong++;
      else if (cls[i] === 2) linked++;
      else if (cls[i] === 1) rejected++;
    }
    return { strong, linked, rejected };
  }, [cls]);

  /* RGBA pixels for a given stage */
  const stagePixels = (st: Stage): Uint8ClampedArray => {
    const px = new Uint8ClampedArray(N * N * 4);
    for (let i = 0; i < N * N; i++) {
      let r = 0, g = 0, b = 0;
      if (st === 0 || st === 1) {
        const v = Math.round((st === 0 ? input[i] : blurred[i]) * 255);
        r = g = b = v;
      } else if (st === 2 || st === 3) {
        const v = Math.round(Math.min(1, (st === 2 ? grad.mag[i] : thin[i]) * 2.4) * 255);
        r = g = b = v;
      } else {
        if (cls[i] >= 2) { r = g = b = 255; }                  // final edge
        else if (cls[i] === 1) { r = 122; g = 58; b = 31; }    // weak, rejected
      }
      px[i * 4] = r; px[i * 4 + 1] = g; px[i * 4 + 2] = b; px[i * 4 + 3] = 255;
    }
    return px;
  };

  const blit = (cv: HTMLCanvasElement | null, px: Uint8ClampedArray, size: number) => {
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    const img = new ImageData(px, N, N);
    const tmp = document.createElement('canvas');
    tmp.width = N; tmp.height = N;
    tmp.getContext('2d')?.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(tmp, 0, 0, N, N, 0, 0, size, size);
  };

  useEffect(() => { blit(mainRef.current, stagePixels(stage), VIEW); });
  useEffect(() => {
    for (let st = 0 as Stage; st <= 4; st = (st + 1) as Stage)
      blit(thumbRefs[st].current, stagePixels(st), THUMB);
  });

  const STAGE_NOTES: string[] = [
    'Raw input. Noise produces spurious gradients everywhere — running edge detection directly on this would find edges that don\'t exist.',
    'Gaussian smoothing trades a little edge sharpness for a lot of noise suppression. The σ is Canny\'s first knob: bigger = fewer, smoother edges.',
    'Sobel filters estimate ∂I/∂x and ∂I/∂y; the magnitude lights up wherever intensity changes fast — but edges are thick smears, several pixels wide.',
    'Non-maximum suppression walks along each pixel\'s gradient direction and keeps it only if it is the local peak: ridges thin to 1-pixel curves.',
    'Two thresholds: strong edges (≥ high) are kept; weak ones (≥ low) survive only if connected to a strong edge — dim orange shows rejected weak pixels.',
  ];

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>The Canny pipeline</div>
        </div>
      </div>

      {/* stage thumbnails */}
      <div style={s.thumbRow}>
        {STAGES.map(([label, sub], i) => (
          <button key={label} style={{ ...s.thumbBtn, ...(stage === i ? s.thumbBtnOn : {}) }} onClick={() => setStage(i as Stage)}>
            <canvas ref={thumbRefs[i]} width={THUMB} height={THUMB} style={s.thumbCanvas} />
            <span style={{ ...s.thumbLabel, ...(stage === i ? { color: 'var(--accent-ink)' } : {}) }}>{label}</span>
            <span style={s.thumbSub}>{sub}</span>
          </button>
        ))}
      </div>

      <div style={s.stage}>
        <figure style={s.fig}>
          <figcaption style={s.cap}>{STAGES[stage][0].replace(/^\d · /, '')}<span style={s.shape}>{STAGES[stage][1]}</span></figcaption>
          <canvas ref={mainRef} width={VIEW} height={VIEW} style={s.canvas} />
        </figure>
        <div style={s.side}>
          <div style={s.note}>{STAGE_NOTES[stage]}</div>
          <div style={s.sliderWrap}>
            <div style={s.sliderTop}>
              <span style={s.ctrlLabel}>High threshold</span>
              <span style={s.sliderVal}>{(tHigh * 100).toFixed(0)}% of max |∇|</span>
            </div>
            <input type="range" min={0.05} max={0.6} step={0.01} value={tHigh}
              onChange={(e) => setTHigh(Number(e.target.value))} style={s.range} />
          </div>
          <div style={s.sliderWrap}>
            <div style={s.sliderTop}>
              <span style={s.ctrlLabel}>Low threshold</span>
              <span style={s.sliderVal}>{(Math.min(tLow, tHigh) * 100).toFixed(0)}%</span>
            </div>
            <input type="range" min={0.01} max={0.4} step={0.01} value={tLow}
              onChange={(e) => setTLow(Number(e.target.value))} style={s.range} />
          </div>
          <div style={s.statBox}>
            <div style={s.statRow}><span style={s.statLabel}>strong (≥ high)</span><span style={s.statMono}>{counts.strong} px</span></div>
            <div style={s.statRow}><span style={s.statLabel}>weak, rescued by linking</span><span style={{ ...s.statMono, color: 'var(--live)' }}>{counts.linked} px</span></div>
            <div style={s.statRow}><span style={s.statLabel}>weak, rejected</span><span style={{ ...s.statMono, color: '#b4451f' }}>{counts.rejected} px</span></div>
          </div>
        </div>
      </div>

      <div style={s.hint}>
        Each stage fixes the previous one's flaw: blur kills noise, gradients find
        change, thinning keeps only ridge peaks, and hysteresis keeps faint edge
        segments <b>only when they connect to confident ones</b> — drop the low
        threshold and watch broken contours heal without the noise flooding back.
        Set both thresholds low to see why single-threshold edge detection fails.
      </div>
    </div>
  );
}

const s: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 16, flexWrap: 'wrap' },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },

  thumbRow: { display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', marginBottom: 18 },
  thumbBtn: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: 8, borderRadius: 'var(--rad)', border: '1px solid var(--line)', background: 'var(--paper)', cursor: 'pointer', transition: 'all .15s' },
  thumbBtnOn: { borderColor: 'var(--accent)', background: 'var(--accent-wash)', boxShadow: 'var(--shadow-sm)' },
  thumbCanvas: { width: THUMB, height: THUMB, borderRadius: 6, display: 'block', background: '#000' },
  thumbLabel: { fontFamily: 'var(--sans)', fontSize: 12, fontWeight: 700, color: 'var(--ink)' },
  thumbSub: { fontFamily: 'var(--mono)', fontSize: 9.5, color: 'var(--ink-faint)' },

  stage: { display: 'flex', gap: 20, alignItems: 'flex-start', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8 },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  canvas: { width: VIEW, height: VIEW, borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block', background: '#000', imageRendering: 'pixelated' },

  side: { display: 'flex', flexDirection: 'column', gap: 14, minWidth: 250, maxWidth: 320, flex: 1 },
  note: { fontFamily: 'var(--serif)', fontSize: 14.5, lineHeight: 1.55, color: 'var(--ink)', background: 'var(--accent-wash)', borderRadius: 'var(--rad)', padding: '12px 14px' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 8 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  statBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '11px 14px', display: 'flex', flexDirection: 'column', gap: 6 },
  statRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  statLabel: { fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 500 },
  statMono: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
