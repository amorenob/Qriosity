import { describe, it, expect } from 'vitest';
import {
  fft2,
  ifft2,
  makeFourierImage,
  spectrumMagnitude,
  reconstructTopK,
  filterRadial,
} from './fourier';

describe('2D Fourier transform and spectral filtering', () => {
  it('round-trips an image exactly (ifft2(fft2(f)) ≈ f)', () => {
    const n = 16;
    const img = makeFourierImage('shapes', n);
    const F = fft2(img, new Float64Array(n * n), n);
    const recon = ifft2(F);
    let maxErr = 0;
    for (let i = 0; i < img.length; i++) {
      maxErr = Math.max(maxErr, Math.abs(img[i] - recon[i]));
    }
    expect(maxErr).toBeLessThan(1e-10);
  });

  it('satisfies Parseval energy conservation and DC = sum(image)', () => {
    const n = 16;
    const img = makeFourierImage('circle', n);
    let spatialSum = 0;
    let spatialEnergy = 0;
    for (let i = 0; i < img.length; i++) {
      spatialSum += img[i];
      spatialEnergy += img[i] * img[i];
    }
    const F = fft2(img, new Float64Array(n * n), n);
    const { totalEnergy } = spectrumMagnitude(F);

    expect(F.re[0]).toBeCloseTo(spatialSum, 8);
    expect(Math.abs(F.im[0])).toBeLessThan(1e-10);
    expect(totalEnergy / (n * n)).toBeCloseTo(spatialEnergy, 8);
  });

  it('captures high energy with small top-k percentage and drops DC on high-pass', () => {
    const n = 16;
    const img = makeFourierImage('shapes', n);
    const F = fft2(img, new Float64Array(n * n), n);
    const { mag, totalEnergy } = spectrumMagnitude(F);

    const k5 = reconstructTopK(F, mag, totalEnergy, 5);
    const k25 = reconstructTopK(F, mag, totalEnergy, 25);
    expect(k5.energyKept).toBeGreaterThan(0.5 * totalEnergy);
    expect(k25.energyKept).toBeGreaterThanOrEqual(k5.energyKept);

    const low = filterRadial(F, mag, totalEnergy, 'low', 4);
    const high = filterRadial(F, mag, totalEnergy, 'high', 4);
    expect(low.keep[0]).toBe(1);
    expect(high.keep[0]).toBe(0);
  });
});
