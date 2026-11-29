/* ============================================================
   Single neuron, 2D multi-layer perceptron (MLP), and FC vs Conv
   parameter counting. Pure TS — zero DOM / React dependencies.
   ============================================================ */

export type Point2Label = { x: number; y: number; label: 0 | 1 };
export type MlpDatasetKind = 'blobs' | 'circle' | 'xor' | 'spiral';
export type MlpActivation = 'tanh' | 'relu';

export interface MlpNet {
  Ws: number[][][];
  bs: number[][];
}

export const DATA_RANGE = 3;

function makePrng(seed: number) {
  let s = seed & 0x7fffffff;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

/** Two slightly overlapping 2D Gaussian blobs for single-neuron playground. */
export function makeNeuronPoints(seed: number = 42): Point2Label[] {
  const rnd = makePrng(seed);
  const gauss = () => rnd() + rnd() + rnd() + rnd() - 2;
  const pts: Point2Label[] = [];
  for (let i = 0; i < 30; i++) {
    pts.push({ x: -1.1 + gauss() * 0.85, y: -0.9 + gauss() * 0.85, label: 0 });
  }
  for (let i = 0; i < 30; i++) {
    pts.push({ x: 1.1 + gauss() * 0.85, y: 1.0 + gauss() * 0.85, label: 1 });
  }
  return pts.map((p) => ({
    ...p,
    x: Math.max(-DATA_RANGE, Math.min(DATA_RANGE, p.x)),
    y: Math.max(-DATA_RANGE, Math.min(DATA_RANGE, p.y)),
  }));
}

/** Evaluate single logistic neuron accuracy (%) and binary cross-entropy loss. */
export function evalNeuron(
  pts: Point2Label[],
  w1: number,
  w2: number,
  b: number,
): { acc: number; loss: number; misclassified: number } {
  let ok = 0;
  let loss = 0;
  for (const p of pts) {
    const q = sigmoid(w1 * p.x + w2 * p.y + b);
    if ((q > 0.5 ? 1 : 0) === p.label) ok++;
    loss += -(p.label * Math.log(q + 1e-9) + (1 - p.label) * Math.log(1 - q + 1e-9));
  }
  return {
    acc: (ok / pts.length) * 100,
    loss: loss / pts.length,
    misclassified: pts.length - ok,
  };
}

/** Perform one full-batch logistic regression gradient step. */
export function stepNeuron(
  pts: Point2Label[],
  w1: number,
  w2: number,
  b: number,
  lr: number = 0.6,
): { w1: number; w2: number; b: number; gradNorm: number } {
  let g1 = 0;
  let g2 = 0;
  let gb = 0;
  for (const p of pts) {
    const err = sigmoid(w1 * p.x + w2 * p.y + b) - p.label;
    g1 += err * p.x;
    g2 += err * p.y;
    gb += err;
  }
  const n = pts.length;
  const step = lr / n;
  return {
    w1: w1 - step * g1,
    w2: w2 - step * g2,
    b: b - step * gb,
    gradNorm: Math.hypot(g1, g2, gb) / n,
  };
}

/** Generate toy 2D classification datasets (blobs, circle, xor, spiral). */
export function makeMlpDataset(kind: MlpDatasetKind): Point2Label[] {
  const rnd = makePrng(kind.length * 1000 + 7);
  const gauss = () => rnd() + rnd() + rnd() + rnd() - 2;
  const pts: Point2Label[] = [];
  if (kind === 'blobs') {
    for (let i = 0; i < 50; i++) pts.push({ x: -1.2 + gauss() * 0.8, y: -1.0 + gauss() * 0.8, label: 0 });
    for (let i = 0; i < 50; i++) pts.push({ x: 1.2 + gauss() * 0.8, y: 1.0 + gauss() * 0.8, label: 1 });
  } else if (kind === 'circle') {
    for (let i = 0; i < 50; i++) {
      const a = rnd() * Math.PI * 2;
      const r = rnd() * 0.9;
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, label: 1 });
    }
    for (let i = 0; i < 50; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 1.6 + rnd() * 0.8;
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, label: 0 });
    }
  } else if (kind === 'xor') {
    for (let i = 0; i < 100; i++) {
      const x = (rnd() * 2 - 1) * 2.4;
      const y = (rnd() * 2 - 1) * 2.4;
      if (Math.abs(x) < 0.25 || Math.abs(y) < 0.25) continue;
      pts.push({ x: x + gauss() * 0.1, y: y + gauss() * 0.1, label: x * y > 0 ? 1 : 0 });
    }
  } else {
    for (let arm = 0; arm < 2; arm++) {
      for (let i = 0; i < 50; i++) {
        const t = (i / 50) * 2.4 * Math.PI + arm * Math.PI;
        const r = 0.25 + (i / 50) * 2.2;
        pts.push({
          x: Math.cos(t) * r + gauss() * 0.12,
          y: Math.sin(t) * r + gauss() * 0.12,
          label: arm as 0 | 1,
        });
      }
    }
  }
  return pts.map((p) => ({
    ...p,
    x: Math.max(-DATA_RANGE, Math.min(DATA_RANGE, p.x)),
    y: Math.max(-DATA_RANGE, Math.min(DATA_RANGE, p.y)),
  }));
}

export function initMlp(layers: number, units: number, seed: number): MlpNet {
  const rnd = makePrng(seed);
  const sizes = [2, ...Array(layers).fill(units), 1];
  const Ws: number[][][] = [];
  const bs: number[][] = [];
  for (let l = 0; l < sizes.length - 1; l++) {
    const fanIn = sizes[l];
    const scale = Math.sqrt(2 / fanIn);
    Ws.push(
      Array.from({ length: sizes[l + 1] }, () =>
        Array.from({ length: fanIn }, () => (rnd() * 2 - 1) * scale),
      ),
    );
    bs.push(Array.from({ length: sizes[l + 1] }, () => 0));
  }
  return { Ws, bs };
}

export function countMlpParams(layers: number, units: number): number {
  const sizes = [2, ...Array(layers).fill(units), 1];
  let n = 0;
  for (let l = 0; l < sizes.length - 1; l++) {
    n += sizes[l] * sizes[l + 1] + sizes[l + 1];
  }
  return n;
}

const actForward = (a: MlpActivation, z: number) => (a === 'tanh' ? Math.tanh(z) : Math.max(0, z));
const actGrad = (a: MlpActivation, z: number, h: number) =>
  a === 'tanh' ? 1 - h * h : z > 0 ? 1 : 0;

export function forwardMlp(net: MlpNet, act: MlpActivation, x: number, y: number) {
  const zs: number[][] = [];
  const hs: number[][] = [[x, y]];
  const L = net.Ws.length;
  for (let l = 0; l < L; l++) {
    const inp = hs[l];
    const z = net.Ws[l].map((row, j) =>
      row.reduce((acc, w, i) => acc + w * inp[i], net.bs[l][j]),
    );
    zs.push(z);
    hs.push(l === L - 1 ? [sigmoid(z[0])] : z.map((v) => actForward(act, v)));
  }
  return { zs, hs, out: hs[L][0] };
}

/** One full-batch GD step on BCE loss; mutates net in place, returns mean loss. */
export function trainMlpStep(
  net: MlpNet,
  act: MlpActivation,
  data: Point2Label[],
  lr: number,
): number {
  const L = net.Ws.length;
  const gW = net.Ws.map((m) => m.map((r) => r.map(() => 0)));
  const gB = net.bs.map((v) => v.map(() => 0));
  let loss = 0;
  for (const p of data) {
    const { zs, hs, out } = forwardMlp(net, act, p.x, p.y);
    loss += -(p.label * Math.log(out + 1e-9) + (1 - p.label) * Math.log(1 - out + 1e-9));
    let delta = [out - p.label];
    for (let l = L - 1; l >= 0; l--) {
      const inp = hs[l];
      for (let j = 0; j < delta.length; j++) {
        gB[l][j] += delta[j];
        for (let i = 0; i < inp.length; i++) gW[l][j][i] += delta[j] * inp[i];
      }
      if (l > 0) {
        const newDelta = new Array(inp.length).fill(0);
        for (let i = 0; i < inp.length; i++) {
          let acc = 0;
          for (let j = 0; j < delta.length; j++) acc += net.Ws[l][j][i] * delta[j];
          newDelta[i] = acc * actGrad(act, zs[l - 1][i], hs[l][i]);
        }
        delta = newDelta;
      }
    }
  }
  const n = data.length;
  for (let l = 0; l < L; l++) {
    for (let j = 0; j < net.Ws[l].length; j++) {
      net.bs[l][j] -= (lr / n) * gB[l][j];
      for (let i = 0; i < net.Ws[l][j].length; i++) {
        net.Ws[l][j][i] -= (lr / n) * gW[l][j][i];
      }
    }
  }
  return loss / n;
}

export function evalMlpAccuracy(net: MlpNet, act: MlpActivation, data: Point2Label[]): number {
  let ok = 0;
  for (const p of data) {
    if ((forwardMlp(net, act, p.x, p.y).out > 0.5 ? 1 : 0) === p.label) ok++;
  }
  return (ok / data.length) * 100;
}

/** Parameter count comparison: dense (H×W → H×W) vs 3×3 single-channel conv. */
export function fcVsConvParams(res: number, kernelSize: number = 3): {
  fcParams: number;
  convParams: number;
  ratio: number;
} {
  const n = res * res;
  const fcParams = n * n + n;
  const convParams = kernelSize * kernelSize + 1;
  return { fcParams, convParams, ratio: fcParams / convParams };
}
