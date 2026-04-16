import { describe, it, expect } from 'vitest';
import { applyPagination } from '../../../src/helpers/pagination.js';

describe('applyPagination', () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  it('uses default limit=20 and offset=0', () => {
    const result = applyPagination(items, {});
    expect(result.items).toEqual(items);
    expect(result.total).toBe(10);
    expect(result.hasMore).toBe(false);
  });

  it('slices items by limit and offset', () => {
    const result = applyPagination(items, { limit: 3, offset: 2 });
    expect(result.items).toEqual([3, 4, 5]);
    expect(result.total).toBe(10);
    expect(result.hasMore).toBe(true);
  });

  it('returns hasMore=false when at the end', () => {
    const result = applyPagination(items, { limit: 5, offset: 5 });
    expect(result.items).toEqual([6, 7, 8, 9, 10]);
    expect(result.hasMore).toBe(false);
  });

  it('clamps limit to max 100', () => {
    const large = Array.from({ length: 150 }, (_, i) => i);
    const result = applyPagination(large, { limit: 200 });
    expect(result.items).toHaveLength(100);
    expect(result.hasMore).toBe(true);
  });

  it('returns empty items when offset is beyond array length', () => {
    const result = applyPagination(items, { offset: 100 });
    expect(result.items).toEqual([]);
    expect(result.total).toBe(10);
    expect(result.hasMore).toBe(false);
  });

  it('handles empty array', () => {
    const result = applyPagination([], {});
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.hasMore).toBe(false);
  });

  it('defaults offset to 0 when not provided', () => {
    const result = applyPagination(items, { limit: 3 });
    expect(result.items).toEqual([1, 2, 3]);
    expect(result.hasMore).toBe(true);
  });
});
