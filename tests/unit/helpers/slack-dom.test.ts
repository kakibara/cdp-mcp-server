import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock CdpClient
const mockEvaluateWithTimeout = vi.fn();
const mockRuntimeEvaluate = vi.fn();

vi.mock('../../../src/cdp-client.js', () => ({
  CdpClient: {
    getInstance: () => ({
      evaluateWithTimeout: mockEvaluateWithTimeout,
      getClient: () => ({
        Runtime: {
          evaluate: mockRuntimeEvaluate,
        },
      }),
    }),
  },
}));

// Mock slack-store's slackApiCall for getSearchResults
const mockSlackApiCall = vi.fn();
vi.mock('../../../src/helpers/slack-store.js', () => ({
  slackApiCall: (...args: any[]) => mockSlackApiCall(...args),
}));

import { getSearchResults, getVisibleMessages, getThreadReplies, getPinnedItems, getChannelMembers } from '../../../src/helpers/slack-dom.js';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('slack-dom helpers', () => {
  describe('getSearchResults', () => {
    it('returns empty SearchResult when no query given', async () => {
      const results = await getSearchResults();
      expect(results).toEqual([{ query: '', messages: [], total: 0 }]);
    });

    it('returns empty SearchResult for empty query string', async () => {
      const results = await getSearchResults('');
      expect(results).toEqual([{ query: '', messages: [], total: 0 }]);
    });

    it('calls slackApiCall and maps API response to SearchResult', async () => {
      mockSlackApiCall.mockResolvedValue({
        messages: {
          total: 1,
          matches: [
            { ts: '1234567890.000', channel: { id: 'C1', name: 'general' }, user: 'U1', username: 'alice', text: 'hello world', permalink: 'https://slack.com/msg' },
          ],
        },
      });
      const results = await getSearchResults('hello', 20);
      expect(results).toHaveLength(1);
      expect(results[0].query).toBe('hello');
      expect(results[0].messages).toHaveLength(1);
      expect(results[0].messages[0]).toMatchObject({
        text: 'hello world',
        userName: 'alice',
        ts: '1234567890.000',
        channelName: 'general',
        channelId: 'C1',
        reactions: [],
        files: [],
        isPinned: false,
        permalink: 'https://slack.com/msg',
      });
      expect(results[0].total).toBe(1);
      expect(mockSlackApiCall).toHaveBeenCalledWith('search.messages', {
        query: 'hello',
        count: '20',
        sort: 'timestamp',
        sort_dir: 'desc',
      });
    });

    it('handles empty API response', async () => {
      mockSlackApiCall.mockResolvedValue({ messages: { total: 0, matches: [] } });
      const results = await getSearchResults('nothing');
      expect(results).toEqual([{ query: 'nothing', messages: [], total: 0 }]);
    });
  });

  describe('getVisibleMessages', () => {
    it('returns empty array when no messages found', async () => {
      mockEvaluateWithTimeout.mockResolvedValue(JSON.stringify([]));
      const messages = await getVisibleMessages();
      expect(messages).toEqual([]);
    });

    it('maps DOM data to SlackMessage with reactions', async () => {
      mockEvaluateWithTimeout.mockResolvedValue(JSON.stringify([
        {
          text: 'test message',
          userName: 'bob',
          timestamp: '111.222',
          reactions: [{ name: 'thumbsup', count: 3, users: [] }],
        },
      ]));
      const messages = await getVisibleMessages();
      expect(messages).toHaveLength(1);
      expect(messages[0]).toMatchObject({
        text: 'test message',
        userName: 'bob',
        ts: '111.222',
        reactions: [{ name: 'thumbsup', count: 3, users: [] }],
      });
    });
  });

  describe('getThreadReplies', () => {
    it('returns empty array when thread panel not found', async () => {
      mockEvaluateWithTimeout.mockResolvedValue(JSON.stringify([]));
      const replies = await getThreadReplies();
      expect(replies).toEqual([]);
    });

    it('extracts thread replies with reactions', async () => {
      mockEvaluateWithTimeout.mockResolvedValue(JSON.stringify([
        { text: 'reply 1', userName: 'carol', timestamp: '333.444', reactions: [] },
        { text: 'reply 2', userName: 'dave', timestamp: '555.666', reactions: [{ name: 'heart', count: 1, users: [] }] },
      ]));
      const replies = await getThreadReplies();
      expect(replies).toHaveLength(2);
      expect(replies[0].userName).toBe('carol');
      expect(replies[1].reactions).toHaveLength(1);
    });
  });

  describe('getPinnedItems', () => {
    it('returns empty array when no pinned items', async () => {
      mockEvaluateWithTimeout.mockResolvedValue(JSON.stringify([]));
      const items = await getPinnedItems();
      expect(items).toEqual([]);
    });

    it('extracts pinned item data', async () => {
      mockEvaluateWithTimeout.mockResolvedValue(JSON.stringify([
        { text: 'pinned msg', userName: 'eve', timestamp: '777.888' },
      ]));
      const items = await getPinnedItems();
      expect(items).toHaveLength(1);
      expect(items[0]).toEqual({ text: 'pinned msg', userName: 'eve', timestamp: '777.888' });
    });
  });

  describe('getChannelMembers', () => {
    it('returns empty array when no members found', async () => {
      mockEvaluateWithTimeout.mockResolvedValue(JSON.stringify([]));
      const members = await getChannelMembers();
      expect(members).toEqual([]);
    });

    it('extracts member data', async () => {
      mockEvaluateWithTimeout.mockResolvedValue(JSON.stringify([
        { name: 'frank', title: 'Engineer', presence: 'active' },
        { name: 'grace', title: 'Designer', presence: 'away' },
      ]));
      const members = await getChannelMembers();
      expect(members).toHaveLength(2);
      expect(members[0]).toEqual({ name: 'frank', title: 'Engineer', presence: 'active' });
      expect(members[1].name).toBe('grace');
    });
  });
});
