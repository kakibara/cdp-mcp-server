import type { ToolResponse } from '../../types.js';
import * as getMessages from './get-messages.js';
import * as getInfo from './get-info.js';
import * as getPins from './get-pins.js';
import * as getBookmarks from './get-bookmarks.js';
import * as getMembers from './get-members.js';
import * as listJoined from './list-joined.js';
import * as listPublic from './list-public.js';
import * as searchChannels from './search-channels.js';

export const definitions = [
  {
    name: 'slack_channel_get_messages',
    description: 'Get latest messages from a channel (with optional count or date range)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        count: { type: 'number', description: 'Number of messages to retrieve (default: 50)' },
        before: { type: 'string', description: 'Get messages before this timestamp' },
        after: { type: 'string', description: 'Get messages after this timestamp' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_channel_get_info',
    description: 'Get channel topic and description',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_channel_get_pins',
    description: 'Get pinned items list for a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_channel_get_bookmarks',
    description: 'Get bookmarks list for a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_channel_get_members',
    description: 'Get member list and count for a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_channel_list_joined',
    description: 'List all channels the user has joined',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_channel_list_public',
    description: 'List public channels the user has not joined',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_channel_search',
    description: 'Search channels by prefix, category, or including archived channels',
    inputSchema: {
      type: 'object' as const,
      properties: {
        prefix: { type: 'string', description: 'Channel name prefix to filter by' },
        category: { type: 'string', description: 'Category keyword to match in name, topic, or purpose' },
        includeArchived: { type: 'boolean', description: 'Include archived channels (default: false)' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
];

export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>> = {
  slack_channel_get_messages: getMessages.execute,
  slack_channel_get_info: getInfo.execute,
  slack_channel_get_pins: getPins.execute,
  slack_channel_get_bookmarks: getBookmarks.execute,
  slack_channel_get_members: getMembers.execute,
  slack_channel_list_joined: listJoined.execute,
  slack_channel_list_public: listPublic.execute,
  slack_channel_search: searchChannels.execute,
};
