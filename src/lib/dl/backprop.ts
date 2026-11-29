/* ============================================================
   2→2→1 computation graph forward pass, reverse-mode autodiff
   (backpropagation), and gradient descent update.
   ============================================================ */

export interface TinyWeights {
  w11: number;
  w12: number;
  w21: number;
  w22: number;
  b1: number;
  b2: number;
  v1: number;
  v2: number;
  c: number;
}

export const INIT_TINY_WEIGHTS: TinyWeights = {
  w11: 0.9,
  w12: -0.6,
  w21: -0.4,
  w22: 0.8,
  b1: 0.1,
  b2: -0.2,
  v1: 1.1,
  v2: -0.9,
  c: 0.05,
};

export interface BackpropPass {
  z1: number;
  z2: number;
  h1: number;
  h2: number;
  zo: number;
  p: number;
  L: number;
  dzo: number;
  dv1: number;
  dv2: number;
  dc: number;
  dh1: number;
  dh2: number;
  dz1: number;
  dz2: number;
  dw11: number;
  dw12: number;
  db1: number;
  dw21: number;
  dw22: number;
  db2: number;
  dx1: number;
  dx2: number;
}

const sig = (x: number) => 1 / (1 + Math.exp(-x));

/** Forward + reverse-mode backward pass through 2→2→1 (tanh hidden, sigmoid output, BCE). */
export function runBackpropPass(
  w: TinyWeights,
  x1: number,
  x2: number,
  y: 0 | 1,
): BackpropPass {
  const z1 = w.w11 * x1 + w.w12 * x2 + w.b1;
  const z2 = w.w21 * x1 + w.w22 * x2 + w.b2;
  const h1 = Math.tanh(z1);
  const h2 = Math.tanh(z2);
  const zo = w.v1 * h1 + w.v2 * h2 + w.c;
  const p = sig(zo);
  const L = -(y * Math.log(p + 1e-12) + (1 - y) * Math.log(1 - p + 1e-12));

  const dzo = p - y;
  const dv1 = dzo * h1;
  const dv2 = dzo * h2;
  const dc = dzo;
  const dh1 = dzo * w.v1;
  const dh2 = dzo * w.v2;
  const dz1 = dh1 * (1 - h1 * h1);
  const dz2 = dh2 * (1 - h2 * h2);
  const dw11 = dz1 * x1;
  const dw12 = dz1 * x2;
  const db1 = dz1;
  const dw21 = dz2 * x1;
  const dw22 = dz2 * x2;
  const db2 = dz2;
  const dx1 = dz1 * w.w11 + dz2 * w.w21;
  const dx2 = dz1 * w.w12 + dz2 * w.w22;

  return {
    z1, z2, h1, h2, zo, p, L,
    dzo, dv1, dv2, dc, dh1, dh2, dz1, dz2,
    dw11, dw12, db1, dw21, dw22, db2, dx1, dx2,
  };
}

/** One gradient-descent step on the tiny network. */
export function stepTinyNet(
  w: TinyWeights,
  x1: number,
  x2: number,
  y: 0 | 1,
  lr: number = 0.8,
): TinyWeights {
  const g = runBackpropPass(w, x1, x2, y);
  return {
    w11: w.w11 - lr * g.dw11,
    w12: w.w12 - lr * g.dw12,
    b1: w.b1 - lr * g.db1,
    w21: w.w21 - lr * g.dw21,
    w22: w.w22 - lr * g.dw22,
    b2: w.b2 - lr * g.db2,
    v1: w.v1 - lr * g.dv1,
    v2: w.v2 - lr * g.dv2,
    c: w.c - lr * g.dc,
  };
}
