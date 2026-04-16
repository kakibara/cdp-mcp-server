import type { ToolResponse } from '../../types.js';
import * as getProfile from './get-profile.js';
import * as searchUsers from './search-users.js';
import * as getPresence from './get-presence.js';
import * as getStatus from './get-status.js';
import * as getTimezone from './get-timezone.js';
import * as listUsergroups from './list-usergroups.js';
import * as getUsergroupMembers from './get-usergroup-members.js';

export const definitions = [
  {
    name: 'slack_user_get_profile',
    description: 'Get user profile info (display name, email, title, icon)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        user: { type: 'string', description: 'Username or user ID to look up' },
      },
      required: ['user'],
    },
  },
  {
    name: 'slack_user_search',
    description: 'Search users by partial name or display name',
    inputSchema: {
      type: 'object' as const,
      properties: {
        query: { type: 'string', description: 'Partial name to search for' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['query'],
    },
  },
  {
    name: 'slack_user_get_presence',
    description: 'Get user presence status (online/offline/away)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        user: { type: 'string', description: 'Username or user ID' },
      },
      required: ['user'],
    },
  },
  {
    name: 'slack_user_get_status',
    description: 'Get user custom status (text and emoji)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        user: { type: 'string', description: 'Username or user ID' },
      },
      required: ['user'],
    },
  },
  {
    name: 'slack_user_get_timezone',
    description: 'Get user timezone info',
    inputSchema: {
      type: 'object' as const,
      properties: {
        user: { type: 'string', description: 'Username or user ID' },
      },
      required: ['user'],
    },
  },
  {
    name: 'slack_user_list_usergroups',
    description: 'List workspace user groups',
    inputSchema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_user_get_usergroup_members',
    description: 'Get members of a user group',
    inputSchema: {
      type: 'object' as const,
      properties: {
        usergroup: { type: 'string', description: 'User group name, handle, or ID' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['usergroup'],
    },
  },
];

export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>> = {
  slack_user_get_profile: getProfile.execute,
  slack_user_search: searchUsers.execute,
  slack_user_get_presence: getPresence.execute,
  slack_user_get_status: getStatus.execute,
  slack_user_get_timezone: getTimezone.execute,
  slack_user_list_usergroups: listUsergroups.execute,
  slack_user_get_usergroup_members: getUsergroupMembers.execute,
};
