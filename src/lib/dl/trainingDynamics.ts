/* ============================================================
   Training dynamics & transfer learning: variance propagation
   through deep random MLPs (Xavier/He init) and ResNet-50
   fine-tuning parameter budgeting.
   ============================================================ */

export type InitScheme = 'small' | 'xavier' | 'he' | 'large';
export type InitActivation = 'tanh' | 'relu';

export interface BackboneBlock {
  id: string;
  label: string;
  sub: string;
  paramsM: number;
}

export const RESNET50_BLOCKS: BackboneBlock[] = [
  { id: 'stem', label: 'Stem', sub: '7×7 conv', paramsM: 0.09 },
  { id: 's1', label: 'Stage 1', sub: '3 blocks', paramsM: 0.22 },
  { id: 's2', label: 'Stage 2', sub: '4 blocks', paramsM: 1.22 },
  { id: 's3', label: 'Stage 3', sub: '6 blocks', paramsM: 7.10 },
  { id: 's4', label: 'Stage 4', sub: '3 blocks', paramsM: 14.96 },
  { id: 'head', label: 'Head', sub: 'new classes', paramsM: 0.20 },
];

export const RESNET50_TOTAL_M = RESNET50_BLOCKS.reduce((a, b) => a + b.paramsM, 0);

function gaussPrng(seed: number) {
  let s = seed >>> 0 || 1;
  const u = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  return () => {
    const a = Math.max(1e-9, u());
    const b = u();
    return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b);
  };
}

export function initWeightVariance(scheme: InitScheme, fanIn: number): number {
  switch (scheme) {
    case 'small':
      return 0.2 / fanIn;
    case 'xavier':
      return 1 / fanIn;
    case 'he':
      return 2 / fanIn;
    case 'large':
      return 6 / fanIn;
  }
}

const rms = (v: number[]) => Math.sqrt(v.reduce((a, b) => a + b * b, 0) / v.length);

/** Forward-propagate N(0, 1) input through depth layers of width n, returning RMS per layer. */
export function propagateInitVariance(
  scheme: InitScheme,
  act: InitActivation,
  depth: number = 14,
  width: number = 64,
  seed: number = 20260616,
): number[] {
  const g = gaussPrng(seed);
  const sd = Math.sqrt(initWeightVariance(scheme, width));
  let x = Array.from({ length: width }, () => g());
  const stds: number[] = [rms(x)];
  for (let l = 0; l < depth; l++) {
    const y = new Array(width).fill(0);
    for (let i = 0; i < width; i++) {
      let acc = 0;
      for (let j = 0; j < width; j++) acc += g() * sd * x[j];
      y[i] = act === 'tanh' ? Math.tanh(acc) : Math.max(0, acc);
    }
    x = y;
    stds.push(rms(x));
  }
  return stds;
}

/** Rule-of-thumb fine-tuning freeze cut (freeze blocks with index < cut) for dataset size n. */
export function recommendFineTuneCut(datasetSize: number): { cut: number; name: string } {
  if (datasetSize < 1000) return { cut: 5, name: 'Linear probe' };
  if (datasetSize < 10000) return { cut: 4, name: 'Fine-tune Stage 4' };
  if (datasetSize < 100000) return { cut: 3, name: 'Half + head' };
  return { cut: 0, name: 'Full fine-tune' };
}

export function trainableParamsM(trainable: Record<string, boolean>): number {
  return RESNET50_BLOCKS.reduce((acc, b) => acc + (trainable[b.id] ? b.paramsM : 0), 0);
}
