import { describe, expect, it } from 'vitest';
import {
  anscombeTransform,
  createCalibrationPatch,
  noiseVariance,
  simulateNoisyPatch,
  snrDb,
  snrLinear,
} from './noise';

describe('Poisson-Gaussian sensor noise model', () => {
  it('follows sqrt(lambda) shot-noise scaling: 4x photons doubles SNR (+6.02 dB)', () => {
    // Source: Nakamura (ed.), Image Sensors and Signal Processing for Digital Still Cameras;
    // Foi et al., IEEE TIP 2008.
    // With zero read noise: SNR = sqrt(lambda).
    expect(snrLinear(100, 0)).toBeCloseTo(10, 6);
    expect(snrDb(100, 0)).toBeCloseTo(20, 4);

    // Quadruple light: 400 photons -> SNR = 20 (+6.0206 dB)
    expect(snrLinear(400, 0)).toBeCloseTo(20, 6);
    expect(snrDb(400, 0) - snrDb(100, 0)).toBeCloseTo(6.0206, 3);
  });

  it('captures the read-noise floor in low light', () => {
    // At lambda = 4 photons and sigma_r = 5 e-, variance = 4 + 25 = 29
    expect(noiseVariance(4, 5)).toBeCloseTo(29, 6);
    expect(snrLinear(4, 5)).toBeCloseTo(4 / Math.sqrt(29), 6);
  });

  it('computes the Anscombe variance-stabilizing transform', () => {
    expect(anscombeTransform(0)).toBeCloseTo(2 * Math.sqrt(0.375), 6);
    expect(anscombeTransform(100)).toBeCloseTo(2 * Math.sqrt(100.375), 6);
  });

  it('produces deterministic noisy patches whose noise decreases with higher photon count', () => {
    const patch = createCalibrationPatch(48, 36);
    const lowA = simulateNoisyPatch(patch, 15, 3, 42);
    const lowB = simulateNoisyPatch(patch, 15, 3, 42);
    const high = simulateNoisyPatch(patch, 600, 3, 42);

    // Deterministic for same seed
    expect(lowA[100]).toBe(lowB[100]);

    // Higher photon count has smaller RMSE against ground truth
    const rmse = (a: Float32Array, b: Float32Array) => {
      let s = 0;
      for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
      return Math.sqrt(s / a.length);
    };
    expect(rmse(patch, high)).toBeLessThan(rmse(patch, lowA));
  });
});
