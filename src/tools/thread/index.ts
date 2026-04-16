import type { ToolResponse } from '../../types.js';
import * as getReplies from './get-replies.js';
import * as listFollowing from './list-following.js';
import * as listParticipated from './list-participated.js';
import * as listUnread from './list-unread.js';
import * as getParticipants from './get-participants.js';

export const definitions = [
  {
    name: 'slack_thread_get_replies',
    description: 'Get all replies in a thread (requires channel and thread timestamp)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        threadTs: { type: 'string', description: 'Thread parent message timestamp' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['channel', 'threadTs'],
    },
  },
  {
    name: 'slack_thread_list_following',
    description: 'List threads the user is currently following',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_thread_list_participated',
    description: 'List threads the user has participated in (replied to)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_thread_list_unread',
    description: 'List threads with unread replies',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_thread_get_participants',
    description: 'Get the list of participants in a thread (requires channel and thread timestamp)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        threadTs: { type: 'string', description: 'Thread parent message timestamp' },
      },
      required: ['channel', 'threadTs'],
    },
  },
];

export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>> = {
  slack_thread_get_replies: getReplies.execute,
  slack_thread_list_following: listFollowing.execute,
  slack_thread_list_participated: listParticipated.execute,
  slack_thread_list_unread: listUnread.execute,
  slack_thread_get_participants: getParticipants.execute,
};
