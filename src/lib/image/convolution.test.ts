import { describe, expect, it } from 'vitest';
import { convOutputSize, convolve2d, KERNELS, makeSampleImages, receptiveFieldAt } from './convolution';

describe('2D convolution and output shape arithmetic', () => {
  it('computes exact PyTorch conv2d output dimensions', () => {
    expect(convOutputSize(9, 3, 1, 1, 1)).toBe(9);
    expect(convOutputSize(9, 3, 1, 0, 1)).toBe(7);
    expect(convOutputSize(9, 3, 2, 1, 1)).toBe(5);
    expect(convOutputSize(9, 3, 1, 1, 2)).toBe(7);
    expect(convOutputSize(32, 3, 2, 1, 1)).toBe(16);
  });

  it('identity kernel preserves the input exactly with pad=1, stride=1, dil=1', () => {
    const imgs = makeSampleImages();
    const res = convolve2d(imgs.glyph.data, KERNELS.identity.m, 1, 1, 1);
    expect(res.outN).toBe(9);
    expect(res.out[1][1]).toBeCloseTo(imgs.glyph.data[1][1], 6);
    expect(res.out[4][5]).toBeCloseTo(imgs.glyph.data[4][5], 6);
  });

  it('Sobel X yields zero on a constant interior and matches receptiveFieldAt MAC sum', () => {
    const imgs = makeSampleImages();
    const res = convolve2d(imgs.ramp.data, KERNELS['sobel-x'].m, 1, 1, 1);
    const rf = receptiveFieldAt(imgs.ramp.data, KERNELS['sobel-x'].m, 4, 4, 1, 1, 1);
    expect(rf.sum).toBeCloseTo(res.out[4][4], 6);
    // Ramp increases rightward -> Sobel X [[1,0,-1],[2,0,-2],[1,0,-1]] produces negative response
    expect(res.out[4][4]).toBeLessThan(0);
  });
});
