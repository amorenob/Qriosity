import { describe, it, expect } from 'vitest';
import {
  SURFACES,
  createOptTracker,
  stepOptimizer,
  lrScheduleAt,
} from './optimization';

describe('Optimizers and learning-rate schedules', () => {
  it('converges Adam much faster than vanilla SGD on the ill-conditioned ravine', () => {
    const s = SURFACES.ravine;
    const sgd = createOptTracker(...s.start);
    const adam = createOptTracker(...s.start);
    for (let i = 0; i < 120; i++) {
      stepOptimizer(sgd, 'sgd', s.g, 0.04);
      stepOptimizer(adam, 'adam', s.g, 0.04);
    }
    expect(s.f(adam.x, adam.y)).toBeLessThan(s.f(sgd.x, sgd.y));
    expect(s.f(adam.x, adam.y)).toBeLessThan(0.05);
  });

  it('escapes the saddle point cleanly with Adam', () => {
    const s = SURFACES.saddle;
    const adam = createOptTracker(...s.start);
    for (let i = 0; i < 200; i++) {
      stepOptimizer(adam, 'adam', s.g, 0.05);
    }
    expect(Math.abs(adam.y)).toBeGreaterThan(0.5);
  });

  it('computes warmup + cosine and step decay schedules accurately', () => {
    expect(lrScheduleAt('cosine', 0, 200, 0.1)).toBeCloseTo(0, 6);
    expect(lrScheduleAt('cosine', 20, 200, 0.1)).toBeCloseTo(1, 6);
    expect(lrScheduleAt('cosine', 200, 200, 0.1)).toBeCloseTo(0, 6);
    expect(lrScheduleAt('step', 50, 200, 0.1)).toBe(1);
    expect(lrScheduleAt('step', 120, 200, 0.1)).toBe(0.1);
    expect(lrScheduleAt('step', 180, 200, 0.1)).toBe(0.01);
  });
});
