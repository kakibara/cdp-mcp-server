import { describe, it, expect, vi, beforeEach } from 'vitest';

// --- Mock CdpClient ---
const mockConnect = vi.fn();
const mockEvaluateWithTimeout = vi.fn();
const mockIsConnected = vi.fn();
const mockDispatchKeyEvent = vi.fn();

const mockCdpInstance = {
  connect: mockConnect,
  evaluateWithTimeout: mockEvaluateWithTimeout,
  isConnected: mockIsConnected,
  getClient: () => ({
    Runtime: { evaluate: vi.fn() },
    Input: { dispatchKeyEvent: mockDispatchKeyEvent },
  }),
};

vi.mock('../../src/cdp-client.js', () => ({
  CdpClient: {
    getInstance: () => mockCdpInstance,
  },
}));

// --- Mock slack-store helpers ---
const mockGetChannels = vi.fn();
const mockGetChannel = vi.fn();
const mockGetUsers = vi.fn();
const mockGetUser = vi.fn();
const mockGetCurrentUser = vi.fn();
const mockGetUnreadCounts = vi.fn();
const mockGetTeamId = vi.fn();
const mockGetReduxState = vi.fn();
const mockGetSlackContext = vi.fn();
const mockSlackApiCall = vi.fn();

vi.mock('../../src/helpers/slack-store.js', () => ({
  getChannels: (...args: any[]) => mockGetChannels(...args),
  getChannel: (...args: any[]) => mockGetChannel(...args),
  getUsers: (...args: any[]) => mockGetUsers(...args),
  getUser: (...args: any[]) => mockGetUser(...args),
  getCurrentUser: (...args: any[]) => mockGetCurrentUser(...args),
  getUnreadCounts: (...args: any[]) => mockGetUnreadCounts(...args),
  getTeamId: (...args: any[]) => mockGetTeamId(...args),
  getReduxState: (...args: any[]) => mockGetReduxState(...args),
  getSlackContext: (...args: any[]) => mockGetSlackContext(...args),
  slackApiCall: (...args: any[]) => mockSlackApiCall(...args),
  ReduxAccessError: class ReduxAccessError extends Error {
    code = 'REDUX_ACCESS_FAILED';
    constructor(detail?: string) {
      super(detail ?? 'Redux store not found');
      this.name = 'ReduxAccessError';
    }
  },
}));

// --- Mock search helpers ---
const mockGetSearchResults = vi.fn();

vi.mock('../../src/helpers/slack-nav.js', () => ({
  navigateToChannel: vi.fn(),
  focusMessageInput: vi.fn(),
  typeAndSend: vi.fn(),
  waitForElement: vi.fn().mockResolvedValue(true),
}));

vi.mock('../../src/helpers/slack-dom.js', () => ({
  getSearchResults: (...args: any[]) => mockGetSearchResults(...args),
  getVisibleMessages: vi.fn().mockResolvedValue([]),
  getThreadReplies: vi.fn().mockResolvedValue([]),
  getPinnedItems: vi.fn().mockResolvedValue([]),
  getChannelMembers: vi.fn().mockResolvedValue([]),
}));

import { handleToolCall } from '../../src/tools/index.js';

beforeEach(() => {
  vi.clearAllMocks();
  mockIsConnected.mockReturnValue(true);
  mockDispatchKeyEvent.mockResolvedValue(undefined);
});

describe('Integration: CDP mock environment', () => {
  // -------------------------------------------------------
  // 1. slack_connect — connection tool
  // -------------------------------------------------------
  describe('slack_connect', () => {
    it('connects and returns target info in correct response format', async () => {
      mockConnect.mockResolvedValue({
        targetId: 'target-1',
        targetTitle: 'Slack',
        targetUrl: 'https://app.slack.com',
      });

      const result = await handleToolCall('slack_connect', {});

      expect(result.content).toBeDefined();
      expect(Array.isArray(result.content)).toBe(true);
      expect(result.content.length).toBeGreaterThan(0);
      expect(result.content[0].type).toBe('text');
      expect(typeof result.content[0].text).toBe('string');

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.success).toBe(true);
      expect(parsed.targetId).toBe('target-1');
      expect(parsed.targetTitle).toBe('Slack');
    });

    it('returns error response when connection fails', async () => {
      mockConnect.mockRejectedValue(new Error('Connection refused'));

      const result = await handleToolCall('slack_connect', {});

      expect(result.isError).toBe(true);
      expect(result.content[0].type).toBe('text');
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.error).toContain('Connection refused');
    });
  });

  // -------------------------------------------------------
  // 2. slack_channel_list_joined — channel tool (API-backed)
  // -------------------------------------------------------
  describe('slack_channel_list_joined', () => {
    it('returns joined channels from mocked API', async () => {
      const channelData = [
        { id: 'C01', name: 'general', isPrivate: false, isArchived: false, isMember: true, topic: 'General chat', purpose: '', memberCount: 50, unreadCount: 3, unreadMentionCount: 1, lastRead: '1700000000.000000' },
        { id: 'C02', name: 'random', isPrivate: false, isArchived: false, isMember: true, topic: '', purpose: 'Random stuff', memberCount: 45, unreadCount: 0, unreadMentionCount: 0, lastRead: '1700000001.000000' },
        { id: 'C03', name: 'archived', isPrivate: false, isArchived: true, isMember: false, topic: '', purpose: '', memberCount: 10, unreadCount: 0, unreadMentionCount: 0, lastRead: '' },
      ];

      mockGetChannels.mockResolvedValue(channelData);

      const result = await handleToolCall('slack_channel_list_joined', {});

      expect(result.isError).toBeUndefined();
      expect(result.content[0].type).toBe('text');

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.success).toBe(true);
      // Only isMember=true channels should be returned
      expect(parsed.data.channels).toHaveLength(2);
      expect(parsed.data.channels[0].name).toBe('general');
      expect(parsed.data.channels[1].name).toBe('random');
      expect(parsed.pagination).toBeDefined();
      expect(parsed.pagination.total).toBe(2);
    });

    it('returns empty list when no channels are joined', async () => {
      const channelData = [
        { id: 'C03', name: 'archived', isPrivate: false, isArchived: true, isMember: false, topic: '', purpose: '', memberCount: 10, unreadCount: 0, unreadMentionCount: 0, lastRead: '' },
      ];

      mockGetChannels.mockResolvedValue(channelData);

      const result = await handleToolCall('slack_channel_list_joined', {});
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.success).toBe(true);
      expect(parsed.data.channels).toHaveLength(0);
      expect(parsed.pagination.total).toBe(0);
    });
  });

  // -------------------------------------------------------
  // 3. slack_search_messages — search tool (API-backed)
  // -------------------------------------------------------
  describe('slack_search_messages', () => {
    it('executes search and returns results in correct format', async () => {
      mockGetSearchResults.mockResolvedValue([{
        query: 'hello',
        messages: [
          { ts: '1.1', channelId: '', channelName: 'general', userId: '', userName: 'alice', text: 'hello world', replyCount: 0, reactions: [], files: [], isPinned: false },
          { ts: '2.2', channelId: '', channelName: 'random', userId: '', userName: 'bob', text: 'hello there', replyCount: 0, reactions: [], files: [], isPinned: false },
        ],
        total: 2,
      }]);

      const result = await handleToolCall('slack_search_messages', { keyword: 'hello' });

      expect(result.isError).toBeUndefined();
      expect(result.content[0].type).toBe('text');

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.success).toBe(true);
      expect(parsed.data.messages).toHaveLength(2);
      expect(parsed.data.query).toBe('hello');
      expect(parsed.pagination.total).toBe(2);
      expect(parsed.pagination.hasMore).toBe(false);
    });

    it('returns error when keyword is missing', async () => {
      const result = await handleToolCall('slack_search_messages', {});

      expect(result.isError).toBe(true);
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.success).toBe(false);
      expect(parsed.code).toBe('INVALID_ARGS');
    });

    it('handles search failure gracefully', async () => {
      mockGetSearchResults.mockRejectedValue(new Error('Search timed out'));

      const result = await handleToolCall('slack_search_messages', { keyword: 'test' });

      expect(result.isError).toBe(true);
      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.success).toBe(false);
      expect(parsed.error).toBe('Search timed out');
    });
  });

  // -------------------------------------------------------
  // 4. Unknown tool — error handling
  // -------------------------------------------------------
  describe('unknown tool', () => {
    it('returns isError for unknown tool names', async () => {
      const result = await handleToolCall('slack_nonexistent_tool', {});

      expect(result.isError).toBe(true);
      expect(result.content).toBeDefined();
      expect(result.content[0].type).toBe('text');

      const parsed = JSON.parse(result.content[0].text);
      expect(parsed.error).toContain('Unknown tool');
      expect(parsed.error).toContain('slack_nonexistent_tool');
    });
  });

  // -------------------------------------------------------
  // 5. Response format validation across tools
  // -------------------------------------------------------
  describe('response format consistency', () => {
    it('all tool responses have content array with {type, text} entries', async () => {
      mockConnect.mockResolvedValue({ targetId: 't1', targetTitle: 'Slack', targetUrl: 'https://app.slack.com' });
      mockGetChannels.mockResolvedValue([]);
      mockGetSearchResults.mockResolvedValue([{ query: 'test', messages: [], total: 0 }]);

      const results = await Promise.all([
        handleToolCall('slack_connect', {}),
        handleToolCall('slack_channel_list_joined', {}),
        handleToolCall('slack_search_messages', { keyword: 'test' }),
        handleToolCall('slack_nonexistent_tool', {}),
      ]);

      for (const result of results) {
        expect(result.content).toBeDefined();
        expect(Array.isArray(result.content)).toBe(true);
        for (const entry of result.content) {
          expect(entry.type).toBe('text');
          expect(typeof entry.text).toBe('string');
          expect(() => JSON.parse(entry.text)).not.toThrow();
        }
      }
    });
  });
});
