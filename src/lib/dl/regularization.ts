/* ============================================================
   Regularization & generalization: polynomial bias–variance
   least-squares fits and Bernoulli dropout masks.
   ============================================================ */

export type Pt2 = [number, number];

export const MAX_POLY_DEG = 9;
export const DROPOUT_LAYERS = [4, 8, 8, 3] as const;

function makePrng(seed: number) {
  let s = seed & 0x7fffffff;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/** Underlying smooth ground-truth curve on [0, 1]. */
export function biasVarTruth(x: number): number {
  return 0.5 + 0.36 * Math.sin(2.1 * Math.PI * x);
}

/** Generate paired noisy train/validation samples of biasVarTruth. */
export function makeBiasVarianceData(seed: number = 2024, n: number = 16): {
  train: Pt2[];
  val: Pt2[];
} {
  const rnd = makePrng(seed);
  const noise = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.105;
  const mk = (): Pt2[] =>
    Array.from({ length: n }, (_, i) => {
      const x = (i + 0.5) / n + (rnd() - 0.5) * 0.04;
      return [Math.min(1, Math.max(0, x)), biasVarTruth(x) + noise()] as Pt2;
    });
  return { train: mk(), val: mk() };
}

/** Least-squares polynomial fit of degree d via normal equations + tiny ridge. */
export function polyfit(pts: Pt2[], d: number): number[] {
  const n = d + 1;
  const A: number[][] = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  for (const [x, y] of pts) {
    const pow: number[] = [1];
    for (let k = 1; k < n; k++) pow.push(pow[k - 1] * x);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) A[i][j] += pow[i] * pow[j];
      A[i][n] += pow[i] * y;
    }
  }
  for (let i = 0; i < n; i++) A[i][i] += 1e-9;

  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
    }
    [A[col], A[piv]] = [A[piv], A[col]];
    for (let r = 0; r < n; r++) {
      if (r === col || Math.abs(A[col][col]) < 1e-15) continue;
      const f = A[r][col] / A[col][col];
      for (let c = col; c <= n; c++) A[r][c] -= f * A[col][c];
    }
  }
  return A.map((row, i) => row[n] / (Math.abs(row[i]) < 1e-15 ? 1 : row[i]));
}

export function evalPoly(coeffs: number[], x: number): number {
  let acc = 0;
  let p = 1;
  for (const ci of coeffs) {
    acc += ci * p;
    p *= x;
  }
  return acc;
}

export function polyRmse(coeffs: number[], pts: Pt2[]): number {
  return Math.sqrt(
    pts.reduce((a, [x, y]) => a + (evalPoly(coeffs, x) - y) ** 2, 0) / pts.length,
  );
}

/** Deterministic Bernoulli(1 − p) dropout mask on hidden layers only. */
export function sampleDropoutMask(
  layers: readonly number[],
  p: number,
  seed: number,
  training: boolean,
): boolean[][] {
  const rnd = makePrng(seed * 7919 + Math.round(p * 100));
  return layers.map((n, l) =>
    Array.from({ length: n }, () =>
      training && l > 0 && l < layers.length - 1 ? rnd() >= p : true,
    ),
  );
}
