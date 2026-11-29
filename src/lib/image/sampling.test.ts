import { describe, expect, it } from 'vitest';
import {
  catmullRom,
  CHIRP_MAX_FREQ,
  chirpSignal,
  createIconSource,
  ICON_SRC,
  nyquistLimit,
  sampleChirpGrid,
  upscaleRgba,
} from './sampling';

describe('Nyquist sampling and 2D interpolation', () => {
  it('verifies Shannon-Nyquist condition f_s > 2 * f_max', () => {
    // Source: Shannon (1949)
    expect(nyquistLimit(120)).toBeGreaterThan(CHIRP_MAX_FREQ);
    expect(nyquistLimit(40)).toBeLessThan(CHIRP_MAX_FREQ);
    expect(chirpSignal(0, 0)).toBeCloseTo(1, 6);
  });

  it('pre-filter attenuates high-frequency variance at low sampling rates', () => {
    const raw = sampleChirpGrid(32, false);
    const filtered = sampleChirpGrid(32, true);
    // Corner pixel lies in high-frequency region: box prefilter smooths it toward mid-gray (~128)
    const variance = (arr: Uint8ClampedArray) => {
      const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
      return arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length;
    };
    expect(variance(filtered)).toBeLessThan(variance(raw));
  });

  it('interpolates endpoints exactly with Catmull-Rom and preserves flat fields across methods', () => {
    expect(catmullRom(10, 20, 40, 50, 0)).toBeCloseTo(20, 6);
    expect(catmullRom(10, 20, 40, 50, 1)).toBeCloseTo(40, 6);

    const src = createIconSource();
    const out = upscaleRgba(src, ICON_SRC, 4, 'bicubic');
    expect(out.length).toBe(ICON_SRC * 4 * ICON_SRC * 4 * 4);
    // Corner background pixel remains BG [243, 241, 234]
    expect([out[0], out[1], out[2]]).toEqual([243, 241, 234]);
  });
});
