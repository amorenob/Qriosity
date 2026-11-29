/* ============================================================
   2D cross-correlation / convolution math, kernels, and receptive fields.
   References:
   - LeCun et al. (1998), Simonyan & Zisserman (2014), Yu & Koltun (2016).
   ============================================================ */

export type KernelId = 'sobel-x' | 'sobel-y' | 'laplace' | 'sharpen' | 'gauss' | 'identity';
export type SampleImageId = 'edge' | 'circle' | 'glyph' | 'ramp';

export interface KernelDef {
  id: KernelId;
  label: string;
  m: number[][];
  signed: boolean;
  note: string;
}

export const KERNELS: Record<KernelId, KernelDef> = {
  'sobel-x': { id: 'sobel-x', label: 'Sobel X', m: [[1, 0, -1], [2, 0, -2], [1, 0, -1]], signed: true, note: 'horizontal gradient' },
  'sobel-y': { id: 'sobel-y', label: 'Sobel Y', m: [[1, 2, 1], [0, 0, 0], [-1, -2, -1]], signed: true, note: 'vertical gradient' },
  laplace: { id: 'laplace', label: 'Laplacian', m: [[0, 1, 0], [1, -4, 1], [0, 1, 0]], signed: true, note: 'second derivative' },
  sharpen: { id: 'sharpen', label: 'Sharpen', m: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]], signed: true, note: 'boost center' },
  gauss: { id: 'gauss', label: 'Gaussian', m: [[1 / 16, 2 / 16, 1 / 16], [2 / 16, 4 / 16, 2 / 16], [1 / 16, 2 / 16, 1 / 16]], signed: false, note: 'smooth' },
  identity: { id: 'identity', label: 'Identity', m: [[0, 0, 0], [0, 1, 0], [0, 0, 0]], signed: false, note: 'pass-through' },
};

/** Output spatial dimension for 2D convolution (PyTorch conv2d formula). */
export function convOutputSize(n: number, k: number, stride: number, pad: number, dilation: number): number {
  const effectiveK = dilation * (k - 1) + 1;
  return Math.floor((n + 2 * pad - effectiveK) / stride) + 1;
}

/** Build the four deterministic 9x9 sample grayscale grids in [0, 1]. */
export function makeSampleImages(): Record<SampleImageId, { label: string; data: number[][] }> {
  const N = 9;
  const blank = () => Array.from({ length: N }, () => Array<number>(N).fill(0));

  const edge = blank();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) edge[r][c] = c >= r ? 0.92 : 0.08;

  const circle = blank();
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const d = Math.hypot(r - 4, c - 4);
      circle[r][c] = d < 2.4 ? 0.9 : d < 3.4 ? 0.5 : 0.08;
    }
  }

  const glyph = blank();
  ([[1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7], [2, 6], [3, 5], [4, 5], [5, 4], [6, 4], [7, 3]] as [number, number][])
    .forEach(([r, c]) => { glyph[r][c] = 0.92; });

  const ramp = blank();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) ramp[r][c] = c / (N - 1);

  return {
    edge: { label: 'Edge', data: edge },
    circle: { label: 'Blob', data: circle },
    glyph: { label: 'Glyph 7', data: glyph },
    ramp: { label: 'Ramp', data: ramp },
  };
}

export interface RfCell {
  ir: number;
  ic: number;
  inside: boolean;
  px: number;
  w: number;
}

/** Compute the 2D cross-correlation feature map and min/max stats. */
export function convolve2d(
  img: number[][],
  kernel: number[][],
  stride: number,
  pad: number,
  dilation: number,
): { out: number[][]; omax: number; oabs: number; outN: number } {
  const N = img.length;
  const K = kernel.length;
  const outN = Math.max(1, convOutputSize(N, K, stride, pad, dilation));
  const out: number[][] = [];
  let omax = -Infinity;
  let oabs = 0;

  for (let or = 0; or < outN; or++) {
    const row: number[] = [];
    for (let oc = 0; oc < outN; oc++) {
      let s = 0;
      for (let ki = 0; ki < K; ki++) {
        for (let kj = 0; kj < K; kj++) {
          const ir = or * stride - pad + ki * dilation;
          const ic = oc * stride - pad + kj * dilation;
          const px = ir >= 0 && ir < N && ic >= 0 && ic < N ? img[ir][ic] : 0;
          s += px * kernel[ki][kj];
        }
      }
      row.push(s);
      if (s > omax) omax = s;
      if (Math.abs(s) > oabs) oabs = Math.abs(s);
    }
    out.push(row);
  }
  return { out, omax, oabs, outN };
}

/** Collect the kernel taps and MAC sum for one output cell (or, oc). */
export function receptiveFieldAt(
  img: number[][],
  kernel: number[][],
  or: number,
  oc: number,
  stride: number,
  pad: number,
  dilation: number,
): { cells: RfCell[]; sum: number } {
  const N = img.length;
  const K = kernel.length;
  const cells: RfCell[] = [];
  let sum = 0;
  for (let ki = 0; ki < K; ki++) {
    for (let kj = 0; kj < K; kj++) {
      const ir = or * stride - pad + ki * dilation;
      const ic = oc * stride - pad + kj * dilation;
      const inside = ir >= 0 && ir < N && ic >= 0 && ic < N;
      const px = inside ? img[ir][ic] : 0;
      const w = kernel[ki][kj];
      sum += px * w;
      cells.push({ ir, ic, inside, px, w });
    }
  }
  return { cells, sum };
}
