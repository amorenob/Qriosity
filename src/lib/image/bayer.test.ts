import { describe, expect, it } from 'vitest';
import {
  bayerChannel,
  bayerChannelCounts,
  createTruthScene,
  demosaic,
  meanAbsoluteError255,
  sampleBayer,
} from './bayer';

describe('RGGB Bayer mosaic and demosaicing', () => {
  it('allocates exactly 50% green, 25% red, and 25% blue (Bayer US Patent 3,971,065)', () => {
    // Source: B. E. Bayer, "Color imaging array", US Patent 3,971,065 (1976).
    const counts = bayerChannelCounts(36);
    expect(counts.total).toBe(1296);
    expect(counts.g).toBe(648);
    expect(counts.r).toBe(324);
    expect(counts.b).toBe(324);

    // Check top-left 2x2 RGGB tile
    expect(bayerChannel(0, 0)).toBe(0); // R
    expect(bayerChannel(1, 0)).toBe(1); // G
    expect(bayerChannel(0, 1)).toBe(1); // G
    expect(bayerChannel(1, 1)).toBe(2); // B
  });

  it('reconstructs a constant-color field with zero error', () => {
    const size = 8;
    const flat = new Float32Array(size * size * 3);
    for (let p = 0; p < size * size; p++) {
      flat[p * 3] = 0.7;
      flat[p * 3 + 1] = 0.4;
      flat[p * 3 + 2] = 0.2;
    }
    const raw = sampleBayer(flat, size);
    expect(meanAbsoluteError255(flat, demosaic(raw, size, 'nearest'))).toBeCloseTo(0, 6);
    expect(meanAbsoluteError255(flat, demosaic(raw, size, 'bilinear'))).toBeCloseTo(0, 6);
  });

  it('produces lower reconstruction error with bilinear than nearest on the synthetic scene', () => {
    const size = 36;
    const truth = createTruthScene(size);
    const raw = sampleBayer(truth, size);
    const maeNearest = meanAbsoluteError255(truth, demosaic(raw, size, 'nearest'));
    const maeBilinear = meanAbsoluteError255(truth, demosaic(raw, size, 'bilinear'));

    expect(maeNearest).toBeGreaterThan(0);
    expect(maeBilinear).toBeGreaterThan(0);
    expect(maeBilinear).toBeLessThan(maeNearest);
  });
});
