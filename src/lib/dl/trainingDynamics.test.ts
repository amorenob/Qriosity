import { describe, it, expect } from 'vitest';
import {
  propagateInitVariance,
  recommendFineTuneCut,
  trainableParamsM,
  RESNET50_TOTAL_M,
} from './trainingDynamics';

describe('Initialization variance & fine-tuning strategy', () => {
  it('preserves activation scale with He+ReLU while collapsing with small init and exploding with large init', () => {
    const small = propagateInitVariance('small', 'relu', 14, 64);
    const he = propagateInitVariance('he', 'relu', 14, 64);
    const large = propagateInitVariance('large', 'relu', 14, 64);

    expect(small[14]).toBeLessThan(0.01);
    expect(he[14]).toBeGreaterThan(0.3);
    expect(he[14]).toBeLessThan(3.0);
    expect(large[14]).toBeGreaterThan(10);
  });

  it('recommends freezing more of the backbone for small datasets and thawing for large ones', () => {
    expect(recommendFineTuneCut(400).cut).toBe(5);
    expect(recommendFineTuneCut(3000).cut).toBe(4);
    expect(recommendFineTuneCut(30000).cut).toBe(3);
    expect(recommendFineTuneCut(250000).cut).toBe(0);

    const headOnly = trainableParamsM({ head: true });
    expect(headOnly).toBeCloseTo(0.2, 4);
    expect(headOnly / RESNET50_TOTAL_M).toBeLessThan(0.02);
  });
});
