import type { ToolResponse } from '../../types.js';
import * as searchWithFilters from './search-with-filters.js';
import * as searchMentions from './search-mentions.js';
import * as searchMyReactions from './search-my-reactions.js';
import * as searchReactionsReceived from './search-reactions-received.js';
import * as searchUnansweredMentions from './search-unanswered-mentions.js';

export const definitions = [
  {
    name: 'slack_search',
    description: 'Search messages across the workspace. Supports keyword, channel filter, user filter, date range, reactions, files, links, pinned, and more. This is the primary search tool — use it for any message search need.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        keyword: { type: 'string', description: 'Keyword or phrase to search for' },
        channel: { type: 'string', description: 'Limit search to a specific channel name' },
        from: { type: 'string', description: 'Limit search to messages from a specific username' },
        before: { type: 'string', description: 'Messages before this date (YYYY-MM-DD)' },
        after: { type: 'string', description: 'Messages after this date (YYYY-MM-DD)' },
        hasReaction: { type: 'string', description: 'Filter by reaction emoji name (e.g., "thumbsup")' },
        hasLink: { type: 'boolean', description: 'Only messages containing links' },
        hasFile: { type: 'boolean', description: 'Only messages with file attachments' },
        isPinned: { type: 'boolean', description: 'Only pinned messages' },
        excludeBots: { type: 'boolean', description: 'Exclude bot messages' },
        minReplies: { type: 'number', description: 'Minimum thread reply count' },
        regexPattern: { type: 'string', description: 'Regex pattern to match message text' },
        limit: { type: 'number', description: 'Max results (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_search_mentions',
    description: 'Get messages that mention the current user (@ mentions and DMs sent to me)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_search_unanswered_mentions',
    description: 'Get mentions of the current user that have no replies yet',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_search_my_reactions',
    description: 'Get messages that the current user has reacted to. Scans recent channel history to find messages where the user added a reaction.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        reaction: { type: 'string', description: 'Filter by specific emoji name (e.g., "thumbsup"). Omit for all reactions.' },
        limit: { type: 'number', description: 'Max results (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_search_reactions_received',
    description: "Get the current user's own posts that received reactions from others",
    inputSchema: {
      type: 'object' as const,
      properties: {
        reaction: { type: 'string', description: 'Filter by specific emoji name (e.g., "thumbsup"). Omit for all reactions.' },
        limit: { type: 'number', description: 'Max results (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
];

export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>> = {
  slack_search: searchWithFilters.execute,
  slack_search_mentions: searchMentions.execute,
  slack_search_unanswered_mentions: searchUnansweredMentions.execute,
  slack_search_my_reactions: searchMyReactions.execute,
  slack_search_reactions_received: searchReactionsReceived.execute,
};
