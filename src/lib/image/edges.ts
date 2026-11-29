/* ============================================================
   Canny edge detection pipeline & Harris corner response.
   Pure math — zero DOM / Canvas / React dependencies.
   ============================================================ */

export const CANNY_N = 120;

export type CannyStage = 0 | 1 | 2 | 3 | 4;

export interface SobelResult {
  mag: Float32Array;
  dir: Float32Array;
  gx: Float32Array;
  gy: Float32Array;
}

export interface HysteresisCounts {
  strong: number;
  linked: number;
  rejected: number;
}

function makePrng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/** Synthetic N×N noisy landscape scene: sky ramp, rolling ground, mountain, sun, pole. */
export function makeCannyScene(n: number = CANNY_N, seed: number = 31): Float32Array {
  const img = new Float32Array(n * n);
  const rnd = makePrng(seed);
  const scale = n / 120;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let v = 0.55 + 0.25 * (1 - y / n);
      if (y > 78 * scale + 18 * scale * Math.sin((x / scale) * 0.05)) v = 0.30;
      if (y > 110 * scale - x * 0.55 && x < 70 * scale && y > 40 * scale) v = 0.18;
      if (Math.hypot(x - 88 * scale, y - 30 * scale) < 13 * scale) v = 0.92;
      if (x >= Math.round(95 * scale) && x <= Math.round(97 * scale) && y > 60 * scale) v = 0.10;
      v += (rnd() - 0.5) * 0.07;
      img[y * n + x] = Math.min(1, Math.max(0, v));
    }
  }
  return img;
}

/** Separable 5×5 Gaussian smoothing (kernel [2, 4, 5, 4, 2] / 17, σ ≈ 1.4). */
export function gaussianSmooth5(img: Float32Array, n: number = CANNY_N): Float32Array {
  const k = [2, 4, 5, 4, 2];
  const tmp = new Float32Array(n * n);
  const out = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let acc = 0;
      let w = 0;
      for (let d = -2; d <= 2; d++) {
        const nx = Math.min(n - 1, Math.max(0, x + d));
        acc += k[d + 2] * img[y * n + nx];
        w += k[d + 2];
      }
      tmp[y * n + x] = acc / w;
    }
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let acc = 0;
      let w = 0;
      for (let d = -2; d <= 2; d++) {
        const ny = Math.min(n - 1, Math.max(0, y + d));
        acc += k[d + 2] * tmp[ny * n + x];
        w += k[d + 2];
      }
      out[y * n + x] = acc / w;
    }
  }
  return out;
}

/** 3×3 Sobel gradients returning normalized magnitude [0, 1] and orientation (radians). */
export function sobelGradients(img: Float32Array, n: number = CANNY_N): SobelResult {
  const mag = new Float32Array(n * n);
  const dir = new Float32Array(n * n);
  const gxArr = new Float32Array(n * n);
  const gyArr = new Float32Array(n * n);
  let max = 1e-9;
  const at = (x: number, y: number) =>
    img[Math.min(n - 1, Math.max(0, y)) * n + Math.min(n - 1, Math.max(0, x))];

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const gx =
        -at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1) +
        at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1);
      const gy =
        -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1) +
        at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1);
      const m = Math.hypot(gx, gy);
      const idx = y * n + x;
      gxArr[idx] = gx;
      gyArr[idx] = gy;
      mag[idx] = m;
      dir[idx] = Math.atan2(gy, gx);
      if (m > max) max = m;
    }
  }
  for (let i = 0; i < mag.length; i++) mag[i] /= max;
  return { mag, dir, gx: gxArr, gy: gyArr };
}

/** Non-maximum suppression along quantized 4-orientation gradient direction. */
export function nonMaxSuppression(mag: Float32Array, dir: Float32Array, n: number = CANNY_N): Float32Array {
  const out = new Float32Array(n * n);
  for (let y = 1; y < n - 1; y++) {
    for (let x = 1; x < n - 1; x++) {
      const m = mag[y * n + x];
      if (m === 0) continue;
      let a = dir[y * n + x] * (180 / Math.PI);
      if (a < 0) a += 180;
      let dx = 1;
      let dy = 0;
      if (a >= 22.5 && a < 67.5) {
        dx = 1;
        dy = 1;
      } else if (a >= 67.5 && a < 112.5) {
        dx = 0;
        dy = 1;
      } else if (a >= 112.5 && a < 157.5) {
        dx = -1;
        dy = 1;
      }
      if (m >= mag[(y + dy) * n + (x + dx)] && m >= mag[(y - dy) * n + (x - dx)]) {
        out[y * n + x] = m;
      }
    }
  }
  return out;
}

/** Double-threshold hysteresis: 0 = none, 1 = weak (rejected), 2 = weak (linked), 3 = strong. */
export function hysteresisLink(
  thin: Float32Array,
  tLow: number,
  tHigh: number,
  n: number = CANNY_N,
): Uint8Array {
  const low = Math.min(tLow, tHigh);
  const cls = new Uint8Array(n * n);
  const stack: number[] = [];
  for (let i = 0; i < thin.length; i++) {
    if (thin[i] >= tHigh) {
      cls[i] = 3;
      stack.push(i);
    } else if (thin[i] >= low) {
      cls[i] = 1;
    }
  }
  while (stack.length > 0) {
    const i = stack.pop()!;
    const x = i % n;
    const y = (i / n) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        const j = ny * n + nx;
        if (cls[j] === 1) {
          cls[j] = 2;
          stack.push(j);
        }
      }
    }
  }
  return cls;
}

export function countHysteresis(cls: Uint8Array): HysteresisCounts {
  let strong = 0;
  let linked = 0;
  let rejected = 0;
  for (let i = 0; i < cls.length; i++) {
    if (cls[i] === 3) strong++;
    else if (cls[i] === 2) linked++;
    else if (cls[i] === 1) rejected++;
  }
  return { strong, linked, rejected };
}

/** Harris corner score R = det(M) − k·trace(M)² from structure tensor eigenvalues λ₁, λ₂. */
export function harrisResponse(lambda1: number, lambda2: number, k: number = 0.05): number {
  const det = lambda1 * lambda2;
  const trace = lambda1 + lambda2;
  return det - k * trace * trace;
}
