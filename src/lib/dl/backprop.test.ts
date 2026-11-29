import { describe, it, expect } from 'vitest';
import { INIT_TINY_WEIGHTS, runBackpropPass, stepTinyNet, type TinyWeights } from './backprop';

describe('Backpropagation (gradient checking & GD)', () => {
  it('matches finite-difference gradient check across all 9 parameters', () => {
    const x1 = 1.0;
    const x2 = -0.5;
    const y: 0 | 1 = 1;
    const eps = 1e-6;
    const g = runBackpropPass(INIT_TINY_WEIGHTS, x1, x2, y);

    const pairs: [keyof TinyWeights, number][] = [
      ['w11', g.dw11],
      ['w12', g.dw12],
      ['w21', g.dw21],
      ['w22', g.dw22],
      ['b1', g.db1],
      ['b2', g.db2],
      ['v1', g.dv1],
      ['v2', g.dv2],
      ['c', g.dc],
    ];

    for (const [k, analytic] of pairs) {
      const plus = { ...INIT_TINY_WEIGHTS, [k]: INIT_TINY_WEIGHTS[k] + eps };
      const minus = { ...INIT_TINY_WEIGHTS, [k]: INIT_TINY_WEIGHTS[k] - eps };
      const numeric =
        (runBackpropPass(plus, x1, x2, y).L - runBackpropPass(minus, x1, x2, y).L) /
        (2 * eps);
      expect(analytic).toBeCloseTo(numeric, 6);
    }
  });

  it('reduces loss monotonically over gradient-descent steps', () => {
    let w = INIT_TINY_WEIGHTS;
    let prevL = runBackpropPass(w, 1.0, -0.5, 1).L;
    for (let i = 0; i < 8; i++) {
      w = stepTinyNet(w, 1.0, -0.5, 1, 0.8);
      const nextL = runBackpropPass(w, 1.0, -0.5, 1).L;
      expect(nextL).toBeLessThan(prevL);
      prevL = nextL;
    }
    expect(prevL).toBeLessThan(0.05);
  });
});
