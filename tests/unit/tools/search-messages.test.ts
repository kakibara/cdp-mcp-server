import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockGetSearchResults = vi.fn();

vi.mock('../../../src/helpers/slack-dom.js', () => ({
  getSearchResults: (...args: any[]) => mockGetSearchResults(...args),
}));

vi.mock('../../../src/helpers/search-query.js', async () => {
  const actual = await vi.importActual<typeof import('../../../src/helpers/search-query.js')>('../../../src/helpers/search-query.js');
  return actual;
});

vi.mock('../../../src/helpers/pagination.js', async () => {
  const actual = await vi.importActual<typeof import('../../../src/helpers/pagination.js')>('../../../src/helpers/pagination.js');
  return actual;
});

import { execute } from '../../../src/tools/search/search-messages.js';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('search-messages tool', () => {
  it('returns error when keyword is missing', async () => {
    const result = await execute({});
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.success).toBe(false);
    expect(parsed.code).toBe('INVALID_ARGS');
  });

  it('returns paginated results on successful search', async () => {
    const messages = [
      { ts: '1.1', channelId: '', channelName: 'general', userId: '', userName: 'alice', text: 'hello world', replyCount: 0, reactions: [], files: [], isPinned: false },
      { ts: '2.2', channelId: '', channelName: 'general', userId: '', userName: 'bob', text: 'hi there', replyCount: 0, reactions: [], files: [], isPinned: false },
    ];

    mockGetSearchResults.mockResolvedValue([{ query: 'hello', messages, total: 2 }]);

    const result = await execute({ keyword: 'hello' });
    expect(result.isError).toBeUndefined();

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.success).toBe(true);
    expect(parsed.data.messages).toHaveLength(2);
    expect(parsed.data.query).toBe('hello');
    expect(parsed.pagination.total).toBe(2);
    expect(parsed.pagination.hasMore).toBe(false);
  });

  it('applies pagination limit and offset', async () => {
    const messages = Array.from({ length: 5 }, (_, i) => ({
      ts: `${i}.0`, channelId: '', channelName: 'ch', userId: '', userName: 'u', text: `msg${i}`, replyCount: 0, reactions: [], files: [], isPinned: false,
    }));

    mockGetSearchResults.mockResolvedValue([{ query: 'test', messages, total: 5 }]);

    const result = await execute({ keyword: 'test', limit: 2, offset: 1 });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.success).toBe(true);
    expect(parsed.data.messages).toHaveLength(2);
    expect(parsed.pagination.total).toBe(5);
    expect(parsed.pagination.hasMore).toBe(true);
  });

  it('calls getSearchResults with the built query', async () => {
    mockGetSearchResults.mockResolvedValue([{ query: 'deploy', messages: [], total: 0 }]);

    await execute({ keyword: 'deploy' });
    expect(mockGetSearchResults).toHaveBeenCalledWith('deploy', 100);
  });

  it('returns error response when getSearchResults throws', async () => {
    mockGetSearchResults.mockRejectedValue(new Error('Search failed'));

    const result = await execute({ keyword: 'test' });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.success).toBe(false);
    expect(parsed.error).toBe('Search failed');
  });

  it('handles empty search results', async () => {
    mockGetSearchResults.mockResolvedValue([{ query: 'nonexistent', messages: [], total: 0 }]);

    const result = await execute({ keyword: 'nonexistent' });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.success).toBe(true);
    expect(parsed.data.messages).toEqual([]);
    expect(parsed.pagination.total).toBe(0);
  });
});
