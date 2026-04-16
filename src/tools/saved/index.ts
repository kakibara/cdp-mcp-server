import type { ToolResponse } from '../../types.js';
import * as listSaved from './list-saved.js';
import * as searchSaved from './search-saved.js';
import * as listByChannel from './list-by-channel.js';

export const definitions = [
  {
    name: 'slack_saved_list',
    description: 'List all saved (bookmarked) items for the current user',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_saved_search',
    description: 'Search within saved items by keyword and/or date range',
    inputSchema: {
      type: 'object' as const,
      properties: {
        keyword: { type: 'string', description: 'Keyword to search for in saved item text or file name' },
        after: { type: 'string', description: 'Filter items saved after this date (YYYY-MM-DD)' },
        before: { type: 'string', description: 'Filter items saved before this date (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_saved_list_by_channel',
    description: 'List saved items grouped by channel',
    inputSchema: {
      type: 'object' as const,
      properties: {},
    },
  },
];

export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>> = {
  slack_saved_list: listSaved.execute,
  slack_saved_search: searchSaved.execute,
  slack_saved_list_by_channel: listByChannel.execute,
};
