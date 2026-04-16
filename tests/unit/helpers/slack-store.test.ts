import { describe, it, expect, vi, beforeEach } from 'vitest';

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

import {
  getChannels,
  getChannel,
  getUsers,
  getUser,
  getCurrentUser,
  getUnreadCounts,
  getTeamId,
  getReduxState,
  getSlackContext,
  slackApiCall,
} from '../../../src/helpers/slack-store.js';

beforeEach(() => {
  vi.clearAllMocks();
});

// Helper to mock getSlackContext (fiber store) response
function mockFiberContext(ctx: { token: string; teamId: string; userId: string }) {
  mockEvaluateWithTimeout.mockResolvedValue(JSON.stringify(ctx));
}

// Helper to mock slackApiCall (fetch via Runtime.evaluate) response
function mockApiResponse(data: any) {
  mockRuntimeEvaluate.mockResolvedValue({
    result: { value: JSON.stringify(data) },
  });
}

describe('slack-store helpers', () => {
  describe('getSlackContext', () => {
    it('returns token, teamId, userId from fiber store', async () => {
      mockFiberContext({ token: 'xoxc-123', teamId: 'T12345', userId: 'U99' });
      const ctx = await getSlackContext();
      expect(ctx).toEqual({ token: 'xoxc-123', teamId: 'T12345', userId: 'U99' });
    });

    it('throws ReduxAccessError when fiber store not found', async () => {
      mockEvaluateWithTimeout.mockResolvedValue(JSON.stringify({ error: 'no store' }));
      await expect(getSlackContext()).rejects.toThrow('Redux store access failed');
    });

    it('throws ReduxAccessError on CDP failure', async () => {
      mockEvaluateWithTimeout.mockRejectedValue(new Error('eval failed'));
      await expect(getSlackContext()).rejects.toThrow('CDP evaluation failed');
    });
  });

  describe('slackApiCall', () => {
    it('calls fetch via CDP and returns parsed response', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockApiResponse({ ok: true, channels: [{ id: 'C1' }] });

      const result = await slackApiCall('conversations.list', { types: 'public_channel' });
      expect(result).toEqual({ ok: true, channels: [{ id: 'C1' }] });
      expect(mockRuntimeEvaluate).toHaveBeenCalledTimes(1);
    });

    it('throws on API error response', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockApiResponse({ ok: false, error: 'channel_not_found' });

      await expect(slackApiCall('conversations.info', { channel: 'C999' }))
        .rejects.toThrow('channel_not_found');
    });
  });

  describe('getTeamId', () => {
    it('returns team ID from context', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T12345', userId: 'U1' });
      const result = await getTeamId();
      expect(result).toBe('T12345');
    });

    it('throws ReduxAccessError on failure', async () => {
      mockEvaluateWithTimeout.mockRejectedValue(new Error('eval failed'));
      await expect(getTeamId()).rejects.toThrow('CDP evaluation failed');
    });
  });

  describe('getReduxState', () => {
    it('returns full state when no path given', async () => {
      mockEvaluateWithTimeout.mockResolvedValue('{"channels":{},"members":{}}');
      const result = await getReduxState();
      expect(result).toEqual({ channels: {}, members: {} });
    });

    it('returns nested state when path is given', async () => {
      mockEvaluateWithTimeout.mockResolvedValue('{"C1":{"id":"C1","name":"general"}}');
      const result = await getReduxState('channels');
      expect(result).toEqual({ C1: { id: 'C1', name: 'general' } });
    });

    it('throws ReduxAccessError on failure', async () => {
      mockEvaluateWithTimeout.mockRejectedValue(new Error('eval failed'));
      await expect(getReduxState()).rejects.toThrow('Redux store not found');
    });
  });

  describe('getChannels', () => {
    it('returns parsed channel list from API', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockApiResponse({
        ok: true,
        channels: [
          { id: 'C1', name: 'general', is_private: false, is_archived: false, is_member: true, topic: { value: '' }, purpose: { value: '' }, num_members: 5, unread_count: 0, unread_count_display: 0, last_read: '' },
        ],
      });
      const result = await getChannels();
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('general');
      expect(result[0].id).toBe('C1');
    });

    it('throws on API failure', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockApiResponse({ ok: false, error: 'not_authed' });
      await expect(getChannels()).rejects.toThrow('not_authed');
    });
  });

  describe('getChannel', () => {
    it('finds channel by ID via conversations.info', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockApiResponse({
        ok: true,
        channel: { id: 'C1', name: 'general', is_private: false, is_archived: false, is_member: true, topic: { value: '' }, purpose: { value: '' }, num_members: 5, unread_count: 0, unread_count_display: 0, last_read: '' },
      });
      const result = await getChannel('C1');
      expect(result).not.toBeNull();
      expect(result!.name).toBe('general');
    });

    it('returns null when channel not found', async () => {
      // First call (conversations.info) fails, second call (conversations.list) returns empty
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockRuntimeEvaluate
        .mockResolvedValueOnce({ result: { value: JSON.stringify({ ok: false, error: 'channel_not_found' }) } })
        .mockResolvedValueOnce({ result: { value: JSON.stringify({ ok: true, channels: [] }) } });
      const result = await getChannel('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('getUsers', () => {
    it('returns parsed user list from API', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockApiResponse({
        ok: true,
        members: [
          { id: 'U1', name: 'alice', real_name: 'Alice', profile: { real_name: 'Alice', email: 'alice@test.com', title: 'Dev' }, tz: 'UTC', tz_offset: 0, is_bot: false, presence: 'active' },
        ],
      });
      const result = await getUsers();
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('alice');
    });

    it('throws on API failure', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockApiResponse({ ok: false, error: 'not_authed' });
      await expect(getUsers()).rejects.toThrow('not_authed');
    });
  });

  describe('getUser', () => {
    it('finds user by ID via users.info', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockApiResponse({
        ok: true,
        user: { id: 'U1', name: 'alice', profile: { real_name: 'Alice', email: '' }, tz: '', tz_offset: 0, is_bot: false, presence: 'active' },
      });
      const result = await getUser('U1');
      expect(result).not.toBeNull();
      expect(result!.name).toBe('alice');
    });

    it('returns null when user not found', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockRuntimeEvaluate
        .mockResolvedValueOnce({ result: { value: JSON.stringify({ ok: false, error: 'user_not_found' }) } })
        .mockResolvedValueOnce({ result: { value: JSON.stringify({ ok: true, members: [] }) } });
      const result = await getUser('nobody');
      expect(result).toBeNull();
    });
  });

  describe('getCurrentUser', () => {
    it('returns current user data', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockApiResponse({
        ok: true,
        user: { id: 'U1', name: 'alice', profile: { real_name: 'Alice', email: 'alice@test.com' }, tz: 'UTC', tz_offset: 0, is_bot: false, presence: 'active' },
      });
      const result = await getCurrentUser();
      expect(result.id).toBe('U1');
      expect(result.name).toBe('alice');
    });

    it('throws on API failure', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockApiResponse({ ok: false, error: 'user_not_found' });
      await expect(getCurrentUser()).rejects.toThrow('user_not_found');
    });
  });

  describe('getUnreadCounts', () => {
    it('returns unread info list from API', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockApiResponse({
        ok: true,
        channels: [
          { id: 'C1', name: 'general', unread_count: 5, unread_count_display: 2, last_read: '123.456' },
          { id: 'C2', name: 'random', unread_count: 0, unread_count_display: 0, last_read: '' },
        ],
      });
      const result = await getUnreadCounts();
      expect(result).toHaveLength(1);
      expect(result[0].channelId).toBe('C1');
      expect(result[0].unreadCount).toBe(5);
    });

    it('throws on API failure', async () => {
      mockFiberContext({ token: 'xoxc-tok', teamId: 'T1', userId: 'U1' });
      mockApiResponse({ ok: false, error: 'not_authed' });
      await expect(getUnreadCounts()).rejects.toThrow('not_authed');
    });
  });
});
