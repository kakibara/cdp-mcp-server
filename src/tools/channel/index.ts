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
    name: 'slack_channel_search',
    description: 'Find channels by keyword. Searches across channel name, normalized name, topic, and purpose. Includes BOTH public and private channels the user has access to. Use this tool first when looking for any channel.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        category: { type: 'string', description: 'Keyword to search for in channel name, topic, or purpose (partial match, case-insensitive)' },
        prefix: { type: 'string', description: 'Filter channels whose name starts with this prefix' },
        includeArchived: { type: 'boolean', description: 'Include archived channels (default: false)' },
        limit: { type: 'number', description: 'Max results (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_channel_list_joined',
    description: 'List channels the user has joined. Includes public and private channels. Use type filter to narrow down.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        type: { type: 'string', description: '"public", "private", or "all" (default: "all")' },
        limit: { type: 'number', description: 'Max results (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_channel_list_public',
    description: 'List public channels the user has NOT joined (for discovering new channels to join)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_channel_get_messages',
    description: 'Get recent messages from a channel. Requires channel name or ID.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name or ID' },
        count: { type: 'number', description: 'Number of messages to retrieve (default: 50)' },
        before: { type: 'string', description: 'Get messages before this timestamp' },
        after: { type: 'string', description: 'Get messages after this timestamp' },
        limit: { type: 'number', description: 'Max results (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_channel_get_info',
    description: 'Get channel details: topic, purpose, member count, privacy status',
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
    description: 'Get pinned items in a channel',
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
    description: 'Get bookmarks saved in a channel',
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
        limit: { type: 'number', description: 'Max results (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['channel'],
    },
  },
];

export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>> = {
  slack_channel_search: searchChannels.execute,
  slack_channel_list_joined: listJoined.execute,
  slack_channel_list_public: listPublic.execute,
  slack_channel_get_messages: getMessages.execute,
  slack_channel_get_info: getInfo.execute,
  slack_channel_get_pins: getPins.execute,
  slack_channel_get_bookmarks: getBookmarks.execute,
  slack_channel_get_members: getMembers.execute,
};
