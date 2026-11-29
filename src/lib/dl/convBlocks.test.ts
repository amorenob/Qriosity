import { describe, it, expect } from 'vitest';
import {
  makePoolingMap,
  pool2d,
  separableConvCost,
  computeRfTable,
  RF_PRESETS,
} from './convBlocks';

describe('Convolutional building blocks', () => {
  it('computes 2×2 stride-2 max and average pooling accurately', () => {
    const m = makePoolingMap();
    const maxP = pool2d(m, 'max', 2, 2);
    const avgP = pool2d(m, 'avg', 2, 2);
    expect(maxP.length).toBe(3);
    expect(maxP[0][0]).toBe(8);
    expect(maxP[1][1]).toBe(9);
    expect(avgP[1][1]).toBeLessThan(maxP[1][1]);
  });

  it('matches theoretical MobileNet separable conv savings factor', () => {
    const c = separableConvCost(128, 128, 3, 56);
    expect(c.ratio).toBeCloseTo(c.theoretical, 6);
    expect(c.ratio).toBeGreaterThan(8);
    expect(c.pwMacs).toBeGreaterThan(c.dwMacs);
  });

  it('matches known receptive field stacks (five 3×3 => 11, strided => 31)', () => {
    const conv3 = RF_PRESETS[0];
    const conv3s2 = RF_PRESETS[1];
    const plain = computeRfTable([conv3, conv3, conv3, conv3, conv3]);
    expect(plain[plain.length - 1].r).toBe(11);
    expect(plain[plain.length - 1].j).toBe(1);

    const strided = computeRfTable([conv3s2, conv3s2, conv3, conv3, conv3]);
    expect(strided[strided.length - 1].r).toBe(31);
    expect(strided[strided.length - 1].j).toBe(4);
  });
});
