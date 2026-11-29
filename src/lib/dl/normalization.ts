/* ============================================================
   Normalization axis slicing over (N, C, H, W) tensors:
   BatchNorm, LayerNorm, InstanceNorm, and GroupNorm.
   ============================================================ */

export type NormKind = 'batch' | 'layer' | 'instance' | 'group';

export interface TensorDims {
  N: number;
  C: number;
  HW: number;
  groups: number;
}

export const DEFAULT_NORM_DIMS: TensorDims = {
  N: 4,
  C: 6,
  HW: 3,
  groups: 2,
};

export interface NormSpec {
  kind: NormKind;
  name: string;
  axes: string;
  batchDependent: boolean;
  note: string;
}

export const NORM_SPECS: Record<NormKind, NormSpec> = {
  batch: {
    kind: 'batch',
    name: 'BatchNorm',
    axes: '(N, H, W) — per channel',
    batchDependent: true,
    note: 'One μ/σ per channel, pooled across the whole batch and all positions. Powerful — but depends on who else is in the batch, breaking at tiny batch sizes and forcing train/eval running stats.',
  },
  layer: {
    kind: 'layer',
    name: 'LayerNorm',
    axes: '(C, H, W) — per sample',
    batchDependent: false,
    note: 'Each sample normalizes over all its own channels and positions; zero cross-sample dependence. Batch-size-proof and sequence-friendly — the transformer default.',
  },
  instance: {
    kind: 'instance',
    name: 'InstanceNorm',
    axes: '(H, W) — per sample, per channel',
    batchDependent: false,
    note: 'Each feature map normalizes alone, erasing per-image contrast and style statistics — which is why style transfer uses it.',
  },
  group: {
    kind: 'group',
    name: 'GroupNorm',
    axes: '(C/G, H, W) — per sample, per group',
    batchDependent: false,
    note: "Channels split into G groups; each group normalizes within one sample. Batch-independent interpolation between LayerNorm and InstanceNorm — detection/segmentation's small-batch workhorse.",
  },
};

/** Return whether tile (n, c) joins the statistics pool for anchor (an, ac). */
export function isTileInNormPool(
  norm: NormKind,
  anchor: [number, number],
  n: number,
  c: number,
  dims: TensorDims = DEFAULT_NORM_DIMS,
): boolean {
  const [an, ac] = anchor;
  if (norm === 'batch') return c === ac;
  if (norm === 'layer') return n === an;
  if (norm === 'instance') return n === an && c === ac;
  const gsize = dims.C / dims.groups;
  return n === an && Math.floor(c / gsize) === Math.floor(ac / gsize);
}

/** Count how many scalar activations feed one tile's μ and σ. */
export function normPoolElementCount(
  norm: NormKind,
  dims: TensorDims = DEFAULT_NORM_DIMS,
): number {
  const spatial = dims.HW * dims.HW;
  if (norm === 'batch') return dims.N * spatial;
  if (norm === 'layer') return dims.C * spatial;
  if (norm === 'instance') return spatial;
  return (dims.C / dims.groups) * spatial;
}

/** Standardize an array of numbers: γ * (x − μ) / √(σ² + ε) + β. */
export function normalizeSlice(
  xs: number[],
  gamma: number = 1,
  beta: number = 0,
  eps: number = 1e-5,
): number[] {
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const variance = xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length;
  const invStd = 1 / Math.sqrt(variance + eps);
  return xs.map((x) => gamma * (x - mean) * invStd + beta);
}
