import { describe, it, expect } from 'vitest';
import {
  makeBiasVarianceData,
  polyfit,
  polyRmse,
  sampleDropoutMask,
  DROPOUT_LAYERS,
} from './regularization';

describe('Regularization (bias–variance U-curve & dropout)', () => {
  it('reduces train error monotonically with degree while validation error bottoms at intermediate degree', () => {
    const data = makeBiasVarianceData(2024, 16);
    const errs = Array.from({ length: 10 }, (_, d) => {
      const c = polyfit(data.train, d);
      return { d, train: polyRmse(c, data.train), val: polyRmse(c, data.val) };
    });

    expect(errs[9].train).toBeLessThan(errs[3].train);
    expect(errs[3].train).toBeLessThan(errs[0].train);

    const best = errs.reduce((b, e) => (e.val < b.val ? e : b), errs[0]);
    expect(best.d).toBeGreaterThanOrEqual(2);
    expect(best.d).toBeLessThanOrEqual(6);
    expect(errs[9].val).toBeGreaterThan(best.val);
  });

  it('keeps input/output layers active in training and all units active in inference', () => {
    const trainMask = sampleDropoutMask(DROPOUT_LAYERS, 0.5, 1, true);
    expect(trainMask[0].every(Boolean)).toBe(true);
    expect(trainMask[3].every(Boolean)).toBe(true);
    const hiddenAlive = trainMask.slice(1, -1).flat().filter(Boolean).length;
    expect(hiddenAlive).toBeLessThan(16);

    const evalMask = sampleDropoutMask(DROPOUT_LAYERS, 0.5, 1, false);
    expect(evalMask.flat().every(Boolean)).toBe(true);
  });
});
