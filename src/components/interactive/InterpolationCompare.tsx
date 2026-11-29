/* ============================================================
   InterpolationCompare — upscale a tiny 12×12 source icon ~16×
   with nearest / bilinear / bicubic and compare side-by-side.
   Pure canvas, no external assets. React island.
   ============================================================ */
import { useEffect, useRef, useState, type CSSProperties } from 'react';

const SRC = 12;              // source grid side
const SCALE = 16;            // upscale factor
const OUT = SRC * SCALE;     // 192 px on-screen

type Method = 'nearest' | 'bilinear' | 'bicubic';

const METHODS: [Method, string, string][] = [
  ['nearest', 'Nearest', 'blocky — copies the closest sample'],
  ['bilinear', 'Bilinear', 'smooth — blends the 4 nearest samples'],
  ['bicubic', 'Bicubic', 'sharper smooth — fits a curve over 16 samples'],
];

/* Build a tiny RGB source: a stylized rocket/diamond on a warm field.
   Returns Float arrays sized SRC*SRC, channels 0..255.                  */
function makeSource(): Uint8ClampedArray {
  const px = new Uint8ClampedArray(SRC * SRC * 4);
  const set = (r: number, c: number, col: [number, number, number]) => {
    const i = (r * SRC + c) * 4;
    px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255;
  };
  const BG: [number, number, number] = [243, 241, 234];      // paper-2
  const A: [number, number, number] = [79, 70, 229];         // iris accent
  const B: [number, number, number] = [13, 148, 136];        // teal live
  const C: [number, number, number] = [225, 122, 64];        // warm orange flame
  // fill background
  for (let r = 0; r < SRC; r++) for (let c = 0; c < SRC; c++) set(r, c, BG);
  // a diamond body (iris)
  for (let r = 0; r < SRC; r++) for (let c = 0; c < SRC; c++) {
    if (Math.abs(r - 5.5) + Math.abs(c - 5.5) <= 4) set(r, c, A);
  }
  // teal inner core
  for (let r = 0; r < SRC; r++) for (let c = 0; c < SRC; c++) {
    if (Math.abs(r - 5.5) + Math.abs(c - 5.5) <= 1.5) set(r, c, B);
  }
  // an orange diagonal accent stroke (tests color interpolation on edges)
  set(8, 3, C); set(9, 4, C); set(2, 8, C); set(3, 9, C);
  return px;
}

const SRC_PX = makeSource();

/* Bicubic via Catmull-Rom on each channel. */
function cubic(p0: number, p1: number, p2: number, p3: number, t: number): number {
  return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
}
function sampleSrc(r: number, c: number, ch: number): number {
  const rr = Math.max(0, Math.min(SRC - 1, r));
  const cc = Math.max(0, Math.min(SRC - 1, c));
  return SRC_PX[(rr * SRC + cc) * 4 + ch];
}

function renderTo(canvas: HTMLCanvasElement, method: Method) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  if (method === 'bicubic') {
    // hand-rolled bicubic so the difference from bilinear is visible
    const img = ctx.createImageData(OUT, OUT);
    for (let y = 0; y < OUT; y++) {
      const sy = (y + 0.5) / SCALE - 0.5;
      const r0 = Math.floor(sy), ty = sy - r0;
      for (let x = 0; x < OUT; x++) {
        const sx = (x + 0.5) / SCALE - 0.5;
        const c0 = Math.floor(sx), tx = sx - c0;
        const o = (y * OUT + x) * 4;
        for (let ch = 0; ch < 3; ch++) {
          const col: number[] = [];
          for (let m = -1; m <= 2; m++) {
            col.push(cubic(
              sampleSrc(r0 + m, c0 - 1, ch),
              sampleSrc(r0 + m, c0 + 0, ch),
              sampleSrc(r0 + m, c0 + 1, ch),
              sampleSrc(r0 + m, c0 + 2, ch),
              tx,
            ));
          }
          img.data[o + ch] = cubic(col[0], col[1], col[2], col[3], ty);
        }
        img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return;
  }
  // nearest / bilinear via the browser's own scaler off a 12×12 buffer
  const tmp = document.createElement('canvas');
  tmp.width = SRC; tmp.height = SRC;
  const tctx = tmp.getContext('2d');
  if (!tctx) return;
  tctx.putImageData(new ImageData(new Uint8ClampedArray(SRC_PX), SRC, SRC), 0, 0);
  ctx.imageSmoothingEnabled = method === 'bilinear';
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, OUT, OUT);
  ctx.drawImage(tmp, 0, 0, SRC, SRC, 0, 0, OUT, OUT);
}

function Panel({ method, sideBySide }: { method: Method; sideBySide: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (ref.current) renderTo(ref.current, method);
  }, [method]);
  const meta = METHODS.find((m) => m[0] === method)!;
  return (
    <figure style={{ ...ip.fig, ...(sideBySide ? { flex: 1, minWidth: 150 } : {}) }}>
      <figcaption style={ip.cap}>{meta[1]}</figcaption>
      <canvas ref={ref} width={OUT} height={OUT} style={ip.canvas} />
      <div style={ip.note}>{meta[2]}</div>
    </figure>
  );
}

function SourceGrid() {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const G = 14;                                   // px per source cell on screen
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    ctx.clearRect(0, 0, SRC * G, SRC * G);
    for (let r = 0; r < SRC; r++) for (let c = 0; c < SRC; c++) {
      const i = (r * SRC + c) * 4;
      ctx.fillStyle = `rgb(${SRC_PX[i]},${SRC_PX[i + 1]},${SRC_PX[i + 2]})`;
      ctx.fillRect(c * G, r * G, G, G);
      ctx.strokeStyle = 'rgba(0,0,0,.07)';
      ctx.strokeRect(c * G + 0.5, r * G + 0.5, G, G);
    }
  }, []);
  return (
    <figure style={ip.fig}>
      <figcaption style={ip.cap}>Source<span style={ip.shape}>{SRC}×{SRC}</span></figcaption>
      <canvas ref={ref} width={SRC * G} height={SRC * G} style={{ ...ip.canvas, width: SRC * G, height: SRC * G }} />
      <div style={ip.note}>{SRC * SRC} pixels of "ground truth"</div>
    </figure>
  );
}

export default function InterpolationCompare() {
  const [view, setView] = useState<'side' | Method>('side');

  return (
    <div style={ip.root} className="sans">
      <div style={ip.head}>
        <div>
          <div style={ip.live}><span style={ip.dot} />Live demo</div>
          <div style={ip.title}>Interpolation when upscaling</div>
        </div>
        <div style={ip.seg}>
          <button onClick={() => setView('side')} style={{ ...ip.segBtn, ...(view === 'side' ? ip.segBtnOn : {}) }}>Side by side</button>
          {METHODS.map(([k, l]) => (
            <button key={k} onClick={() => setView(k)} style={{ ...ip.segBtn, ...(view === k ? ip.segBtnOn : {}) }}>{l}</button>
          ))}
        </div>
      </div>

      <div style={ip.stage}>
        <SourceGrid />
        <div style={ip.arrow}>↗ ×{SCALE}</div>
        {view === 'side' ? (
          <div style={ip.compareRow}>
            {METHODS.map(([k]) => <Panel key={k} method={k} sideBySide />)}
          </div>
        ) : (
          <Panel method={view} sideBySide={false} />
        )}
      </div>

      <div style={ip.hint}>
        Every method asks the same question — "what color sits <i>between</i> the
        known pixels?" <b>Nearest</b> just copies the closest one, so blocks stay
        sharp-edged and jagged. <b>Bilinear</b> and <b>bicubic</b> blend neighbors to
        invent smooth in-between values; bicubic uses a wider 4×4 footprint and a
        cubic curve, giving crisper edges than bilinear without the blockiness of
        nearest. (Lanczos extends this idea with a windowed-sinc kernel.)
      </div>
    </div>
  );
}

const ip: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, gap: 16, flexWrap: 'wrap' },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },

  seg: { display: 'flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 8, flexWrap: 'wrap' },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 500, padding: '6px 11px', borderRadius: 5, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all .12s' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)', fontWeight: 600 },

  stage: { display: 'flex', gap: 18, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', padding: '4px 0 8px' },
  compareRow: { display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap', justifyContent: 'center' },
  fig: { margin: 0, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' },
  cap: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)', display: 'flex', alignItems: 'baseline', gap: 8 },
  shape: { fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  canvas: { width: OUT, height: OUT, borderRadius: 'var(--rad)', border: '1px solid var(--line)', display: 'block', imageRendering: 'pixelated' },
  note: { fontFamily: 'var(--serif)', fontSize: 12, fontStyle: 'italic', color: 'var(--ink-faint)', maxWidth: 180, textAlign: 'center', lineHeight: 1.4 },
  arrow: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, color: 'var(--ink-faint)', letterSpacing: '.04em' },

  hint: { fontFamily: 'var(--serif)', fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 14, lineHeight: 1.6 },
};
