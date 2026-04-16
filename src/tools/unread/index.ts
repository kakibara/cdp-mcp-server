import type { ToolResponse } from '../../types.js';
import * as getAllUnread from './get-all-unread.js';
import * as getUnreadMessages from './get-unread-messages.js';
import * as getUnreadMentions from './get-unread-mentions.js';
import * as getReadPosition from './get-read-position.js';
import * as getDndSchedule from './get-dnd-schedule.js';

export const definitions = [
  {
    name: 'slack_unread_get_all',
    description: 'Get unread status for all channels (unread count, mention count)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_unread_get_messages',
    description: 'Get unread messages across all channels',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_unread_get_mentions',
    description: 'Get unread mentions list (messages mentioning @me)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_unread_get_read_position',
    description: 'Get channel read position (last read message timestamp)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID to get read position for' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_unread_get_dnd_schedule',
    description: 'Get Do Not Disturb (DND) schedule (start/end times, snooze status)',
    inputSchema: {
      type: 'object' as const,
      properties: {},
    },
  },
];

export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>> = {
  slack_unread_get_all: getAllUnread.execute,
  slack_unread_get_messages: getUnreadMessages.execute,
  slack_unread_get_mentions: getUnreadMentions.execute,
  slack_unread_get_read_position: getReadPosition.execute,
  slack_unread_get_dnd_schedule: getDndSchedule.execute,
};
