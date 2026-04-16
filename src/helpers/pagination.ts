import { PaginationOptions } from '../types.js';

export { PaginationOptions };

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const DEFAULT_OFFSET = 0;

export function applyPagination<T>(
  items: T[],
  options: PaginationOptions = {},
): { items: T[]; total: number; hasMore: boolean } {
  const total = items.length;
  const offset = options.offset ?? DEFAULT_OFFSET;
  const limit = Math.min(options.limit ?? DEFAULT_LIMIT, MAX_LIMIT);

  if (offset >= total) {
    return { items: [], total, hasMore: false };
  }

  const sliced = items.slice(offset, offset + limit);
  const hasMore = offset + limit < total;

  return { items: sliced, total, hasMore };
}
