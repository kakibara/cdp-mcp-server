import type { ToolResponse } from '../../types.js';
import * as getReactions from './get-reactions.js';
import * as searchByReaction from './search-by-reaction.js';
import * as getStats from './get-stats.js';
import * as getUserStats from './get-user-stats.js';
import * as findUnreacted from './find-unreacted.js';

export const definitions = [
  {
    name: 'slack_reaction_get',
    description: 'Get all reactions on a specific message (requires channel and message timestamp)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name where the message is located' },
        messageTs: { type: 'string', description: 'Timestamp of the message to get reactions for' },
      },
      required: ['channel', 'messageTs'],
    },
  },
  {
    name: 'slack_reaction_search',
    description: 'Search messages by reaction emoji name across the workspace',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reaction: { type: 'string', description: 'Reaction emoji name to search for (without colons)' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['reaction'],
    },
  },
  {
    name: 'slack_reaction_stats',
    description: 'Get reaction statistics for a channel over a period (reaction usage counts)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name to get reaction stats for' },
        from: { type: 'string', description: 'Start date for the period (YYYY-MM-DD)' },
        to: { type: 'string', description: 'End date for the period (YYYY-MM-DD)' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_reaction_user_stats',
    description: 'Get reaction statistics for a user (reactions received on their messages)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        user: { type: 'string', description: 'Username or user ID to get reaction stats for' },
      },
      required: ['user'],
    },
  },
  {
    name: 'slack_reaction_find_unreacted',
    description: 'Find messages with no reactions in a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name to search for unreacted messages' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['channel'],
    },
  },
];

export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>> = {
  slack_reaction_get: getReactions.execute,
  slack_reaction_search: searchByReaction.execute,
  slack_reaction_stats: getStats.execute,
  slack_reaction_user_stats: getUserStats.execute,
  slack_reaction_find_unreacted: findUnreacted.execute,
};
