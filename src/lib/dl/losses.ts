/* ============================================================
   Loss functions: cross-entropy & focal loss, robust regression
   (L2, L1, Huber) fits, and IoU / GIoU / DIoU box overlap losses.
   ============================================================ */

export type RegressionLossKind = 'l2' | 'l1' | 'huber';

export interface Box2D {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface IoUMetrics {
  iou: number;
  giou: number;
  diou: number;
  enclose: Box2D;
}

/** Cross-entropy loss −log(p) for true-class probability p ∈ (0, 1]. */
export function crossEntropy(p: number): number {
  return -Math.log(Math.max(p, 1e-6));
}

/** Focal loss −(1 − p)^γ log(p). Reduces to cross-entropy at γ = 0. */
export function focalLoss(p: number, gamma: number): number {
  return Math.pow(1 - p, gamma) * crossEntropy(p);
}

function makePrng(seed: number) {
  let s = seed & 0x7fffffff;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/** Fixed 12-point inlier trend around y = 0.55x + 0.15. */
export function makeRegressionInliers(seed: number = 77): [number, number][] {
  const rnd = makePrng(seed);
  return Array.from({ length: 12 }, (_, i) => {
    const x = -1.9 + (i / 11) * 3.5 + (rnd() - 0.5) * 0.18;
    const y = 0.55 * x + 0.15 + (rnd() - 0.5) * 0.34;
    return [x, y] as [number, number];
  });
}

export function regressionGrad(kind: RegressionLossKind, residual: number, delta: number = 0.4): number {
  if (kind === 'l2') return 2 * residual;
  if (kind === 'l1') return Math.sign(residual);
  return Math.abs(residual) <= delta ? 2 * residual : 2 * delta * Math.sign(residual);
}

/** Fit y = a·x + b by full-batch GD under L2, L1, or Huber loss. */
export function fitLinearRegression(
  points: [number, number][],
  kind: RegressionLossKind,
  delta: number = 0.4,
): { a: number; b: number } {
  let a = 0;
  let b = 0;
  const n = points.length;
  for (let it = 0; it < 600; it++) {
    let ga = 0;
    let gb = 0;
    for (const [x, y] of points) {
      const g = regressionGrad(kind, a * x + b - y, delta);
      ga += g * x;
      gb += g;
    }
    a -= (0.05 * ga) / n;
    b -= (0.05 * gb) / n;
  }
  return { a, b };
}

/** Compute IoU, GIoU, DIoU, and minimal enclosing box for two 2D boxes. */
export function boxIoUMetrics(a: Box2D, b: Box2D): IoUMetrics {
  const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const inter = ix * iy;
  const union = a.w * a.h + b.w * b.h - inter;
  const iou = union > 0 ? inter / union : 0;

  const cx1 = Math.min(a.x, b.x);
  const cy1 = Math.min(a.y, b.y);
  const cx2 = Math.max(a.x + a.w, b.x + b.w);
  const cy2 = Math.max(a.y + a.h, b.y + b.h);
  const cArea = (cx2 - cx1) * (cy2 - cy1);
  const giou = cArea > 0 ? iou - (cArea - union) / cArea : 0;

  const dx = a.x + a.w / 2 - (b.x + b.w / 2);
  const dy = a.y + a.h / 2 - (b.y + b.h / 2);
  const diag2 = (cx2 - cx1) ** 2 + (cy2 - cy1) ** 2;
  const diou = diag2 > 0 ? iou - (dx * dx + dy * dy) / diag2 : 0;

  return {
    iou,
    giou,
    diou,
    enclose: { x: cx1, y: cy1, w: cx2 - cx1, h: cy2 - cy1 },
  };
}
