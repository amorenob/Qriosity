/* ============================================================
   Sampling, Nyquist aliasing, and 2D resampling kernels (pure).
   References:
   - Shannon, "Communication in the Presence of Noise" (1949).
   - Szeliski, Computer Vision (2nd ed., 2022), §3.5.
   ============================================================ */

export type InterpMethod = 'nearest' | 'bilinear' | 'bicubic';

export const CHIRP_MAX_FREQ = 52;

/** Continuous radial chirp signal in [0, 1] for normalized coords (x, y) in [-1, 1]. */
export function chirpSignal(x: number, y: number): number {
  const r = Math.hypot(x, y);
  return 0.5 + 0.5 * Math.cos(2 * Math.PI * 26 * r * r);
}

/** Nyquist frequency (cycles across width) for a sampling rate of `rate` samples/side. */
export function nyquistLimit(rate: number): number {
  return rate / 2;
}

/** Sample the radial chirp on an N x N grid, with optional 4x4 box anti-aliasing pre-filter. */
export function sampleChirpGrid(rate: number, prefilter: boolean): Uint8ClampedArray {
  const N = Math.max(4, Math.round(rate));
  const out = new Uint8ClampedArray(N * N);
  const half = prefilter ? 1 / N : 0;
  const ss = prefilter ? 4 : 1;

  for (let sy = 0; sy < N; sy++) {
    for (let sx = 0; sx < N; sx++) {
      const cx = ((sx + 0.5) / N) * 2 - 1;
      const cy = ((sy + 0.5) / N) * 2 - 1;
      let acc = 0;
      for (let jy = 0; jy < ss; jy++) {
        for (let jx = 0; jx < ss; jx++) {
          const ox = ss === 1 ? 0 : (jx / (ss - 1) - 0.5) * 2 * half;
          const oy = ss === 1 ? 0 : (jy / (ss - 1) - 0.5) * 2 * half;
          acc += chirpSignal(cx + ox, cy + oy);
        }
      }
      out[sy * N + sx] = Math.round((acc / (ss * ss)) * 255);
    }
  }
  return out;
}

/** 1D Catmull-Rom cubic interpolation for parameter t in [0, 1]. */
export function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  return (
    p1 +
    0.5 *
      t *
      (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)))
  );
}

export const ICON_SRC = 12;

/** 12x12 synthetic RGB diamond icon for comparing upscaling kernels. */
export function createIconSource(): Uint8ClampedArray {
  const px = new Uint8ClampedArray(ICON_SRC * ICON_SRC * 4);
  const set = (r: number, c: number, col: [number, number, number]) => {
    const i = (r * ICON_SRC + c) * 4;
    px[i] = col[0];
    px[i + 1] = col[1];
    px[i + 2] = col[2];
    px[i + 3] = 255;
  };
  const BG: [number, number, number] = [243, 241, 234];
  const A: [number, number, number] = [79, 70, 229];
  const B: [number, number, number] = [13, 148, 136];
  const C: [number, number, number] = [225, 122, 64];

  for (let r = 0; r < ICON_SRC; r++) {
    for (let c = 0; c < ICON_SRC; c++) {
      set(r, c, BG);
      if (Math.abs(r - 5.5) + Math.abs(c - 5.5) <= 4) set(r, c, A);
      if (Math.abs(r - 5.5) + Math.abs(c - 5.5) <= 1.5) set(r, c, B);
    }
  }
  set(8, 3, C);
  set(9, 4, C);
  set(2, 8, C);
  set(3, 9, C);
  return px;
}

/** Upscale an RGBA source image by integer `scale` using nearest, bilinear, or bicubic. */
export function upscaleRgba(
  src: Uint8ClampedArray,
  srcSize: number,
  scale: number,
  method: InterpMethod,
): Uint8ClampedArray {
  const outSize = srcSize * scale;
  const out = new Uint8ClampedArray(outSize * outSize * 4);

  const sample = (r: number, c: number, ch: number) => {
    const rr = Math.max(0, Math.min(srcSize - 1, r));
    const cc = Math.max(0, Math.min(srcSize - 1, c));
    return src[(rr * srcSize + cc) * 4 + ch];
  };

  for (let y = 0; y < outSize; y++) {
    const sy = (y + 0.5) / scale - 0.5;
    const r0 = Math.floor(sy);
    const ty = sy - r0;
    for (let x = 0; x < outSize; x++) {
      const sx = (x + 0.5) / scale - 0.5;
      const c0 = Math.floor(sx);
      const tx = sx - c0;
      const o = (y * outSize + x) * 4;

      for (let ch = 0; ch < 3; ch++) {
        let v = 0;
        if (method === 'nearest') {
          v = sample(Math.round(sy), Math.round(sx), ch);
        } else if (method === 'bilinear') {
          const top = sample(r0, c0, ch) * (1 - tx) + sample(r0, c0 + 1, ch) * tx;
          const bot = sample(r0 + 1, c0, ch) * (1 - tx) + sample(r0 + 1, c0 + 1, ch) * tx;
          v = top * (1 - ty) + bot * ty;
        } else {
          const col0 = catmullRom(sample(r0 - 1, c0 - 1, ch), sample(r0 - 1, c0, ch), sample(r0 - 1, c0 + 1, ch), sample(r0 - 1, c0 + 2, ch), tx);
          const col1 = catmullRom(sample(r0, c0 - 1, ch), sample(r0, c0, ch), sample(r0, c0 + 1, ch), sample(r0, c0 + 2, ch), tx);
          const col2 = catmullRom(sample(r0 + 1, c0 - 1, ch), sample(r0 + 1, c0, ch), sample(r0 + 1, c0 + 1, ch), sample(r0 + 1, c0 + 2, ch), tx);
          const col3 = catmullRom(sample(r0 + 2, c0 - 1, ch), sample(r0 + 2, c0, ch), sample(r0 + 2, c0 + 1, ch), sample(r0 + 2, c0 + 2, ch), tx);
          v = catmullRom(col0, col1, col2, col3, ty);
        }
        out[o + ch] = Math.max(0, Math.min(255, Math.round(v)));
      }
      out[o + 3] = 255;
    }
  }
  return out;
}
