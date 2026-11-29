/* ============================================================
   HistogramLab — point operations & histogram equalization.
   A deliberately low-contrast synthetic landscape is remapped
   per-pixel by brightness / contrast / gamma sliders, or by
   global histogram equalization; the histogram + CDF update
   live. Canvas + SVG, no external assets. React island.
   ============================================================ */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

const W = 168, H = 120;   // image resolution
const VIEW_W = 280;       // on-screen width per panel
const BINS = 64;

/* deterministic pseudo-random (so SSR/CSR agree and renders are stable) */
function rand(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/* a misty valley: sky gradient, sun, two hill ridges, fog — squeezed into ~[88,168] */
function baseImage(): Uint8Array {
  const img = new Uint8Array(W * H);
  const rnd = rand(7);
  const ridge1 = (x: number) => 62 + 14 * Math.sin(x * 0.05) + 7 * Math.sin(x * 0.13 + 2);
  const ridge2 = (x: number) => 84 + 10 * Math.sin(x * 0.035 + 1) + 5 * Math.sin(x * 0.09);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let v: number; // raw 0..1
      const sun = Math.hypot(x - 124, y - 26);
      if (sun < 9) v = 0.95;
      else if (y < ridge1(x)) v = 0.62 + 0.25 * (1 - y / H) - Math.max(0, 0.12 - sun * 0.004);
      else if (y < ridge2(x)) v = 0.38 + 0.06 * Math.sin(x * 0.3 + y * 0.2);
      else v = 0.22 + 0.08 * (y / H) + 0.05 * Math.sin(x * 0.4) * Math.sin(y * 0.5);
      v += (rnd() - 0.5) * 0.03; // grain
      // squeeze into a narrow band: the "flat" look begging for equalization
      img[y * W + x] = Math.round(88 + Math.min(1, Math.max(0, v)) * 80);
    }
  }
  return img;
}

function histogram(px: Uint8Array): number[] {
  const h = new Array(BINS).fill(0);
  for (let i = 0; i < px.length; i++) h[Math.min(BINS - 1, (px[i] * BINS) >> 8)]++;
  return h;
}

function drawGray(cv: HTMLCanvasElement | null, px: Uint8Array) {
  const ctx = cv?.getContext('2d');
  if (!cv || !ctx) return;
  const img = ctx.createImageData(W, H);
  for (let i = 0; i < px.length; i++) {
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = px[i];
    img.data[i * 4 + 3] = 255;
  }
  const tmp = document.createElement('canvas');
  tmp.width = W; tmp.height = H;
  tmp.getContext('2d')?.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.drawImage(tmp, 0, 0, W, H, 0, 0, cv.width, cv.height);
}

export default function HistogramLab() {
  const beforeRef = useRef<HTMLCanvasElement | null>(null);
  const afterRef = useRef<HTMLCanvasElement | null>(null);
  const [brightness, setBrightness] = useState(0);   // −80..80
  const [contrast, setContrast] = useState(1);       // 0.3..3
  const [gamma, setGamma] = useState(1);             // 0.3..2.5
  const [equalize, setEqualize] = useState(false);

  const base = useMemo(baseImage, []);

  /* the full 256-entry lookup table for the current point operation */
  const lut = useMemo(() => {
    const t = new Uint8Array(256);
    if (equalize) {
      const h = new Array(256).fill(0);
      for (let i = 0; i < base.length; i++) h[base[i]]++;
      let cum = 0;
      for (let v = 0; v < 256; v++) { cum += h[v]; t[v] = Math.round((cum / base.length) * 255); }
    } else {
      for (let v = 0; v < 256; v++) {
        let x = ((v / 255 - 0.5) * contrast + 0.5) + brightness / 255;
        x = Math.min(1, Math.max(0, x));
        t[v] = Math.round(Math.pow(x, gamma) * 255);
      }
    }
    return t;
  }, [base, brightness, contrast, gamma, equalize]);

  const out = useMemo(() => {
    const o = new Uint8Array(base.length);
    for (let i = 0; i < base.length; i++) o[i] = lut[base[i]];
    return o;
  }, [base, lut]);

  const histBefore = useMemo(() => histogram(base), [base]);
  const histAfter = useMemo(() => histogram(out), [out]);
  const usedLevels = useMemo(() => {
    const seen = new Set<number>();
    for (let i = 0; i < out.length; i++) seen.add(out[i]);
    return seen.size;
  }, [out]);

  useEffect(() => { drawGray(beforeRef.current, base); }, [base]);
  useEffect(() => { drawGray(afterRef.current, out); }, [out]);

  /* histogram + CDF SVG geometry */
  const HW = 580, HH = 110;
  const maxB = Math.max(...histBefore), maxA = Math.max(...histAfter);
  const cdfPath = useMemo(() => {
    let cum = 0;
    const total = out.length;
    const pts = histAfter.map((c, i) => {
      cum += c;
      return `${((i + 0.5) / BINS) * HW},${HH - (cum / total) * (HH - 6)}`;
    });
    return 'M' + pts.join(' L');
  }, [histAfter, out.length]);

  const reset = () => { setBrightness(0); setContrast(1); setGamma(1); setEqualize(false); };

  return (
    <div style={s.root} className="sans">
      <div style={s.head}>
        <div>
          <div style={s.live}><span style={s.dot} />Live demo</div>
          <div style={s.title}>Point operations &amp; the histogram</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button style={{ ...s.toggle, ...(equalize ? s.toggleOn : {}) }} onClick={() => setEqualize((e) => !e)}>
            {equalize ? '✓ Equalized' : 'Equalize'}
          </button>
          <button style={s.toggle} onClick={reset}>Reset</button>
        </div>
      </div>

      <div style={s.stage}>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Input<span style={s.shape}>low contrast</span></figcaption>
          <canvas ref={beforeRef} width={VIEW_W} height={Math.round(VIEW_W * H / W)} style={s.canvas} />
        </figure>
        <div style={s.arrow}>→ LUT →</div>
        <figure style={s.fig}>
          <figcaption style={s.cap}>Output<span style={s.shape}>{equalize ? 'equalized' : 'tone curve'}</span></figcaption>
          <canvas ref={afterRef} width={VIEW_W} height={Math.round(VIEW_W * H / W)} style={s.canvas} />
        </figure>
      </div>

      <div style={{ ...s.controls, opacity: equalize ? 0.45 : 1, pointerEvents: equalize ? 'none' : 'auto' }}>
        {([
          ['Brightness', brightness, -80, 80, 1, setBrightness, brightness > 0 ? `+${brightness}` : `${brightness}`],
          ['Contrast', contrast, 0.3, 3, 0.05, setContrast, `×${contrast.toFixed(2)}`],
          ['Gamma', gamma, 0.3, 2.5, 0.05, setGamma, gamma.toFixed(2)],
        ] as [string, number, number, number, number, (n: number) => void, string][]).map(([label, val, min, max, step, set, disp]) => (
          <div key={label} style={s.sliderWrap}>
            <div style={s.sliderTop}>
              <span style={s.ctrlLabel}>{label}</span>
              <span style={s.sliderVal}>{disp}</span>
            </div>
            <input type="range" min={min} max={max} step={step} value={val}
              onChange={(e) => set(Number(e.target.value))} style={s.range} />
          </div>
        ))}
      </div>

      {/* histogram: input (gray) vs output (accent) + output CDF */}
      <div style={s.histBox}>
        <div style={s.histHead}>
          <span style={s.ctrlLabel}>Histogram — <span style={{ color: '#a8a394' }}>■ input</span> vs <span style={{ color: 'var(--accent)' }}>■ output</span>, <span style={{ color: 'var(--live)' }}>— output CDF</span></span>
          <span style={s.sliderVal}>{usedLevels} / 256 levels in use</span>
        </div>
        <svg width="100%" viewBox={`0 0 ${HW} ${HH + 4}`} preserveAspectRatio="none" style={{ display: 'block' }}>
          {histBefore.map((c, i) => (
            <rect key={'b' + i} x={(i / BINS) * HW} y={HH - (c / maxB) * (HH - 6)} width={HW / BINS - 1} height={(c / maxB) * (HH - 6)} fill="#d8d3c4" />
          ))}
          {histAfter.map((c, i) => (
            <rect key={'a' + i} x={(i / BINS) * HW + 1} y={HH - (c / maxA) * (HH - 6)} width={HW / BINS - 3} height={(c / maxA) * (HH - 6)} fill="var(--accent)" opacity={0.65} />
          ))}
          <path d={cdfPath} fill="none" stroke="var(--live)" strokeWidth={2} />
        </svg>
      </div>

      <div style={s.hint}>
        Every control here is a <b>lookup table</b>: one curve applied to each pixel
        independently, image content never consulted. The input wastes most of its 256
        levels — its histogram huddles in the middle. <b>Equalize</b> remaps intensities
        along the histogram's own CDF, spreading the crowded levels apart (note the CDF
        straightening into a diagonal) and revealing detail the flat image was hiding.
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
  toggle: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, padding: '8px 16px', borderRadius: 99, border: '1px solid var(--line)', background: 'var(--paper)', color: 'var(--ink)', cursor: 'pointer', transition: 'all .15s', whiteSpace: 'nowrap' },
  toggleOn: { background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' },

  stage: { display: 'flex', gap: 18, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 9, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8 },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  canvas: { width: VIEW_W, borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block', background: '#000' },
  arrow: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink-faint)', letterSpacing: '.04em' },

  controls: { display: 'flex', gap: 24, flexWrap: 'wrap', margin: '14px 0 14px', transition: 'opacity .2s' },
  sliderWrap: { display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 160 },
  sliderTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  sliderVal: { fontFamily: 'var(--mono)', fontSize: 12.5, fontWeight: 600, color: 'var(--accent-ink)' },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },

  histBox: { background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '13px 16px' },
  histHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10, flexWrap: 'wrap', gap: 8 },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
