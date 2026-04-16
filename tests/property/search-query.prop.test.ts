// Feature: slack-mcp-tools, Property 3: 検索クエリビルダーの正確性
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { buildSearchQuery } from '../../src/helpers/search-query.js';

/**
 * **Validates: Requirements 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9**
 */
describe('Property 3: 検索クエリビルダーの正確性', () => {
  it('任意のSearchQueryOptionsに対して正しい修飾子を生成する', () => {
    fc.assert(
      fc.property(
        fc.record({
          keyword: fc.option(fc.stringMatching(/^[a-zA-Z0-9_-]+$/, { minLength: 1 })),
          channel: fc.option(fc.stringMatching(/^[a-zA-Z0-9_-]+$/, { minLength: 1 })),
          from: fc.option(fc.stringMatching(/^[a-zA-Z0-9_.-]+$/, { minLength: 1 })),
          before: fc.option(fc.stringMatching(/^[0-9-]+$/, { minLength: 1 })),
          after: fc.option(fc.stringMatching(/^[0-9-]+$/, { minLength: 1 })),
          hasReaction: fc.option(fc.stringMatching(/^[a-zA-Z0-9_+-]+$/, { minLength: 1 })),
          hasLink: fc.option(fc.boolean()),
          hasFile: fc.option(fc.boolean()),
          isPinned: fc.option(fc.boolean()),
        }),
        (options) => {
          // fc.option produces T | null; convert nulls to undefined for SearchQueryOptions
          const opts = {
            keyword: options.keyword ?? undefined,
            channel: options.channel ?? undefined,
            from: options.from ?? undefined,
            before: options.before ?? undefined,
            after: options.after ?? undefined,
            hasReaction: options.hasReaction ?? undefined,
            hasLink: options.hasLink ?? undefined,
            hasFile: options.hasFile ?? undefined,
            isPinned: options.isPinned ?? undefined,
          };

          const query = buildSearchQuery(opts);

          // Verify each modifier is present when the option is set
          if (opts.channel) {
            expect(query).toContain(`in:${opts.channel}`);
          }
          if (opts.from) {
            expect(query).toContain(`from:${opts.from}`);
          }
          if (opts.before) {
            expect(query).toContain(`before:${opts.before}`);
          }
          if (opts.after) {
            expect(query).toContain(`after:${opts.after}`);
          }
          if (opts.hasReaction) {
            expect(query).toContain(`has::${opts.hasReaction}:`);
          }
          if (opts.hasLink) {
            expect(query).toContain('has:link');
          }
          if (opts.hasFile) {
            expect(query).toContain('has:file');
          }
          if (opts.isPinned) {
            expect(query).toContain('is:pinned');
          }
          if (opts.keyword) {
            expect(query).toContain(opts.keyword);
          }

          // Verify multiple conditions are space-separated (no leading/trailing spaces)
          expect(query).toBe(query.trim());
          if (query.length > 0) {
            // Each part should be separated by exactly one space (no double spaces)
            expect(query).not.toMatch(/  /);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
