import type { ToolResponse } from '../../types.js';
import * as listConversations from './list-conversations.js';
import * as getHistory from './get-history.js';
import * as listGroupDms from './list-group-dms.js';
import * as searchDms from './search-dms.js';
import * as listUnread from './list-unread.js';

export const definitions = [
  {
    name: 'slack_dm_list_conversations',
    description: 'List DM conversation partners with user info and unread counts',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_dm_get_history',
    description: 'Get DM message history with a specific user',
    inputSchema: {
      type: 'object' as const,
      properties: {
        user: { type: 'string', description: 'Username or user ID to get DM history with' },
        count: { type: 'number', description: 'Number of messages to retrieve (default: 50)' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['user'],
    },
  },
  {
    name: 'slack_dm_list_group_dms',
    description: 'List group DM conversations with member info',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_dm_search',
    description: 'Search within DMs by keyword',
    inputSchema: {
      type: 'object' as const,
      properties: {
        keyword: { type: 'string', description: 'Keyword to search for in DMs' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['keyword'],
    },
  },
  {
    name: 'slack_dm_list_unread',
    description: 'List unread DM conversations with unread counts',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
];

export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>> = {
  slack_dm_list_conversations: listConversations.execute,
  slack_dm_get_history: getHistory.execute,
  slack_dm_list_group_dms: listGroupDms.execute,
  slack_dm_search: searchDms.execute,
  slack_dm_list_unread: listUnread.execute,
};
