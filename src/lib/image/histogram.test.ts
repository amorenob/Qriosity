import { describe, expect, it } from 'vitest';
import {
  applyLut,
  buildEqualizationLut,
  buildToneLut,
  computeHistogram,
  countUsedLevels,
  createMistyValley,
} from './histogram';

describe('point operations and histogram equalization', () => {
  it('identity tone LUT leaves pixels unchanged and contrast stretches range', () => {
    const id = buildToneLut(0, 1, 1);
    expect(id[0]).toBe(0);
    expect(id[128]).toBe(128);
    expect(id[255]).toBe(255);

    const hi = buildToneLut(0, 2, 1);
    expect(hi[64]).toBe(0);
    expect(hi[192]).toBe(255);
  });

  it('equalizes the low-contrast valley across the full 0..255 dynamic range (Gonzalez & Woods ch. 3)', () => {
    const base = createMistyValley();
    const minBefore = Math.min(...base);
    const maxBefore = Math.max(...base);
    expect(minBefore).toBeGreaterThanOrEqual(80);
    expect(maxBefore).toBeLessThanOrEqual(175);

    const eqLut = buildEqualizationLut(base);
    const out = applyLut(base, eqLut);
    expect(Math.max(...out) - Math.min(...out)).toBeGreaterThan(240);
    expect(computeHistogram(out, 64).reduce((a, b) => a + b, 0)).toBe(base.length);
    // Point-wise remapping cannot invent more unique levels than exist in the input
    expect(countUsedLevels(out)).toBeGreaterThanOrEqual(30);
    expect(countUsedLevels(out)).toBeLessThanOrEqual(countUsedLevels(base));
  });
});
