// Feature: slack-mcp-tools, Property 6: ページネーションの正確性
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { applyPagination } from '../../src/helpers/pagination.js';

/**
 * **Validates: Requirements 14.6**
 */
describe('Property 6: ページネーションの正確性', () => {
  it('任意の配列とlimit/offsetに対して正しいスライスとhasMoreフラグを返す', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer()),
        fc.nat(),
        fc.nat(),
        (items, limit, offset) => {
          const result = applyPagination(items, { limit, offset });
          const total = items.length;
          const effectiveLimit = Math.min(limit, 100);
          const remaining = Math.max(0, total - offset);

          // 1. The number of returned items equals min(limit, remaining items)
          expect(result.items).toHaveLength(Math.min(effectiveLimit, remaining));

          // 2. The returned items are a contiguous sub-array starting at offset
          const expected = items.slice(offset, offset + effectiveLimit);
          expect(result.items).toEqual(expected);

          // 3. hasMore is true only when offset + effectiveLimit < total
          expect(result.hasMore).toBe(offset + effectiveLimit < total);

          // 4. total equals the original array length
          expect(result.total).toBe(total);

          // 5. Limit is clamped to max 100
          expect(result.items.length).toBeLessThanOrEqual(100);
        }
      ),
      { numRuns: 100 }
    );
  });
});
