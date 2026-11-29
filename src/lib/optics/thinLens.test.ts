import { describe, expect, it } from 'vitest';
import {
  apertureDiameterMm,
  circleOfConfusionMm,
  depthOfFieldMm,
  imageDistanceMm,
  lateralMagnification,
  relativeLightCollected,
} from './thinLens';

describe('thin-lens equation and depth of field', () => {
  it('reproduces Hecht Optics ch. 5 2f unity-magnification case', () => {
    // Source: Hecht, Optics (5th ed., ch. 5): object at z_o = 2f images at z_i = 2f with m = -1.
    expect(imageDistanceMm(50, 100)).toBeCloseTo(100, 6);
    expect(lateralMagnification(50, 100)).toBeCloseTo(-1, 6);
  });

  it('produces zero circle of confusion at the focus plane and scales linearly with D', () => {
    expect(circleOfConfusionMm(50, 2, 3000, 3000)).toBeCloseTo(0, 9);
    const cF2 = circleOfConfusionMm(50, 2, 3000, 6000);
    const cF8 = circleOfConfusionMm(50, 8, 3000, 6000);
    // D = f/N is 4x larger at f/2 than f/8 -> CoC is exactly 4x larger
    expect(apertureDiameterMm(50, 2)).toBeCloseTo(25, 6);
    expect(apertureDiameterMm(50, 8)).toBeCloseTo(6.25, 6);
    expect(cF2 / cF8).toBeCloseTo(4, 6);
  });

  it('reproduces Ray Applied Photographic Optics 50mm f/8 depth-of-field example', () => {
    // Source: Ray, Applied Photographic Optics (3rd ed.), ch. 22.
    // f = 50 mm, N = 8, c_max = 0.03 mm (35 mm full frame), focus = 3000 mm (3.0 m):
    // H = 50 + 2500 / (8 * 0.03) = 10466.67 mm (~10.47 m)
    // Near ≈ 2337 mm (2.34 m), Far ≈ 4185 mm (4.19 m)
    const dof = depthOfFieldMm(50, 8, 3000, 0.03);
    expect(dof.hyperfocalMm).toBeCloseTo(10466.67, 1);
    expect(dof.nearMm / 1000).toBeCloseTo(2.34, 2);
    expect(dof.farMm / 1000).toBeCloseTo(4.19, 2);

    // At near and far limits, circle of confusion equals c_max = 0.03 mm
    expect(circleOfConfusionMm(50, 8, 3000, dof.nearMm)).toBeCloseTo(0.03, 4);
    expect(circleOfConfusionMm(50, 8, 3000, dof.farMm)).toBeCloseTo(0.03, 4);
  });

  it('halves light collected for each full f-stop (factor of sqrt(2))', () => {
    expect(relativeLightCollected(2.8284271247, 2)).toBeCloseTo(0.5, 5);
    expect(relativeLightCollected(4, 2)).toBeCloseTo(0.25, 5);
    expect(relativeLightCollected(8, 2)).toBeCloseTo(0.0625, 5);
  });
});
