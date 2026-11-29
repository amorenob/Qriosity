import { describe, it, expect } from 'vitest';
import { computeSvd, energyCaptured, makeSvdBaseImage } from './svd';

describe('SVD low-rank approximation', () => {
  it('recovers exact singular values for a known 2×2 matrix', () => {
    // Diagonal matrix [[3, 0], [0, 5]] rotated or direct has singular values 5, 3
    const A = new Float64Array([3, 0, 0, 5]);
    const svd = computeSvd(A, 2);
    expect(svd.sigma[0]).toBeCloseTo(5, 6);
    expect(svd.sigma[1]).toBeCloseTo(3, 6);
    expect(svd.cum[1][0]).toBeCloseTo(3, 6);
    expect(svd.cum[1][3]).toBeCloseTo(5, 6);
  });

  it('reconstructs a rank-1 matrix exactly at k = 1', () => {
    // Outer product [1, 2, 3]^T * [4, 5, 6]
    const u = [1, 2, 3];
    const v = [4, 5, 6];
    const A = new Float64Array(9);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) A[i * 3 + j] = u[i] * v[j];
    }
    const svd = computeSvd(A, 3);
    expect(energyCaptured(svd.sigma, 1)).toBeCloseTo(1, 6);
    for (let i = 0; i < 9; i++) {
      expect(svd.cum[0][i]).toBeCloseTo(A[i], 5);
    }
  });

  it('reconstructs the synthetic image at full rank and captures >95% energy by k=6', () => {
    const n = 24;
    const img = makeSvdBaseImage(n);
    const svd = computeSvd(img, n);
    expect(energyCaptured(svd.sigma, 6)).toBeGreaterThan(0.95);
    let maxErr = 0;
    const full = svd.cum[n - 1];
    for (let i = 0; i < img.length; i++) {
      maxErr = Math.max(maxErr, Math.abs(img[i] - full[i]));
    }
    expect(maxErr).toBeLessThan(1e-5);
  });
});
