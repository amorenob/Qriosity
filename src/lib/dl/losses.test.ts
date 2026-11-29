import { describe, it, expect } from 'vitest';
import {
  crossEntropy,
  focalLoss,
  makeRegressionInliers,
  fitLinearRegression,
  boxIoUMetrics,
} from './losses';

describe('Loss functions (focal, robust regression, IoU family)', () => {
  it('reduces focal loss to CE at γ=0 and discounts easy examples at γ=2', () => {
    expect(focalLoss(0.9, 0)).toBeCloseTo(crossEntropy(0.9), 8);
    const ratio = focalLoss(0.9, 2) / crossEntropy(0.9);
    expect(ratio).toBeCloseTo(0.01, 6);
  });

  it('shows L1 and Huber resist an extreme outlier far better than L2', () => {
    const base = makeRegressionInliers(77);
    const withOutlier: [number, number][] = [...base, [1.5, -2.0]];
    const clean = fitLinearRegression(base, 'l2');
    const l2 = fitLinearRegression(withOutlier, 'l2');
    const l1 = fitLinearRegression(withOutlier, 'l1');
    const huber = fitLinearRegression(withOutlier, 'huber');

    expect(Math.abs(l1.a - clean.a)).toBeLessThan(Math.abs(l2.a - clean.a));
    expect(Math.abs(huber.a - clean.a)).toBeLessThan(Math.abs(l2.a - clean.a));
  });

  it('gives IoU=1 for identical boxes and non-zero GIoU/DIoU gradient for disjoint boxes', () => {
    const gt = { x: 100, y: 100, w: 100, h: 100 };
    const exact = boxIoUMetrics(gt, gt);
    expect(exact.iou).toBeCloseTo(1, 8);
    expect(exact.giou).toBeCloseTo(1, 8);
    expect(exact.diou).toBeCloseTo(1, 8);

    const near = boxIoUMetrics({ x: 220, y: 100, w: 100, h: 100 }, gt);
    const far = boxIoUMetrics({ x: 400, y: 100, w: 100, h: 100 }, gt);
    expect(near.iou).toBe(0);
    expect(far.iou).toBe(0);
    expect(near.giou).toBeGreaterThan(far.giou);
    expect(near.diou).toBeGreaterThan(far.diou);
  });
});
