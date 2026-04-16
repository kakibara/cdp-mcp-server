import * as connect from './connect.js';
import { definitions as searchDefinitions, handlers as searchHandlers } from './search/index.js';
import { definitions as channelDefinitions, handlers as channelHandlers } from './channel/index.js';
import { definitions as threadDefinitions, handlers as threadHandlers } from './thread/index.js';
import { definitions as dmDefinitions, handlers as dmHandlers } from './dm/index.js';
import { definitions as userDefinitions, handlers as userHandlers } from './user/index.js';
import { definitions as fileDefinitions, handlers as fileHandlers } from './file/index.js';
import { definitions as reactionDefinitions, handlers as reactionHandlers } from './reaction/index.js';
import { definitions as unreadDefinitions, handlers as unreadHandlers } from './unread/index.js';
import { definitions as savedDefinitions, handlers as savedHandlers } from './saved/index.js';
import { definitions as digestDefinitions, handlers as digestHandlers } from './digest/index.js';
import { definitions as actionDefinitions, handlers as actionHandlers } from './action/index.js';

export const toolDefinitions = [
  {
    name: 'slack_connect',
    description: 'Connect to Slack Desktop via CDP debug port',
    inputSchema: {
      type: 'object' as const,
      properties: {
        port: { type: 'number', description: 'Debug port (default: 9022)' },
        host: { type: 'string', description: 'Host (default: localhost, only localhost allowed)' },
        targetId: { type: 'string', description: 'Target ID to connect to (default: first page target)' },
      },
    },
  },
  ...searchDefinitions,
  ...channelDefinitions,
  ...threadDefinitions,
  ...dmDefinitions,
  ...userDefinitions,
  ...fileDefinitions,
  ...reactionDefinitions,
  ...unreadDefinitions,
  ...savedDefinitions,
  ...digestDefinitions,
  ...actionDefinitions,
];

const handlers: Record<string, (args: Record<string, unknown>) => Promise<any>> = {
  slack_connect: connect.execute,
  ...searchHandlers,
  ...channelHandlers,
  ...threadHandlers,
  ...dmHandlers,
  ...userHandlers,
  ...fileHandlers,
  ...reactionHandlers,
  ...unreadHandlers,
  ...savedHandlers,
  ...digestHandlers,
  ...actionHandlers,
};

export async function handleToolCall(name: string, args: Record<string, unknown>) {
  const handler = handlers[name];
  if (!handler) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: `Unknown tool: ${name}` }) }],
      isError: true,
    };
  }
  try {
    return await handler(args);
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
