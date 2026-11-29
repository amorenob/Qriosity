import { describe, it, expect } from 'vitest';
import {
  sampleAugParams,
  boxBlurRgba,
  cutmixPatch,
  mixSoftLabels,
} from './augmentation';

describe('Data augmentation & Mixup/CutMix', () => {
  it('returns identity transform parameters when all augmentation flags are off', () => {
    const p = sampleAugParams(
      { flip: false, crop: false, rotate: false, color: false, blur: false, noise: false },
      7,
    );
    expect(p.flip).toBe(false);
    expect(p.angle).toBe(0);
    expect(p.zoom).toBe(1);
    expect(p.contrast).toBe(1);
  });

  it('preserves uniform images under separable box blur and softens impulses', () => {
    const w = 5;
    const h = 5;
    const d = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      d[i * 4] = 100;
      d[i * 4 + 1] = 100;
      d[i * 4 + 2] = 100;
      d[i * 4 + 3] = 255;
    }
    const center = (2 * w + 2) * 4;
    d[center] = 250;
    boxBlurRgba(d, w, h, 1);
    expect(d[center]).toBeLessThan(250);
    expect(d[center]).toBeGreaterThan(100);
  });

  it('matches CutMix patch area fraction to soft label weight λ', () => {
    const patch = cutmixPatch(168, 0.36);
    expect(patch.areaFraction).toBeCloseTo(0.36, 6);
    const { lamA, lamB } = mixSoftLabels(patch.areaFraction);
    expect(lamA + lamB).toBeCloseTo(1, 8);
    expect(lamB).toBeCloseTo(0.36, 6);
  });
});
