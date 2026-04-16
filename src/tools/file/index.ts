import type { ToolResponse } from '../../types.js';
import * as listInChannel from './list-in-channel.js';
import * as searchFiles from './search-files.js';
import * as listByUser from './list-by-user.js';
import * as getFileInfo from './get-file-info.js';
import * as listLinks from './list-links.js';
import * as listCanvas from './list-canvas.js';

export const definitions = [
  {
    name: 'slack_file_list_in_channel',
    description: 'List files shared in a specific channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name to list files from' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_file_search',
    description: 'Search files across the workspace by keyword',
    inputSchema: {
      type: 'object' as const,
      properties: {
        keyword: { type: 'string', description: 'Keyword to search for in files' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['keyword'],
    },
  },
  {
    name: 'slack_file_list_by_user',
    description: 'List files shared by a specific user',
    inputSchema: {
      type: 'object' as const,
      properties: {
        user: { type: 'string', description: 'Username or user ID to list files from' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['user'],
    },
  },
  {
    name: 'slack_file_get_info',
    description: 'Get file details (name, size, type, shared channels, download URL)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        fileId: { type: 'string', description: 'File ID to get details for' },
      },
      required: ['fileId'],
    },
  },
  {
    name: 'slack_file_list_links',
    description: 'List shared links in a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name to list links from' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_file_list_canvas',
    description: 'List Canvas documents or get specific Canvas content by ID',
    inputSchema: {
      type: 'object' as const,
      properties: {
        canvasId: { type: 'string', description: 'Canvas ID to get content for (omit to list all)' },
        limit: { type: 'number', description: 'Max results to return when listing (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
];

export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>> = {
  slack_file_list_in_channel: listInChannel.execute,
  slack_file_search: searchFiles.execute,
  slack_file_list_by_user: listByUser.execute,
  slack_file_get_info: getFileInfo.execute,
  slack_file_list_links: listLinks.execute,
  slack_file_list_canvas: listCanvas.execute,
};
