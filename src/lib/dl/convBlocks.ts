/* ============================================================
   Convolutional building blocks: 2D pooling, depthwise-separable
   cost accounting, and receptive field arithmetic.
   ============================================================ */

export type PoolMode = 'max' | 'avg';

export interface ConvLayerSpec {
  name: string;
  k: number;
  s: number;
  d: number;
}

export interface RfRow {
  layer: ConvLayerSpec;
  r: number;
  j: number;
}

export const RF_PRESETS: ConvLayerSpec[] = [
  { name: 'conv 3×3', k: 3, s: 1, d: 1 },
  { name: 'conv 3×3 /2', k: 3, s: 2, d: 1 },
  { name: 'pool 2×2 /2', k: 2, s: 2, d: 1 },
  { name: 'conv 3×3 d2', k: 3, s: 1, d: 2 },
  { name: 'conv 5×5', k: 5, s: 1, d: 1 },
];

function makePrng(seed: number) {
  let s = seed & 0x7fffffff;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/** 6×6 synthetic feature map with an activation blob + mild background noise. */
export function makePoolingMap(n: number = 6, seed: number = 8): number[][] {
  const rnd = makePrng(seed);
  const m = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => Math.round(rnd() * 3)),
  );
  if (n >= 5) {
    m[1][1] = 8;
    m[1][2] = 6;
    m[2][1] = 5;
    m[2][2] = 9;
    m[4][4] = 7;
  }
  return m;
}

/** Shift a 2D map right by 1 pixel with zero padding on the left. */
export function shiftMapRight(m: number[][]): number[][] {
  return m.map((row) => [0, ...row.slice(0, row.length - 1)]);
}

/** 2D pooling with kernel k and stride s. */
export function pool2d(m: number[][], mode: PoolMode, k: number = 2, s: number = 2): number[][] {
  const n = m.length;
  const out = Math.floor((n - k) / s) + 1;
  return Array.from({ length: out }, (_, oy) =>
    Array.from({ length: out }, (_, ox) => {
      const vals: number[] = [];
      for (let dy = 0; dy < k; dy++) {
        for (let dx = 0; dx < k; dx++) vals.push(m[oy * s + dy][ox * s + dx]);
      }
      return mode === 'max'
        ? Math.max(...vals)
        : Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
    }),
  );
}

/** Compare standard k×k conv vs depthwise + 1×1 pointwise separable conv. */
export function separableConvCost(cin: number, cout: number, k: number, hw: number) {
  const stdParams = k * k * cin * cout;
  const stdMacs = stdParams * hw * hw;
  const dwParams = k * k * cin;
  const pwParams = cin * cout;
  const sepParams = dwParams + pwParams;
  const dwMacs = dwParams * hw * hw;
  const pwMacs = pwParams * hw * hw;
  const sepMacs = dwMacs + pwMacs;
  const ratio = stdMacs / sepMacs;
  const theoretical = 1 / (1 / cout + 1 / (k * k));
  return {
    stdParams,
    stdMacs,
    dwParams,
    pwParams,
    sepParams,
    dwMacs,
    pwMacs,
    sepMacs,
    ratio,
    theoretical,
  };
}

/** Receptive field recurrence: r_l = r_{l-1} + (k - 1)*d*j_{l-1}; j_l = j_{l-1}*s. */
export function computeRfTable(stack: ConvLayerSpec[]): RfRow[] {
  const rows: RfRow[] = [];
  let r = 1;
  let j = 1;
  for (const layer of stack) {
    r = r + (layer.k - 1) * layer.d * j;
    j = j * layer.s;
    rows.push({ layer, r, j });
  }
  return rows;
}
