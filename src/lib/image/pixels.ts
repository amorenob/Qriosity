/* ============================================================
   Digital image fundamentals: synthetic scene, Rec. 601 luminance,
   quantization, sRGB transfer, and channel extraction (pure).
   References:
   - Gonzalez & Woods, Digital Image Processing (4th ed., 2018), ch. 2.
   - IEC 61966-2-1:1999 (sRGB colour space).
   ============================================================ */

export type RGB = [r: number, g: number, b: number];

export const SCENE_W = 64;
export const SCENE_H = 48;

/** Rec. 601 luminance Y = 0.299 R + 0.587 G + 0.114 B (integer 0..255). */
export function rgbToLuma([r, g, b]: RGB): number {
  return Math.round(0.299 * r + 0.587 * g + 0.114 * b);
}

/** Quantize an 8-bit intensity (0..255) to `bits` bits (1..8) and rescale back to 0..255. */
export function quantize8(value: number, bits: number): number {
  const levels = Math.max(2, 1 << Math.max(1, Math.min(8, Math.round(bits))));
  const norm = Math.min(1, Math.max(0, value / 255));
  return Math.round((Math.round(norm * (levels - 1)) / (levels - 1)) * 255);
}

/** Decode sRGB encoded value [0, 1] to linear light [0, 1] (IEC 61966-2-1). */
export function srgbToLinear(vEnc: number): number {
  const v = Math.min(1, Math.max(0, vEnc));
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

/** Encode linear light [0, 1] to sRGB [0, 1] (IEC 61966-2-1). */
export function linearToSrgb(vLin: number): number {
  const v = Math.min(1, Math.max(0, vLin));
  return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
}

/** Deterministic 64x48 synthetic landscape (sky, warm horizon, sun, green rolling hills). */
export function renderLandscapeScene(): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(SCENE_W * SCENE_H * 3);
  const sunX = 46;
  const sunY = 14;
  const sunR = 6.5;
  const horizon = Math.round(SCENE_H * 0.62);

  for (let y = 0; y < SCENE_H; y++) {
    for (let x = 0; x < SCENE_W; x++) {
      let col: RGB;
      if (y < horizon) {
        const t = y / horizon;
        col = [
          Math.round(96 + t * 110),
          Math.round(146 + t * 90),
          Math.round(206 + t * 40),
        ];
        const glow = Math.max(0, 1 - (horizon - y) / 10);
        col = [
          Math.min(255, Math.round(col[0] + glow * 50)),
          Math.min(255, Math.round(col[1] + glow * 30)),
          col[2],
        ];
      } else {
        const wave = Math.sin((x / SCENE_W) * Math.PI * 2.2) * 3;
        const band = y > horizon + 11 + wave ? 1 : 0;
        col = band ? [58, 122, 60] : [96, 162, 82];
      }

      const d = Math.hypot(x - sunX, y - sunY);
      if (d < sunR) {
        col = [255, 232, 150];
      } else if (d < sunR + 4 && y < horizon) {
        const h = 1 - (d - sunR) / 4;
        col = [
          Math.min(255, Math.round(col[0] + h * 120)),
          Math.min(255, Math.round(col[1] + h * 90)),
          Math.min(255, Math.round(col[2] + h * 20)),
        ];
      }

      const i = (y * SCENE_W + x) * 3;
      buf[i] = col[0];
      buf[i + 1] = col[1];
      buf[i + 2] = col[2];
    }
  }
  return buf;
}

/** Sample a pixel from the packed RGB buffer with optional grayscale and bit-depth quantization. */
export function samplePixel(
  buf: Uint8ClampedArray,
  gx: number,
  gy: number,
  opts: { gray?: boolean; bits?: number } = {},
): RGB {
  const x = Math.max(0, Math.min(SCENE_W - 1, gx));
  const y = Math.max(0, Math.min(SCENE_H - 1, gy));
  const i = (y * SCENE_W + x) * 3;
  const bits = opts.bits ?? 8;
  const r = bits < 8 ? quantize8(buf[i], bits) : buf[i];
  const g = bits < 8 ? quantize8(buf[i + 1], bits) : buf[i + 1];
  const b = bits < 8 ? quantize8(buf[i + 2], bits) : buf[i + 2];
  if (!opts.gray) return [r, g, b];
  const yVal = rgbToLuma([r, g, b]);
  return [yVal, yVal, yVal];
}
