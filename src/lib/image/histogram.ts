/* ============================================================
   Point operations, lookup tables (LUTs), histograms & CDF equalization.
   References:
   - Gonzalez & Woods, Digital Image Processing (4th ed., 2018), ch. 3.
   - Otsu (1979), Porter & Duff (1984), Zuiderveld (1994).
   ============================================================ */

export const VALLEY_W = 168;
export const VALLEY_H = 120;

function lcg(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/** Deterministic low-contrast misty valley grayscale image squeezed into ~[88, 168]. */
export function createMistyValley(): Uint8Array {
  const img = new Uint8Array(VALLEY_W * VALLEY_H);
  const rnd = lcg(7);
  const ridge1 = (x: number) => 62 + 14 * Math.sin(x * 0.05) + 7 * Math.sin(x * 0.13 + 2);
  const ridge2 = (x: number) => 84 + 10 * Math.sin(x * 0.035 + 1) + 5 * Math.sin(x * 0.09);

  for (let y = 0; y < VALLEY_H; y++) {
    for (let x = 0; x < VALLEY_W; x++) {
      let v: number;
      const sun = Math.hypot(x - 124, y - 26);
      if (sun < 9) v = 0.95;
      else if (y < ridge1(x)) v = 0.62 + 0.25 * (1 - y / VALLEY_H) - Math.max(0, 0.12 - sun * 0.004);
      else if (y < ridge2(x)) v = 0.38 + 0.06 * Math.sin(x * 0.3 + y * 0.2);
      else v = 0.22 + 0.08 * (y / VALLEY_H) + 0.05 * Math.sin(x * 0.4) * Math.sin(y * 0.5);
      v += (rnd() - 0.5) * 0.03;
      img[y * VALLEY_W + x] = Math.round(88 + Math.min(1, Math.max(0, v)) * 80);
    }
  }
  return img;
}

/** Build a 256-entry brightness/contrast/gamma lookup table. */
export function buildToneLut(brightness: number, contrast: number, gamma: number): Uint8Array {
  const lut = new Uint8Array(256);
  for (let v = 0; v < 256; v++) {
    let x = (v / 255 - 0.5) * contrast + 0.5 + brightness / 255;
    x = Math.min(1, Math.max(0, x));
    lut[v] = Math.round(Math.pow(x, gamma) * 255);
  }
  return lut;
}

/** Build a 256-entry histogram-equalization LUT via the image's normalized CDF. */
export function buildEqualizationLut(px: Uint8Array): Uint8Array {
  const counts = new Uint32Array(256);
  for (let i = 0; i < px.length; i++) counts[px[i]]++;
  const lut = new Uint8Array(256);
  let cum = 0;
  for (let v = 0; v < 256; v++) {
    cum += counts[v];
    lut[v] = Math.round((cum / px.length) * 255);
  }
  return lut;
}

/** Apply a 256-entry LUT to every pixel in O(N). */
export function applyLut(px: Uint8Array, lut: Uint8Array): Uint8Array {
  const out = new Uint8Array(px.length);
  for (let i = 0; i < px.length; i++) out[i] = lut[px[i]];
  return out;
}

/** Compute a `bins`-bucket histogram of an 8-bit image. */
export function computeHistogram(px: Uint8Array, bins = 64): number[] {
  const h = new Array<number>(bins).fill(0);
  for (let i = 0; i < px.length; i++) {
    h[Math.min(bins - 1, Math.floor((px[i] / 256) * bins))]++;
  }
  return h;
}

/** Count how many distinct 0..255 intensity levels appear in `px`. */
export function countUsedLevels(px: Uint8Array): number {
  const seen = new Uint8Array(256);
  let count = 0;
  for (let i = 0; i < px.length; i++) {
    if (!seen[px[i]]) {
      seen[px[i]] = 1;
      count++;
    }
  }
  return count;
}
