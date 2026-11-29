import { describe, it, expect } from 'vitest';
import {
  fitSimilarity,
  applySimilarity,
  makeSyntheticMatches,
  runRansac,
  ransacIterations,
  trueTransform,
} from './matching';

describe('Feature matching & RANSAC', () => {
  it('computes classic RANSAC iteration counts accurately (p=0.99, w=0.5, n=4 => 72)', () => {
    expect(ransacIterations(0.99, 0.5, 4)).toBe(72);
    expect(ransacIterations(0.99, 0.5, 2)).toBe(17);
  });

  it('recovers an exact 2D similarity transform from two noise-free pairs', () => {
    const p1: [number, number] = [40, 50];
    const p2: [number, number] = [200, 140];
    const p3: [number, number] = [110, 90];
    const q1 = trueTransform(p1);
    const q2 = trueTransform(p2);
    const q3 = trueTransform(p3);

    const T = fitSimilarity(p1, q1, p2, q2);
    expect(T).not.toBeNull();
    const mapped = applySimilarity(T!, p3);
    expect(mapped[0]).toBeCloseTo(q3[0], 6);
    expect(mapped[1]).toBeCloseTo(q3[1], 6);
  });

  it('separates true inliers from planted outliers with RANSAC', () => {
    const all = makeSyntheticMatches(2026, 24);
    const candidates = all.map((m, idx) => ({ m, idx }));
    const res = runRansac(candidates, 7, 250);
    const trueInlierCount = all.filter((m) => !m.outlier).length;
    const foundTrueInliers = res.inliers.filter((idx) => !all[idx].outlier).length;

    expect(res.inliers.length).toBeGreaterThanOrEqual(trueInlierCount - 2);
    expect(foundTrueInliers).toBeGreaterThanOrEqual(trueInlierCount - 2);
  });
});
