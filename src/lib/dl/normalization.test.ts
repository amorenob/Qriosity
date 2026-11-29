import { describe, it, expect } from 'vitest';
import {
  DEFAULT_NORM_DIMS,
  isTileInNormPool,
  normPoolElementCount,
  normalizeSlice,
} from './normalization';

describe('Normalization axis slicing & standardization', () => {
  it('computes exact pooled element counts for all 4 norms', () => {
    expect(normPoolElementCount('batch', DEFAULT_NORM_DIMS)).toBe(4 * 9);
    expect(normPoolElementCount('layer', DEFAULT_NORM_DIMS)).toBe(6 * 9);
    expect(normPoolElementCount('instance', DEFAULT_NORM_DIMS)).toBe(9);
    expect(normPoolElementCount('group', DEFAULT_NORM_DIMS)).toBe(3 * 9);
  });

  it('keeps Layer/Instance/GroupNorm strictly within a single sample while BatchNorm crosses samples', () => {
    expect(isTileInNormPool('batch', [1, 2], 0, 2)).toBe(true);
    expect(isTileInNormPool('batch', [1, 2], 1, 3)).toBe(false);
    expect(isTileInNormPool('layer', [1, 2], 0, 2)).toBe(false);
    expect(isTileInNormPool('layer', [1, 2], 1, 5)).toBe(true);
    expect(isTileInNormPool('group', [1, 2], 1, 0)).toBe(true);
    expect(isTileInNormPool('group', [1, 2], 1, 3)).toBe(false);
  });

  it('standardizes a slice to zero mean and near-unit variance', () => {
    const out = normalizeSlice([2, 4, 6, 8], 1, 0, 1e-8);
    const mean = out.reduce((a, b) => a + b, 0) / out.length;
    const variance = out.reduce((a, b) => a + (b - mean) ** 2, 0) / out.length;
    expect(mean).toBeCloseTo(0, 6);
    expect(variance).toBeCloseTo(1, 5);
  });
});
