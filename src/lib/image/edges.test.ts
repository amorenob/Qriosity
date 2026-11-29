import { describe, it, expect } from 'vitest';
import {
  makeCannyScene,
  gaussianSmooth5,
  sobelGradients,
  nonMaxSuppression,
  hysteresisLink,
  countHysteresis,
  harrisResponse,
} from './edges';

describe('Canny edge pipeline & Harris corner score', () => {
  it('thins thick gradient ridges via non-maximum suppression', () => {
    const n = 24;
    // Vertical step edge at x = 12
    const step = new Float32Array(n * n);
    for (let y = 0; y < n; y++) {
      for (let x = 12; x < n; x++) step[y * n + x] = 1;
    }
    const blurred = gaussianSmooth5(step, n);
    const { mag, dir } = sobelGradients(blurred, n);
    const thin = nonMaxSuppression(mag, dir, n);

    let thickCount = 0;
    let thinCount = 0;
    const row = 12;
    for (let x = 2; x < n - 2; x++) {
      if (mag[row * n + x] > 0.2) thickCount++;
      if (thin[row * n + x] > 0.2) thinCount++;
    }
    expect(thickCount).toBeGreaterThanOrEqual(3);
    expect(thinCount).toBeLessThanOrEqual(2);
    expect(thinCount).toBeGreaterThanOrEqual(1);
  });

  it('links weak pixels connected to strong seeds while rejecting isolated weak pixels', () => {
    const n = 7;
    const thin = new Float32Array(n * n);
    // Strong seed at (2, 3), connected weak pixels at (3, 3) and (4, 3)
    thin[3 * n + 2] = 0.8;
    thin[3 * n + 3] = 0.2;
    thin[3 * n + 4] = 0.2;
    // Isolated weak pixel at (6, 6)
    thin[6 * n + 6] = 0.2;

    const cls = hysteresisLink(thin, 0.1, 0.5, n);
    const counts = countHysteresis(cls);
    expect(counts.strong).toBe(1);
    expect(counts.linked).toBe(2);
    expect(counts.rejected).toBe(1);
    expect(cls[3 * n + 4]).toBe(2);
    expect(cls[6 * n + 6]).toBe(1);
  });

  it('distinguishes flat, edge, and corner via Harris response R', () => {
    expect(Math.abs(harrisResponse(0.01, 0.01))).toBeLessThan(1e-3);
    expect(harrisResponse(10, 0.01)).toBeLessThan(0); // edge
    expect(harrisResponse(10, 10)).toBeGreaterThan(0); // corner
  });

  it('runs end-to-end on the synthetic Canny scene cleanly', () => {
    const img = makeCannyScene(60);
    const blurred = gaussianSmooth5(img, 60);
    const grad = sobelGradients(blurred, 60);
    const thin = nonMaxSuppression(grad.mag, grad.dir, 60);
    const cls = hysteresisLink(thin, 0.08, 0.22, 60);
    const counts = countHysteresis(cls);
    expect(counts.strong).toBeGreaterThan(0);
    expect(counts.linked).toBeGreaterThan(0);
  });
});
