import { describe, expect, it } from 'vitest';
import {
  backgroundCubeEdges,
  dollyFocalLengthMm,
  fieldOfViewDeg,
  houseEdges,
  projectedHeightMm,
  projectPointMm,
} from './pinhole';

describe('pinhole perspective projection', () => {
  it('reproduces Szeliski §2.1.5 full-frame 50mm field of view and image height', () => {
    // Source: Szeliski, Computer Vision: Algorithms and Applications (2nd ed., 2022), §2.1.5.
    // Standard 35mm full-frame sensor: 36mm x 24mm with f = 50mm.
    // Horizontal FOV = 2 * atan(36 / 100) = 39.59775 deg
    // Vertical FOV   = 2 * atan(24 / 100) = 26.99147 deg
    expect(fieldOfViewDeg(50, 36)).toBeCloseTo(39.6, 1);
    expect(fieldOfViewDeg(50, 24)).toBeCloseTo(26.99, 2);

    // A 2.8m tall house at Z = 8m with f = 50mm projects to h' = 50 * 2.8 / 8 = 17.5mm
    expect(projectedHeightMm(2.8, 50, 8)).toBeCloseTo(17.5, 6);
  });

  it('inverts coordinates on the physical sensor behind the pinhole', () => {
    const upright = projectPointMm([1, 1.8, 8], 40, false);
    const inverted = projectPointMm([1, 1.8, 8], 40, true);
    expect(upright[0]).toBeCloseTo(5, 6);
    expect(upright[1]).toBeCloseTo(9, 6);
    expect(inverted[0]).toBeCloseTo(-5, 6);
    expect(inverted[1]).toBeCloseTo(-9, 6);
  });

  it('preserves foreground size while shifting background scale under dolly zoom', () => {
    // Lock ratio f/Z = 40 / 8 = 5 mm/m
    const ratio = 5;
    const zNear = 5;
    const zFar = 15;
    const fNear = dollyFocalLengthMm(ratio, zNear); // 25mm
    const fFar = dollyFocalLengthMm(ratio, zFar);   // 75mm

    // Foreground house height stays exactly constant (2.8 * 5 = 14mm)
    expect(projectedHeightMm(2.8, fNear, zNear)).toBeCloseTo(14, 6);
    expect(projectedHeightMm(2.8, fFar, zFar)).toBeCloseTo(14, 6);

    // Background cube 6m behind the house grows in relative size as camera moves back & zooms in:
    // (fFar / (zFar + 6)) / (fNear / (zNear + 6)) = (75/21) / (25/11) = 33/21 ≈ 1.5714
    const bgNear = projectedHeightMm(1.6, fNear, zNear + 6);
    const bgFar = projectedHeightMm(1.6, fFar, zFar + 6);
    expect(bgFar / bgNear).toBeCloseTo(33 / 21, 5);
  });

  it('generates closed wireframe edge counts for house and background cube', () => {
    expect(houseEdges(8).length).toBe(20);
    expect(backgroundCubeEdges(8).length).toBe(12);
  });

  it('rejects non-positive depths', () => {
    expect(() => projectPointMm([0, 0, 0], 50)).toThrow(RangeError);
    expect(() => projectPointMm([0, 0, -2], 50)).toThrow(RangeError);
  });
});
