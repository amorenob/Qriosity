import { describe, it, expect } from 'vitest';
import { ACTIVATIONS, gradientFlowProfile, softmax, entropyBits } from './activations';

describe('Activation functions, gradient flow, and softmax', () => {
  it('matches finite-difference derivatives for smooth activations', () => {
    const eps = 1e-5;
    for (const key of ['sigmoid', 'tanh', 'elu', 'gelu', 'silu'] as const) {
      const { f, df } = ACTIVATIONS[key];
      for (const x of [-2, -0.5, 0.5, 2]) {
        const num = (f(x + eps) - f(x - eps)) / (2 * eps);
        expect(df(x)).toBeCloseTo(num, 2);
      }
    }
    expect(ACTIVATIONS.sigmoid.df(0)).toBeCloseTo(0.25, 6);
    expect(ACTIVATIONS.relu.df(1)).toBe(1);
    expect(ACTIVATIONS.relu.df(-1)).toBe(0);
  });

  it('shows sigmoid vanishing gradients far stronger than ReLU at depth 12', () => {
    const sigProf = gradientFlowProfile('sigmoid', 12);
    const reluProf = gradientFlowProfile('relu', 12);
    expect(sigProf[0]).toBeLessThan(1e-4);
    expect(reluProf[0]).toBeGreaterThan(sigProf[0] * 100);
  });

  it('computes shift-invariant softmax and temperature entropy scaling', () => {
    const base = softmax([2, 1, 0, -1], 1);
    const shifted = softmax([12, 11, 10, 9], 1);
    expect(base.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 8);
    base.forEach((p, i) => expect(p).toBeCloseTo(shifted[i], 8));

    const sharp = softmax([2, 1, 0, -1], 0.2);
    const flat = softmax([2, 1, 0, -1], 5);
    expect(entropyBits(sharp)).toBeLessThan(entropyBits(base));
    expect(entropyBits(flat)).toBeGreaterThan(entropyBits(base));
  });
});
