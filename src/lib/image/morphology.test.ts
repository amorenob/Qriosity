import { describe, expect, it } from 'vitest';
import {
  applyMorphOp,
  bilateralFilter7,
  corruptImage,
  createEdgeTestCard,
  createNoisyBinaryMask,
  gaussianBlur5,
  medianFilter3,
  rmse255,
} from './morphology';

describe('nonlinear denoising and mathematical morphology', () => {
  it('median filter beats Gaussian on salt-and-pepper impulses; bilateral beats Gaussian on Gaussian noise', () => {
    const clean = createEdgeTestCard();
    const sp = corruptImage(clean, 'saltpepper', 0.16, 99);
    expect(rmse255(clean, medianFilter3(sp))).toBeLessThan(rmse255(clean, gaussianBlur5(sp)));

    const gn = corruptImage(clean, 'gaussian', 0.12, 99);
    expect(rmse255(clean, bilateralFilter7(gn, 0.15))).toBeLessThan(rmse255(clean, gaussianBlur5(gn)));
  });

  it('opening and closing are idempotent (Serra 1982)', () => {
    const base = createNoisyBinaryMask();
    const open1 = applyMorphOp(base, 'open', 'square3');
    const open2 = applyMorphOp(open1, 'open', 'square3');
    expect(Array.from(open2)).toEqual(Array.from(open1));

    const close1 = applyMorphOp(base, 'close', 'square3');
    const close2 = applyMorphOp(close1, 'close', 'square3');
    expect(Array.from(close2)).toEqual(Array.from(close1));
  });
});
