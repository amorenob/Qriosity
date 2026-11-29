/* ============================================================
   FourierExplorer — a real 2D DFT playground.
   Two modes:
     • Reconstruct — rebuild an image from its top-k frequency
       coefficients; watch structure emerge from a handful of waves.
     • Filter — mask the spectrum (low/high/band-pass) and inverse-
       transform; see blurring/edges as deleting frequencies.
   Self-contained: a separable 2D DFT (rows then columns) on a small
   synthetic grayscale image. React island. Follows the ConvDemo style.
   ============================================================ */
import { useState, useMemo, type CSSProperties } from 'react';

const N = 64; // image side (separable DFT is ~N^3 per pass — trivially fast here)

/* —— synthetic grayscale source images (values 0..1) —— */
function makeImage(kind: string): Float64Array {
  const a = new Float64Array(N * N);
  if (kind === 'stripes') {
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++)
        a[y * N + x] = 0.5 + 0.4 * Math.sin((2 * Math.PI * 8 * x) / N) * Math.sin((2 * Math.PI * 3 * y) / N);
    return a;
  }
  if (kind === 'circle') {
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const d = Math.hypot(x - N / 2, y - N / 2);
        a[y * N + x] = d < N * 0.28 ? 0.9 : 0.08;
      }
    return a;
  }
  // 'shapes' — a rectangle + disk + a striped patch: a broad, interesting spectrum
  for (let i = 0; i < a.length; i++) a[i] = 0.1;
  for (let y = 10; y < 30; y++) for (let x = 8; x < 40; x++) a[y * N + x] = 0.82;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      if (Math.hypot(x - 44, y - 42) < 13) a[y * N + x] = 0.55;
      if (y > 38 && y < 58 && x > 6 && x < 26) a[y * N + x] = 0.5 + 0.45 * Math.sin((2 * Math.PI * 6 * x) / N);
    }
  return a;
}

/* —— twiddle tables —— */
function buildTables() {
  const cosT = new Float64Array(N * N);
  const sinT = new Float64Array(N * N);
  for (let k = 0; k < N; k++)
    for (let n = 0; n < N; n++) {
      const t = (2 * Math.PI * k * n) / N;
      cosT[k * N + n] = Math.cos(t);
      sinT[k * N + n] = Math.sin(t);
    }
  return { cosT, sinT };
}
const TABLES = buildTables();

interface Cx { re: Float64Array; im: Float64Array; }

/* 1D DFT along rows of an N×N matrix. fwdSign = -1 forward, +1 inverse. */
function dftRows(re: Float64Array, im: Float64Array, fwdSign: number): Cx {
  const { cosT, sinT } = TABLES;
  const oRe = new Float64Array(N * N);
  const oIm = new Float64Array(N * N);
  for (let y = 0; y < N; y++) {
    const base = y * N;
    for (let k = 0; k < N; k++) {
      let sr = 0, si = 0;
      for (let n = 0; n < N; n++) {
        const c = cosT[k * N + n];
        const s = fwdSign * sinT[k * N + n];
        const ar = re[base + n], ai = im[base + n];
        sr += ar * c - ai * s;
        si += ar * s + ai * c;
      }
      oRe[base + k] = sr;
      oIm[base + k] = si;
    }
  }
  return { re: oRe, im: oIm };
}

/* 1D DFT along columns. */
function dftCols(re: Float64Array, im: Float64Array, fwdSign: number): Cx {
  const { cosT, sinT } = TABLES;
  const oRe = new Float64Array(N * N);
  const oIm = new Float64Array(N * N);
  for (let x = 0; x < N; x++) {
    for (let k = 0; k < N; k++) {
      let sr = 0, si = 0;
      for (let n = 0; n < N; n++) {
        const c = cosT[k * N + n];
        const s = fwdSign * sinT[k * N + n];
        const ar = re[n * N + x], ai = im[n * N + x];
        sr += ar * c - ai * s;
        si += ar * s + ai * c;
      }
      oRe[k * N + x] = sr;
      oIm[k * N + x] = si;
    }
  }
  return { re: oRe, im: oIm };
}

function fft2(re: Float64Array, im: Float64Array): Cx {
  const r = dftRows(re, im, -1);
  return dftCols(r.re, r.im, -1);
}
function ifft2(re: Float64Array, im: Float64Array): Float64Array {
  const r = dftRows(re, im, +1);
  const c = dftCols(r.re, r.im, +1);
  const out = new Float64Array(N * N);
  const norm = 1 / (N * N);
  for (let i = 0; i < out.length; i++) out[i] = c.re[i] * norm;
  return out;
}

/* radial frequency of index (u,v) with wraparound (0 = DC at corner) */
function radial(u: number, v: number) {
  const du = Math.min(u, N - u);
  const dv = Math.min(v, N - v);
  return Math.hypot(du, dv);
}

type Mode = 'reconstruct' | 'filter';
type Filter = 'low' | 'high' | 'band';

const IMAGES: [string, string][] = [
  ['shapes', 'Shapes'],
  ['stripes', 'Stripes'],
  ['circle', 'Disk'],
];

export default function FourierExplorer() {
  const [mode, setMode] = useState<Mode>('reconstruct');
  const [imgKey, setImgKey] = useState('shapes');
  const [keepPct, setKeepPct] = useState(8); // % of coefficients kept (reconstruct)
  const [filter, setFilter] = useState<Filter>('low');
  const [radius, setRadius] = useState(10); // cutoff radius (filter)

  const img = useMemo(() => makeImage(imgKey), [imgKey]);

  // forward transform + magnitude (memoized per image)
  const { F, mag, totalEnergy } = useMemo(() => {
    const im0 = new Float64Array(N * N);
    const F = fft2(img, im0);
    const mag = new Float64Array(N * N);
    let totalEnergy = 0;
    for (let i = 0; i < mag.length; i++) {
      const m = Math.hypot(F.re[i], F.im[i]);
      mag[i] = m;
      totalEnergy += m * m;
    }
    return { F, mag, totalEnergy };
  }, [img]);

  // build a keep-mask + reconstruction for the current controls
  const { recon, keep, energyKept, keptCount } = useMemo(() => {
    const keep = new Uint8Array(N * N);
    if (mode === 'reconstruct') {
      const k = Math.max(1, Math.round((keepPct / 100) * N * N));
      const sorted = Array.from(mag).sort((a, b) => b - a);
      const thresh = sorted[Math.min(k, sorted.length) - 1];
      for (let i = 0; i < keep.length; i++) keep[i] = mag[i] >= thresh ? 1 : 0;
    } else {
      for (let u = 0; u < N; u++)
        for (let v = 0; v < N; v++) {
          const r = radial(u, v);
          let on = false;
          if (filter === 'low') on = r <= radius;
          else if (filter === 'high') on = r >= radius;
          else on = r >= radius * 0.5 && r <= radius; // band
          keep[v * N + u] = on ? 1 : 0;
        }
    }
    const re = new Float64Array(N * N);
    const im = new Float64Array(N * N);
    let energyKept = 0, keptCount = 0;
    for (let i = 0; i < keep.length; i++) {
      if (keep[i]) {
        re[i] = F.re[i];
        im[i] = F.im[i];
        energyKept += mag[i] * mag[i];
        keptCount++;
      }
    }
    const recon = ifft2(re, im);
    return { recon, keep, energyKept, keptCount };
  }, [mode, keepPct, filter, radius, F, mag]);

  const pctEnergy = totalEnergy ? (energyKept / totalEnergy) * 100 : 0;

  return (
    <div style={fx.root} className="sans">
      <div style={fx.head}>
        <div>
          <div style={fx.live}><span style={fx.dot} />Live demo</div>
          <div style={fx.title}>Fourier explorer</div>
        </div>
        <div style={fx.modeSeg}>
          {(['reconstruct', 'filter'] as Mode[]).map((m) => (
            <button key={m} onClick={() => setMode(m)} style={{ ...fx.modeBtn, ...(mode === m ? fx.modeBtnOn : {}) }}>
              {m === 'reconstruct' ? 'Reconstruct' : 'Filter'}
            </button>
          ))}
        </div>
      </div>

      {/* controls */}
      <div style={fx.controls}>
        <div style={fx.ctrlGroup}>
          <span style={fx.ctrlLabel}>Image</span>
          <div style={fx.seg}>
            {IMAGES.map(([k, l]) => (
              <button key={k} onClick={() => setImgKey(k)} style={{ ...fx.segBtn, ...(imgKey === k ? fx.segBtnOn : {}) }}>{l}</button>
            ))}
          </div>
        </div>

        {mode === 'reconstruct' ? (
          <div style={fx.ctrlGroup}>
            <span style={fx.ctrlLabel}>Coefficients kept · {keepPct}%</span>
            <input type="range" min={0.2} max={60} step={0.2} value={keepPct}
              onChange={(e) => setKeepPct(parseFloat(e.target.value))} style={fx.range} />
          </div>
        ) : (
          <>
            <div style={fx.ctrlGroup}>
              <span style={fx.ctrlLabel}>Filter</span>
              <div style={fx.seg}>
                {(['low', 'high', 'band'] as Filter[]).map((f) => (
                  <button key={f} onClick={() => setFilter(f)} style={{ ...fx.segBtn, ...(filter === f ? fx.segBtnOn : {}) }}>
                    {f === 'low' ? 'Low-pass' : f === 'high' ? 'High-pass' : 'Band-pass'}
                  </button>
                ))}
              </div>
            </div>
            <div style={fx.ctrlGroup}>
              <span style={fx.ctrlLabel}>Cutoff radius · {radius}</span>
              <input type="range" min={2} max={Math.round(N / 2)} step={1} value={radius}
                onChange={(e) => setRadius(parseInt(e.target.value))} style={fx.range} />
            </div>
          </>
        )}
      </div>

      {/* stage: original · spectrum(+mask) · result */}
      <div style={fx.stage}>
        <Panel label="Original"><ImageCanvas data={img} kind="image" /></Panel>
        <span style={fx.arrow}>→</span>
        <Panel label="Spectrum (log)"><ImageCanvas data={mag} kind="spectrum" keep={keep} /></Panel>
        <span style={fx.arrow}>→</span>
        <Panel label={mode === 'reconstruct' ? 'Reconstruction' : 'Filtered'}><ImageCanvas data={recon} kind="image" /></Panel>
      </div>

      {/* readout */}
      <div style={fx.readout}>
        {mode === 'reconstruct' ? (
          <span>
            Keeping the <b>{keepPct}%</b> largest coefficients (<span className="mono">{keptCount.toLocaleString()}</span> of {(N * N).toLocaleString()})
            preserves <b>{pctEnergy.toFixed(1)}%</b> of the image energy. The highlighted spectrum cells are the ones kept — most live near the center (low frequencies).
          </span>
        ) : (
          <span>
            The <b>{filter === 'low' ? 'low-pass' : filter === 'high' ? 'high-pass' : 'band-pass'}</b> mask keeps{' '}
            <span className="mono">{keptCount.toLocaleString()}</span> coefficients ({pctEnergy.toFixed(1)}% energy).
            Low frequencies are the broad shapes; high frequencies are the edges and texture — deleting them blurs, keeping only them leaves the outlines.
          </span>
        )}
      </div>
    </div>
  );
}

function Panel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={fx.panel}>
      <div style={fx.panelLabel}>{label}</div>
      {children}
    </div>
  );
}

/* renders an N×N Float array to a pixelated canvas.
   kind 'image' -> grayscale 0..1 ; 'spectrum' -> fftshift + log-magnitude, kept cells tinted */
function ImageCanvas({ data, kind, keep }: { data: Float64Array; kind: 'image' | 'spectrum'; keep?: Uint8Array }) {
  const ref = (node: HTMLCanvasElement | null) => {
    if (!node) return;
    const ctx = node.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(N, N);
    if (kind === 'image') {
      for (let i = 0; i < N * N; i++) {
        const v = Math.max(0, Math.min(255, Math.round(data[i] * 255)));
        img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255;
      }
    } else {
      // log-magnitude, normalized, with zero-frequency shifted to center
      let maxLog = 0;
      const logm = new Float64Array(N * N);
      for (let i = 0; i < N * N; i++) { logm[i] = Math.log(1 + data[i]); if (logm[i] > maxLog) maxLog = logm[i]; }
      for (let v = 0; v < N; v++)
        for (let u = 0; u < N; u++) {
          const src = v * N + u;
          const px = (u + N / 2) % N;
          const py = (v + N / 2) % N;
          const d = (py * N + px) * 4;
          const g = Math.round((logm[src] / (maxLog || 1)) * 255);
          if (keep && keep[src]) {
            // tint kept cells toward the iris accent so the mask is visible
            img.data[d] = Math.min(255, 79 + g); img.data[d + 1] = Math.min(255, 70 + g * 0.5); img.data[d + 2] = Math.min(255, 229);
          } else {
            img.data[d] = g; img.data[d + 1] = g; img.data[d + 2] = g;
          }
          img.data[d + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
  };
  return <canvas ref={ref} width={N} height={N} style={fx.canvas} />;
}

const SIZE = 168;
const fx: Record<string, CSSProperties> = {
  root: { background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--rad-lg)', padding: '22px 24px 18px', boxShadow: 'var(--shadow)' },
  head: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22, gap: 16, flexWrap: 'wrap' },
  live: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 11, fontWeight: 600, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--live)', whiteSpace: 'nowrap' },
  dot: { width: 7, height: 7, borderRadius: 99, background: 'var(--live)', animation: 'vl-pulse 1.8s infinite' },
  title: { fontFamily: 'var(--serif)', fontSize: 22, fontWeight: 500, marginTop: 7, letterSpacing: '-.01em' },
  modeSeg: { display: 'inline-flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 10, alignSelf: 'center' },
  modeBtn: { fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 600, padding: '7px 15px', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', transition: 'all .14s' },
  modeBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' },
  controls: { display: 'flex', gap: 28, flexWrap: 'wrap', marginBottom: 20, paddingBottom: 18, borderBottom: '1px solid var(--line-soft)', alignItems: 'flex-end' },
  ctrlGroup: { display: 'flex', flexDirection: 'column', gap: 8, minWidth: 200 },
  ctrlLabel: { fontSize: 11, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-faint)' },
  seg: { display: 'flex', gap: 4, background: 'var(--paper-2)', padding: 4, borderRadius: 8 },
  segBtn: { fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 500, padding: '6px 11px', borderRadius: 5, border: 'none', background: 'transparent', color: 'var(--ink-soft)', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all .12s' },
  segBtnOn: { background: 'var(--card)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)', fontWeight: 600 },
  range: { width: '100%', accentColor: 'var(--accent)', cursor: 'pointer' },
  stage: { display: 'flex', gap: 14, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', padding: '6px 0 4px' },
  panel: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 },
  panelLabel: { fontSize: 11.5, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ink-soft)' },
  canvas: { width: SIZE, height: SIZE, imageRendering: 'pixelated', borderRadius: 6, border: '1px solid var(--line)', background: 'var(--paper-2)' },
  arrow: { color: 'var(--ink-faint)', fontSize: 18, alignSelf: 'center', marginTop: 18 },
  readout: { marginTop: 18, background: 'var(--paper)', border: '1px solid var(--line-soft)', borderRadius: 'var(--rad)', padding: '14px 16px', fontFamily: 'var(--serif)', fontSize: 14, lineHeight: 1.55, color: 'var(--ink-soft)' },
};
