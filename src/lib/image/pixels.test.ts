import { describe, expect, it } from 'vitest';
import {
  linearToSrgb,
  quantize8,
  renderLandscapeScene,
  rgbToLuma,
  samplePixel,
  srgbToLinear,
} from './pixels';

describe('digital image pixel fundamentals', () => {
  it('computes Rec. 601 luminance weights (Gonzalez & Woods ch. 2)', () => {
    // Pure primaries match Rec. 601 weights: R=0.299, G=0.587, B=0.114
    expect(rgbToLuma([255, 0, 0])).toBe(76);
    expect(rgbToLuma([0, 255, 0])).toBe(150);
    expect(rgbToLuma([0, 0, 255])).toBe(29);
    expect(rgbToLuma([255, 255, 255])).toBe(255);
  });

  it('matches IEC 61966-2-1 sRGB transfer curve and mid-gray linear intensity', () => {
    // Source: IEC 61966-2-1:1999. sRGB 0.5 decodes to ~0.2140 linear light (not 0.5!)
    expect(srgbToLinear(0.5)).toBeCloseTo(0.21404, 4);
    expect(linearToSrgb(srgbToLinear(0.5))).toBeCloseTo(0.5, 6);
    expect(srgbToLinear(0.02)).toBeCloseTo(0.02 / 12.92, 6);
  });

  it('quantizes 8-bit values to lower bit depths cleanly', () => {
    expect(quantize8(120, 1)).toBe(0);
    expect(quantize8(200, 1)).toBe(255);
    expect(quantize8(128, 8)).toBe(128);
  });

  it('renders deterministic landscape with yellow sun (high R+G) and green foliage', () => {
    const buf = renderLandscapeScene();
    const sun = samplePixel(buf, 46, 14);
    expect(sun).toEqual([255, 232, 150]);
    const hill = samplePixel(buf, 10, 44);
    expect(hill[1]).toBeGreaterThan(hill[0]);
  });
});
