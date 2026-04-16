import type { ToolResponse } from '../../types.js';
import * as searchMessages from './search-messages.js';
import * as searchInChannel from './search-in-channel.js';
import * as searchByUser from './search-by-user.js';
import * as searchMentions from './search-mentions.js';
import * as searchMyReactions from './search-my-reactions.js';
import * as searchReactionsReceived from './search-reactions-received.js';
import * as searchUnansweredMentions from './search-unanswered-mentions.js';
import * as searchWithFilters from './search-with-filters.js';

export const definitions = [
  {
    name: 'slack_search_messages',
    description: 'Search messages across the entire workspace by keyword',
    inputSchema: {
      type: 'object' as const,
      properties: {
        keyword: { type: 'string', description: 'Keyword to search for' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['keyword'],
    },
  },
  {
    name: 'slack_search_in_channel',
    description: 'Search messages within a specific channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name to search in' },
        keyword: { type: 'string', description: 'Optional keyword to filter messages' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_search_by_user',
    description: 'Search messages by a specific user',
    inputSchema: {
      type: 'object' as const,
      properties: {
        user: { type: 'string', description: 'Username to search messages from' },
        keyword: { type: 'string', description: 'Optional keyword to filter messages' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['user'],
    },
  },
  {
    name: 'slack_search_mentions',
    description: 'Search for messages that mention the current user',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_search_my_reactions',
    description: 'Search messages that the current user has reacted to (uses reactions.list API)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reaction: { type: 'string', description: 'Filter by specific reaction emoji name (e.g., "thumbsup"). Omit to get all reacted messages.' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_search_reactions_received',
    description: 'Search for the current user\'s posts that received reactions from others',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reaction: { type: 'string', description: 'Filter by specific reaction emoji name (e.g., "thumbsup"). Omit to get all posts with any reaction.' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_search_unanswered_mentions',
    description: 'Search for unanswered mentions of the current user',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_search_with_filters',
    description: 'Advanced search with multiple filters: date range, reactions, file attachments, links, pinned, min replies, bot exclusion, regex',
    inputSchema: {
      type: 'object' as const,
      properties: {
        keyword: { type: 'string', description: 'Keyword to search for' },
        channel: { type: 'string', description: 'Channel name to search in' },
        from: { type: 'string', description: 'Username to filter by sender' },
        before: { type: 'string', description: 'Search before date (YYYY-MM-DD)' },
        after: { type: 'string', description: 'Search after date (YYYY-MM-DD)' },
        hasReaction: { type: 'string', description: 'Filter by reaction emoji name' },
        hasLink: { type: 'boolean', description: 'Filter messages containing links' },
        hasFile: { type: 'boolean', description: 'Filter messages with file attachments' },
        isPinned: { type: 'boolean', description: 'Filter pinned messages only' },
        excludeBots: { type: 'boolean', description: 'Exclude bot messages from results' },
        minReplies: { type: 'number', description: 'Minimum number of thread replies' },
        regexPattern: { type: 'string', description: 'Regex pattern to match message text' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
];

export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>> = {
  slack_search_messages: searchMessages.execute,
  slack_search_in_channel: searchInChannel.execute,
  slack_search_by_user: searchByUser.execute,
  slack_search_mentions: searchMentions.execute,
  slack_search_my_reactions: searchMyReactions.execute,
  slack_search_reactions_received: searchReactionsReceived.execute,
  slack_search_unanswered_mentions: searchUnansweredMentions.execute,
  slack_search_with_filters: searchWithFilters.execute,
};
