import { describe, it, expect } from 'vitest';
import {
  makeNeuronPoints,
  evalNeuron,
  stepNeuron,
  makeMlpDataset,
  initMlp,
  trainMlpStep,
  evalMlpAccuracy,
  fcVsConvParams,
} from './neurons';

describe('Neurons, MLP training, and FC vs Conv parameters', () => {
  it('trains a single logistic neuron to >90% accuracy on separable blobs', () => {
    const pts = makeNeuronPoints(42);
    let w1 = 0.4;
    let w2 = -0.8;
    let b = 0.6;
    const before = evalNeuron(pts, w1, w2, b);
    for (let i = 0; i < 80; i++) {
      const next = stepNeuron(pts, w1, w2, b, 0.6);
      w1 = next.w1;
      w2 = next.w2;
      b = next.b;
    }
    const after = evalNeuron(pts, w1, w2, b);
    expect(after.loss).toBeLessThan(before.loss);
    expect(after.acc).toBeGreaterThan(90);
  });

  it('trains a 2-layer MLP to solve non-linear XOR', () => {
    const data = makeMlpDataset('xor');
    const net = initMlp(1, 4, 17);
    let loss = Infinity;
    for (let ep = 0; ep < 300; ep++) {
      loss = trainMlpStep(net, 'tanh', data, 1.5);
    }
    const acc = evalMlpAccuracy(net, 'tanh', data);
    expect(loss).toBeLessThan(0.2);
    expect(acc).toBeGreaterThan(92);
  });

  it('computes FC vs 3×3 Conv parameter counts accurately', () => {
    const r64 = fcVsConvParams(64);
    expect(r64.convParams).toBe(10);
    expect(r64.fcParams).toBe(4096 * 4096 + 4096);
    expect(r64.ratio).toBeGreaterThan(1e6);
  });
});
