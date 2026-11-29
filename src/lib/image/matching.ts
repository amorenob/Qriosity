/* ============================================================
   Feature matching, Lowe's ratio test, 2D similarity fitting,
   and RANSAC robust consensus estimation.
   ============================================================ */

export type Point2 = [number, number];

export interface FeatureMatch {
  a: Point2;
  b: Point2;
  outlier: boolean;
  ratio: number;
}

export interface SimilarityTransform {
  a: number;
  b: number;
  tx: number;
  ty: number;
}

export interface RansacResult {
  inliers: number[];
  iters: number;
  transform: SimilarityTransform | null;
}

export const MATCH_PANEL_W = 270;
export const MATCH_PANEL_H = 200;
export const TRUE_THETA = 0.21;
export const TRUE_SCALE = 0.9;
export const TRUE_TX = 16;
export const TRUE_TY = 10;
export const INLIER_TOL = 7;

function makePrng(seed: number) {
  let s = seed & 0x7fffffff;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/** Ground-truth similarity transform from panel A to panel B. */
export function trueTransform(p: Point2): Point2 {
  const cx = MATCH_PANEL_W / 2;
  const cy = MATCH_PANEL_H / 2;
  const x = p[0] - cx;
  const y = p[1] - cy;
  return [
    cx + TRUE_SCALE * (Math.cos(TRUE_THETA) * x - Math.sin(TRUE_THETA) * y) + TRUE_TX,
    cy + TRUE_SCALE * (Math.sin(TRUE_THETA) * x + Math.cos(TRUE_THETA) * y) + TRUE_TY,
  ];
}

/** Generate 24 synthetic keypoint matches (~34% planted outliers) with Lowe ratios. */
export function makeSyntheticMatches(seed: number = 2026, count: number = 24): FeatureMatch[] {
  const rnd = makePrng(seed);
  const ms: FeatureMatch[] = [];
  for (let i = 0; i < count; i++) {
    const a: Point2 = [18 + rnd() * (MATCH_PANEL_W - 36), 18 + rnd() * (MATCH_PANEL_H - 36)];
    const t = trueTransform(a);
    const outlier = rnd() < 0.34;
    const rawB: Point2 = outlier
      ? [18 + rnd() * (MATCH_PANEL_W - 36), 18 + rnd() * (MATCH_PANEL_H - 36)]
      : [t[0] + (rnd() - 0.5) * 3.5, t[1] + (rnd() - 0.5) * 3.5];
    const ratio = outlier ? 0.62 + rnd() * 0.36 : 0.42 + rnd() * 0.38;
    ms.push({
      a,
      b: [
        Math.min(MATCH_PANEL_W - 6, Math.max(6, rawB[0])),
        Math.min(MATCH_PANEL_H - 6, Math.max(6, rawB[1])),
      ],
      outlier,
      ratio,
    });
  }
  return ms;
}

/** Fit 2D similarity transform from two point correspondences. */
export function fitSimilarity(
  p1: Point2,
  q1: Point2,
  p2: Point2,
  q2: Point2,
): SimilarityTransform | null {
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const ex = q2[0] - q1[0];
  const ey = q2[1] - q1[1];
  const d2 = dx * dx + dy * dy;
  if (d2 < 1e-9) return null;
  const a = (ex * dx + ey * dy) / d2;
  const b = (ey * dx - ex * dy) / d2;
  const tx = q1[0] - (a * p1[0] - b * p1[1]);
  const ty = q1[1] - (b * p1[0] + a * p1[1]);
  return { a, b, tx, ty };
}

/** Apply a 2D similarity transform to a point. */
export function applySimilarity(t: SimilarityTransform, p: Point2): Point2 {
  return [t.a * p[0] - t.b * p[1] + t.tx, t.b * p[0] + t.a * p[1] + t.ty];
}

/** Run deterministic seeded RANSAC over indexed candidate matches. */
export function runRansac(
  candidates: { m: FeatureMatch; idx: number }[],
  seed: number = 42,
  iters: number = 250,
  tol: number = INLIER_TOL,
): RansacResult {
  if (candidates.length < 2) {
    return { inliers: [], iters: 0, transform: null };
  }
  const rnd = makePrng(seed);
  let bestInliers: number[] = [];
  let bestTransform: SimilarityTransform | null = null;

  for (let it = 0; it < iters; it++) {
    const i = Math.floor(rnd() * candidates.length);
    let j = Math.floor(rnd() * candidates.length);
    if (j === i) j = (j + 1) % candidates.length;
    const T = fitSimilarity(
      candidates[i].m.a,
      candidates[i].m.b,
      candidates[j].m.a,
      candidates[j].m.b,
    );
    if (!T) continue;
    const inl: number[] = [];
    for (const { m, idx } of candidates) {
      const p = applySimilarity(T, m.a);
      if (Math.hypot(p[0] - m.b[0], p[1] - m.b[1]) < tol) {
        inl.push(idx);
      }
    }
    if (inl.length > bestInliers.length) {
      bestInliers = inl;
      bestTransform = T;
    }
  }
  return { inliers: bestInliers, iters, transform: bestTransform };
}

/** Required RANSAC iterations k = ceil(log(1 - p) / log(1 - w^n)). */
export function ransacIterations(p: number, w: number, n: number): number {
  return Math.ceil(Math.log(1 - p) / Math.log(1 - Math.pow(w, n)));
}
