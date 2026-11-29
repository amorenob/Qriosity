/* ============================================================
   Nonlinear edge-preserving filters (median, bilateral) and
   binary mathematical morphology (erode, dilate, open, close).
   References:
   - Serra, Image Analysis and Mathematical Morphology (1982).
   - Tomasi & Manduchi, Bilateral Filtering (1998).
   ============================================================ */

export type DenoiseNoiseKind = 'gaussian' | 'saltpepper';
export type MorphOp = 'original' | 'erode' | 'dilate' | 'open' | 'close';
export type StructuringElement = 'cross3' | 'square3' | 'square5';

export const DENOISE_N = 96;
export const MORPH_N = 56;

function lcg(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/** Synthetic test card: ramp, bright disc, dark square, and thin line. */
export function createEdgeTestCard(N = DENOISE_N): Float32Array {
  const img = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let v = 0.28 + 0.4 * (x / N);
      if (Math.hypot(x - 32, y - 34) < 19) v = 0.88;
      if (x > 56 && x < 88 && y > 52 && y < 84) v = 0.12;
      if (Math.abs(y - (14 + 0.25 * x)) < 1.2) v = 0.95;
      img[y * N + x] = v;
    }
  }
  return img;
}

/** Add deterministic Gaussian or salt-and-pepper noise to a [0, 1] image. */
export function corruptImage(
  img: Float32Array,
  kind: DenoiseNoiseKind,
  amount: number,
  seed = 99,
): Float32Array {
  const out = new Float32Array(img);
  const rnd = lcg(seed);
  if (kind === 'gaussian') {
    for (let i = 0; i < out.length; i++) {
      const g = (rnd() + rnd() + rnd() + rnd() - 2) / 2;
      out[i] = Math.min(1, Math.max(0, out[i] + g * amount));
    }
  } else {
    for (let i = 0; i < out.length; i++) {
      if (rnd() < amount * 0.45) out[i] = rnd() > 0.5 ? 1 : 0;
    }
  }
  return out;
}

/** Separable 5x5 Gaussian blur (sigma ~ 1.1). */
export function gaussianBlur5(img: Float32Array, N = DENOISE_N): Float32Array {
  const k = [1, 4, 7, 4, 1];
  const tmp = new Float32Array(N * N);
  const out = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let acc = 0;
      let wsum = 0;
      for (let d = -2; d <= 2; d++) {
        const nx = Math.min(N - 1, Math.max(0, x + d));
        acc += k[d + 2] * img[y * N + nx];
        wsum += k[d + 2];
      }
      tmp[y * N + x] = acc / wsum;
    }
  }
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let acc = 0;
      let wsum = 0;
      for (let d = -2; d <= 2; d++) {
        const ny = Math.min(N - 1, Math.max(0, y + d));
        acc += k[d + 2] * tmp[ny * N + x];
        wsum += k[d + 2];
      }
      out[y * N + x] = acc / wsum;
    }
  }
  return out;
}

/** 3x3 median rank filter. */
export function medianFilter3(img: Float32Array, N = DENOISE_N): Float32Array {
  const out = new Float32Array(N * N);
  const win = new Array<number>(9);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = Math.min(N - 1, Math.max(0, x + dx));
          const ny = Math.min(N - 1, Math.max(0, y + dy));
          win[n++] = img[ny * N + nx];
        }
      }
      win.sort((a, b) => a - b);
      out[y * N + x] = win[4];
    }
  }
  return out;
}

/** 7x7 bilateral edge-preserving filter (spatial sigma = 2, tunable range sigmaR). */
export function bilateralFilter7(img: Float32Array, sigmaR = 0.15, N = DENOISE_N): Float32Array {
  const out = new Float32Array(N * N);
  const R = 3;
  const s2 = 8;
  const spatial: number[][] = [];
  for (let dy = -R; dy <= R; dy++) {
    spatial[dy + R] = [];
    for (let dx = -R; dx <= R; dx++) {
      spatial[dy + R][dx + R] = Math.exp(-(dx * dx + dy * dy) / s2);
    }
  }
  const r2 = 2 * sigmaR * sigmaR;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const c = img[y * N + x];
      let acc = 0;
      let wsum = 0;
      for (let dy = -R; dy <= R; dy++) {
        for (let dx = -R; dx <= R; dx++) {
          const nx = Math.min(N - 1, Math.max(0, x + dx));
          const ny = Math.min(N - 1, Math.max(0, y + dy));
          const v = img[ny * N + nx];
          const w = spatial[dy + R][dx + R] * Math.exp(-((v - c) * (v - c)) / r2);
          acc += w * v;
          wsum += w;
        }
      }
      out[y * N + x] = acc / wsum;
    }
  }
  return out;
}

/** Root mean squared error scaled to 0..255. */
export function rmse255(a: Float32Array, b: Float32Array): number {
  let e = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    e += d * d;
  }
  return Math.sqrt(e / a.length) * 255;
}

/** Structuring element neighbor offsets. */
export function seOffsets(se: StructuringElement): [number, number][] {
  const out: [number, number][] = [];
  const r = se === 'square5' ? 2 : 1;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (se === 'cross3' && dx !== 0 && dy !== 0) continue;
      out.push([dx, dy]);
    }
  }
  return out;
}

/** Deterministic binary mask: overlapping discs + bar with exterior specks and interior holes. */
export function createNoisyBinaryMask(N = MORPH_N): Uint8Array {
  const img = new Uint8Array(N * N);
  const inside = (x: number, y: number) =>
    Math.hypot(x - 22, y - 26) < 12 ||
    Math.hypot(x - 35, y - 32) < 10 ||
    (x >= 18 && x <= 44 && y >= 38 && y <= 42);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (inside(x, y)) img[y * N + x] = 1;
    }
  }
  const rnd = lcg(13);
  for (let k = 0; k < 26; k++) {
    const x = 2 + Math.floor(rnd() * (N - 4));
    const y = 2 + Math.floor(rnd() * (N - 4));
    if (!inside(x, y)) {
      img[y * N + x] = 1;
      if (rnd() > 0.5) img[y * N + x + 1] = 1;
    }
  }
  for (let k = 0; k < 22; k++) {
    const x = 2 + Math.floor(rnd() * (N - 4));
    const y = 2 + Math.floor(rnd() * (N - 4));
    if (inside(x, y)) {
      img[y * N + x] = 0;
      if (rnd() > 0.4) img[y * N + Math.min(N - 1, x + 1)] = 0;
      if (rnd() > 0.6) img[Math.min(N - 1, y + 1) * N + x] = 0;
    }
  }
  return img;
}

export function erodeMask(img: Uint8Array, off: [number, number][], N = MORPH_N): Uint8Array {
  const out = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let v = 1;
      for (const [dx, dy] of off) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N || !img[ny * N + nx]) {
          v = 0;
          break;
        }
      }
      out[y * N + x] = v;
    }
  }
  return out;
}

export function dilateMask(img: Uint8Array, off: [number, number][], N = MORPH_N): Uint8Array {
  const out = new Uint8Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let v = 0;
      for (const [dx, dy] of off) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < N && ny < N && img[ny * N + nx]) {
          v = 1;
          break;
        }
      }
      out[y * N + x] = v;
    }
  }
  return out;
}

export function applyMorphOp(
  img: Uint8Array,
  op: MorphOp,
  se: StructuringElement,
  N = MORPH_N,
): Uint8Array {
  const off = seOffsets(se);
  switch (op) {
    case 'erode':
      return erodeMask(img, off, N);
    case 'dilate':
      return dilateMask(img, off, N);
    case 'open':
      return dilateMask(erodeMask(img, off, N), off, N);
    case 'close':
      return erodeMask(dilateMask(img, off, N), off, N);
    default:
      return img;
  }
}
