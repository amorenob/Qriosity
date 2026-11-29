/* ============================================================
   Activation functions, derivatives, gradient flow through depth,
   and softmax with temperature + Shannon entropy.
   ============================================================ */

export type ActivationKey = 'sigmoid' | 'tanh' | 'relu' | 'leaky' | 'elu' | 'gelu' | 'silu';
export type FlowActivation = 'sigmoid' | 'tanh' | 'relu';

export interface ActivationSpec {
  key: ActivationKey;
  name: string;
  f: (x: number) => number;
  df: (x: number) => number;
  range: string;
  zeroCentered: string;
  note: string;
}

const phiApprox = (x: number) =>
  0.5 * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x * x * x)));

const sig = (x: number) => 1 / (1 + Math.exp(-x));

export const ACTIVATIONS: Record<ActivationKey, ActivationSpec> = {
  sigmoid: {
    key: 'sigmoid',
    name: 'Sigmoid',
    f: sig,
    df: (x) => sig(x) * (1 - sig(x)),
    range: '(0, 1)',
    zeroCentered: 'no',
    note: 'Saturates on both sides — gradient peaks at a measly 0.25 and dies beyond |x| ≈ 4. Banished to output layers.',
  },
  tanh: {
    key: 'tanh',
    name: 'tanh',
    f: Math.tanh,
    df: (x) => 1 - Math.tanh(x) ** 2,
    range: '(−1, 1)',
    zeroCentered: 'yes',
    note: 'Zero-centered sigmoid cousin; gradient peaks at 1 but still saturates both sides. The pre-ReLU default.',
  },
  relu: {
    key: 'relu',
    name: 'ReLU',
    f: (x) => Math.max(0, x),
    df: (x) => (x > 0 ? 1 : 0),
    range: '[0, ∞)',
    zeroCentered: 'no',
    note: 'Gradient is exactly 1 or exactly 0 — no shrinking through depth, but negative inputs are stone dead.',
  },
  leaky: {
    key: 'leaky',
    name: 'Leaky ReLU',
    f: (x) => (x > 0 ? x : 0.1 * x),
    df: (x) => (x > 0 ? 1 : 0.1),
    range: '(−∞, ∞)',
    zeroCentered: '~',
    note: 'A 0.1 slope keeps dead neurons on life support — the gradient never fully vanishes. (α here: 0.1.)',
  },
  elu: {
    key: 'elu',
    name: 'ELU',
    f: (x) => (x > 0 ? x : Math.exp(x) - 1),
    df: (x) => (x > 0 ? 1 : Math.exp(x)),
    range: '(−1, ∞)',
    zeroCentered: '~',
    note: 'Smooth negative tail saturating at −1; pushes mean activations toward zero, at the cost of an exp().',
  },
  gelu: {
    key: 'gelu',
    name: 'GELU',
    f: (x) => x * phiApprox(x),
    df: (x) => phiApprox(x) + (x * Math.exp((-x * x) / 2)) / Math.sqrt(2 * Math.PI),
    range: '≈(−0.17, ∞)',
    zeroCentered: '~',
    note: "x weighted by P(X ≤ x) — a smooth, probabilistic ReLU with a dip below zero. Transformers' default.",
  },
  silu: {
    key: 'silu',
    name: 'SiLU / Swish',
    f: (x) => x * sig(x),
    df: (x) => sig(x) + x * sig(x) * (1 - sig(x)),
    range: '≈(−0.28, ∞)',
    zeroCentered: '~',
    note: 'x·σ(x): self-gated, smooth, non-monotonic near −1.3. Found by architecture search; ships in YOLO & EfficientNet.',
  },
};

function makePrng(seed: number) {
  let s = seed & 0x7fffffff;
  return () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

/**
 * Mean |∂L/∂h| per layer (index 0 = input, index depth = output) for a depth-L
 * Xavier-initialized MLP of given width using identical weights across activations.
 */
export function gradientFlowProfile(
  act: FlowActivation,
  depth: number,
  width: number = 16,
  batch: number = 24,
  seed: number = 1234,
): number[] {
  const spec = ACTIVATIONS[act];
  const rnd = makePrng(seed);
  const lim = Math.sqrt(6 / (width + width));
  const Ws: number[][][] = Array.from({ length: depth }, () =>
    Array.from({ length: width }, () =>
      Array.from({ length: width }, () => (rnd() * 2 - 1) * lim),
    ),
  );
  const meanAbs = new Array(depth + 1).fill(0);
  const rndB = makePrng(seed + 999);

  for (let b = 0; b < batch; b++) {
    const hs: number[][] = [Array.from({ length: width }, () => rndB() * 2 - 1)];
    const zs: number[][] = [];
    for (let l = 0; l < depth; l++) {
      const z = Ws[l].map((row) => row.reduce((acc, w, i) => acc + w * hs[l][i], 0));
      zs.push(z);
      hs.push(z.map((v) => spec.f(v)));
    }
    let delta = hs[depth].map((h) => h - (rndB() * 2 - 1));
    for (let l = depth - 1; l >= 0; l--) {
      delta = delta.map((d, j) => d * spec.df(zs[l][j]));
      meanAbs[l + 1] += delta.reduce((acc, d) => acc + Math.abs(d), 0) / width;
      const nd = new Array(width).fill(0);
      for (let i = 0; i < width; i++) {
        for (let j = 0; j < width; j++) nd[i] += Ws[l][j][i] * delta[j];
      }
      delta = nd;
    }
    meanAbs[0] += delta.reduce((acc, d) => acc + Math.abs(d), 0) / width;
  }
  return meanAbs.map((v) => v / batch);
}

/** Numerically stable softmax with temperature T > 0. */
export function softmax(logits: number[], temp: number = 1): number[] {
  const safeT = Math.max(1e-4, temp);
  const scaled = logits.map((z) => z / safeT);
  const m = Math.max(...scaled);
  const exps = scaled.map((z) => Math.exp(z - m));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

/** Shannon entropy in bits: −∑ p_i log2(p_i). */
export function entropyBits(probs: number[]): number {
  return -probs.reduce((a, p) => a + (p > 1e-12 ? p * Math.log2(p) : 0), 0);
}
