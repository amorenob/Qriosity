/* ============================================================
   2D separable Discrete Fourier Transform (DFT) and spectral filtering
   on N×N real grayscale images.
   ============================================================ */

export const FOURIER_N = 64;

export type FourierImageKind = 'shapes' | 'stripes' | 'circle';
export type SpectralFilterKind = 'low' | 'high' | 'band';

export interface ComplexGrid {
  n: number;
  re: Float64Array;
  im: Float64Array;
}

export interface SpectralResult {
  recon: Float64Array;
  keep: Uint8Array;
  energyKept: number;
  totalEnergy: number;
  keptCount: number;
}

interface TwiddleTables {
  cosT: Float64Array;
  sinT: Float64Array;
}

const tableCache = new Map<number, TwiddleTables>();

function getTables(n: number): TwiddleTables {
  const cached = tableCache.get(n);
  if (cached) return cached;
  const cosT = new Float64Array(n * n);
  const sinT = new Float64Array(n * n);
  for (let k = 0; k < n; k++) {
    for (let j = 0; j < n; j++) {
      const t = (2 * Math.PI * k * j) / n;
      cosT[k * n + j] = Math.cos(t);
      sinT[k * n + j] = Math.sin(t);
    }
  }
  const tables = { cosT, sinT };
  tableCache.set(n, tables);
  return tables;
}

/** Generate a synthetic N×N grayscale image in [0, 1]. */
export function makeFourierImage(kind: FourierImageKind, n: number = FOURIER_N): Float64Array {
  const a = new Float64Array(n * n);
  if (kind === 'stripes') {
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        a[y * n + x] =
          0.5 +
          0.4 *
            Math.sin((2 * Math.PI * 8 * x) / n) *
            Math.sin((2 * Math.PI * 3 * y) / n);
      }
    }
    return a;
  }
  if (kind === 'circle') {
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const d = Math.hypot(x - n / 2, y - n / 2);
        a[y * n + x] = d < n * 0.28 ? 0.9 : 0.08;
      }
    }
    return a;
  }
  // 'shapes' — rectangle + disk + striped patch for a rich spectrum
  a.fill(0.1);
  const scale = n / 64;
  for (let y = Math.round(10 * scale); y < Math.round(30 * scale); y++) {
    for (let x = Math.round(8 * scale); x < Math.round(40 * scale); x++) {
      if (y >= 0 && y < n && x >= 0 && x < n) a[y * n + x] = 0.82;
    }
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (Math.hypot(x - 44 * scale, y - 42 * scale) < 13 * scale) {
        a[y * n + x] = 0.55;
      }
      if (y > 38 * scale && y < 58 * scale && x > 6 * scale && x < 26 * scale) {
        a[y * n + x] = 0.5 + 0.45 * Math.sin((2 * Math.PI * 6 * x) / n);
      }
    }
  }
  return a;
}

function dftRows(re: Float64Array, im: Float64Array, n: number, fwdSign: number): ComplexGrid {
  const { cosT, sinT } = getTables(n);
  const oRe = new Float64Array(n * n);
  const oIm = new Float64Array(n * n);
  for (let y = 0; y < n; y++) {
    const base = y * n;
    for (let k = 0; k < n; k++) {
      let sr = 0;
      let si = 0;
      for (let j = 0; j < n; j++) {
        const c = cosT[k * n + j];
        const s = fwdSign * sinT[k * n + j];
        const ar = re[base + j];
        const ai = im[base + j];
        sr += ar * c - ai * s;
        si += ar * s + ai * c;
      }
      oRe[base + k] = sr;
      oIm[base + k] = si;
    }
  }
  return { n, re: oRe, im: oIm };
}

function dftCols(re: Float64Array, im: Float64Array, n: number, fwdSign: number): ComplexGrid {
  const { cosT, sinT } = getTables(n);
  const oRe = new Float64Array(n * n);
  const oIm = new Float64Array(n * n);
  for (let x = 0; x < n; x++) {
    for (let k = 0; k < n; k++) {
      let sr = 0;
      let si = 0;
      for (let j = 0; j < n; j++) {
        const c = cosT[k * n + j];
        const s = fwdSign * sinT[k * n + j];
        const ar = re[j * n + x];
        const ai = im[j * n + x];
        sr += ar * c - ai * s;
        si += ar * s + ai * c;
      }
      oRe[k * n + x] = sr;
      oIm[k * n + x] = si;
    }
  }
  return { n, re: oRe, im: oIm };
}

/** Forward separable 2D DFT. */
export function fft2(re: Float64Array, im: Float64Array = new Float64Array(re.length), n: number = Math.round(Math.sqrt(re.length))): ComplexGrid {
  const r = dftRows(re, im, n, -1);
  return dftCols(r.re, r.im, n, -1);
}

/** Inverse separable 2D DFT returning real spatial part. */
export function ifft2(grid: ComplexGrid): Float64Array {
  const { n, re, im } = grid;
  const r = dftRows(re, im, n, +1);
  const c = dftCols(r.re, r.im, n, +1);
  const out = new Float64Array(n * n);
  const norm = 1 / (n * n);
  for (let i = 0; i < out.length; i++) out[i] = c.re[i] * norm;
  return out;
}

/** Magnitude array and total spectral energy ∑|F(u,v)|². */
export function spectrumMagnitude(grid: ComplexGrid): { mag: Float64Array; totalEnergy: number } {
  const mag = new Float64Array(grid.re.length);
  let totalEnergy = 0;
  for (let i = 0; i < mag.length; i++) {
    const m = Math.hypot(grid.re[i], grid.im[i]);
    mag[i] = m;
    totalEnergy += m * m;
  }
  return { mag, totalEnergy };
}

/** Radial frequency distance from DC (0, 0) with wraparound. */
export function radialFreq(u: number, v: number, n: number = FOURIER_N): number {
  const du = Math.min(u, n - u);
  const dv = Math.min(v, n - v);
  return Math.hypot(du, dv);
}

/** Apply a binary keep-mask in frequency domain and inverse-transform. */
export function applySpectralMask(
  grid: ComplexGrid,
  mag: Float64Array,
  totalEnergy: number,
  keep: Uint8Array,
): SpectralResult {
  const re = new Float64Array(grid.re.length);
  const im = new Float64Array(grid.im.length);
  let energyKept = 0;
  let keptCount = 0;
  for (let i = 0; i < keep.length; i++) {
    if (keep[i]) {
      re[i] = grid.re[i];
      im[i] = grid.im[i];
      energyKept += mag[i] * mag[i];
      keptCount++;
    }
  }
  const recon = ifft2({ n: grid.n, re, im });
  return { recon, keep, energyKept, totalEnergy, keptCount };
}

/** Keep top keepPct% of coefficients by magnitude and reconstruct. */
export function reconstructTopK(
  grid: ComplexGrid,
  mag: Float64Array,
  totalEnergy: number,
  keepPct: number,
): SpectralResult {
  const total = grid.n * grid.n;
  const k = Math.max(1, Math.round((keepPct / 100) * total));
  const sorted = Array.from(mag).sort((a, b) => b - a);
  const thresh = sorted[Math.min(k, sorted.length) - 1];
  const keep = new Uint8Array(total);
  for (let i = 0; i < total; i++) keep[i] = mag[i] >= thresh ? 1 : 0;
  return applySpectralMask(grid, mag, totalEnergy, keep);
}

/** Apply an ideal low-pass, high-pass, or band-pass radial mask. */
export function filterRadial(
  grid: ComplexGrid,
  mag: Float64Array,
  totalEnergy: number,
  filter: SpectralFilterKind,
  radius: number,
): SpectralResult {
  const { n } = grid;
  const keep = new Uint8Array(n * n);
  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      const r = radialFreq(u, v, n);
      let on = false;
      if (filter === 'low') on = r <= radius;
      else if (filter === 'high') on = r >= radius;
      else on = r >= radius * 0.5 && r <= radius;
      keep[v * n + u] = on ? 1 : 0;
    }
  }
  return applySpectralMask(grid, mag, totalEnergy, keep);
}
