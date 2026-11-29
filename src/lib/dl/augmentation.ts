/* ============================================================
   Data augmentation transforms (seeded geometric/photometric
   parameters, separable box blur) and Mixup / CutMix label math.
   ============================================================ */

export type AugKind = 'flip' | 'crop' | 'rotate' | 'color' | 'blur' | 'noise';

export interface AugFlags {
  flip: boolean;
  crop: boolean;
  rotate: boolean;
  color: boolean;
  blur: boolean;
  noise: boolean;
}

export interface AugSampleParams {
  flip: boolean;
  angle: number;
  zoom: number;
  dxFrac: number;
  dyFrac: number;
  bright: number;
  contrast: number;
  cr: number;
  cg: number;
  cb: number;
}

function makePrng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/** Deterministic sampled parameters for one augmentation draw. */
export function sampleAugParams(flags: AugFlags, seed: number): AugSampleParams {
  const rnd = makePrng(seed * 2654435761);
  return {
    flip: flags.flip && rnd() < 0.6,
    angle: flags.rotate ? (rnd() * 2 - 1) * 0.32 : 0,
    zoom: flags.crop ? 1 + rnd() * 0.5 : 1,
    dxFrac: flags.crop ? (rnd() * 2 - 1) * 0.12 : 0,
    dyFrac: flags.crop ? (rnd() * 2 - 1) * 0.12 : 0,
    bright: flags.color ? (rnd() * 2 - 1) * 38 : 0,
    contrast: flags.color ? 0.78 + rnd() * 0.5 : 1,
    cr: flags.color ? 0.85 + rnd() * 0.3 : 1,
    cg: flags.color ? 0.85 + rnd() * 0.3 : 1,
    cb: flags.color ? 0.85 + rnd() * 0.3 : 1,
  };
}

/** Separable 2D box blur over an RGBA pixel buffer in place. */
export function boxBlurRgba(d: Uint8ClampedArray, w: number, h: number, r: number): void {
  if (r < 1) return;
  const tmp = new Uint8ClampedArray(d.length);
  const pass = (src: Uint8ClampedArray, dst: Uint8ClampedArray, horiz: boolean) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let cr = 0;
        let cg = 0;
        let cb = 0;
        let n = 0;
        for (let k = -r; k <= r; k++) {
          const xx = horiz ? Math.min(w - 1, Math.max(0, x + k)) : x;
          const yy = horiz ? y : Math.min(h - 1, Math.max(0, y + k));
          const i = (yy * w + xx) * 4;
          cr += src[i];
          cg += src[i + 1];
          cb += src[i + 2];
          n++;
        }
        const o = (y * w + x) * 4;
        dst[o] = cr / n;
        dst[o + 1] = cg / n;
        dst[o + 2] = cb / n;
        dst[o + 3] = 255;
      }
    }
  };
  pass(d, tmp, true);
  pass(tmp, d, false);
}

/** Compute CutMix square patch box for area fraction t ∈ [0, 1] on a size×size image. */
export function cutmixPatch(size: number, t: number): {
  x: number;
  y: number;
  side: number;
  areaFraction: number;
} {
  const clamped = Math.max(0, Math.min(1, t));
  const side = Math.sqrt(clamped) * size;
  const x = (size - side) * 0.62;
  const y = (size - side) * 0.5;
  return { x, y, side, areaFraction: (side * side) / (size * size) };
}

/** Soft mixed target label weights for Mixup / CutMix. */
export function mixSoftLabels(t: number): { lamA: number; lamB: number } {
  const lamB = Math.max(0, Math.min(1, t));
  return { lamA: 1 - lamB, lamB };
}
