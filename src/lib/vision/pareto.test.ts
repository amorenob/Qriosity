import { describe, it, expect } from 'vitest';
import { PARETO } from '../../data/pareto';
import { computeParetoFrontier } from './pareto';

describe('Pareto frontier', () => {
  it('identifies the exact non-dominated frontier models from PARETO', () => {
    const frontier = computeParetoFrontier(PARETO);
    const expected = PARETO.filter((p) => p.frontier)
      .sort((a, b) => a.fps - b.fps)
      .map((p) => p.model);
    expect(frontier.map((p) => p.model)).toEqual(expected);
  });

  it('orders frontier points with strictly increasing FPS and decreasing mAP', () => {
    const frontier = computeParetoFrontier(PARETO);
    for (let i = 1; i < frontier.length; i++) {
      expect(frontier[i].fps).toBeGreaterThan(frontier[i - 1].fps);
      expect(frontier[i].map).toBeLessThan(frontier[i - 1].map);
    }
  });
});
