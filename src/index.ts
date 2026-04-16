#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { toolDefinitions, handleToolCall } from './tools/index.js';
import { CdpClient } from './cdp-client.js';

const server = new Server(
  { name: 'slack-mcp-server', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: toolDefinitions,
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  return handleToolCall(name, (args ?? {}) as Record<string, unknown>);
});

// Cleanup on exit
async function cleanup() {
  const cdp = CdpClient.getInstance();
  if (cdp.isConnected()) {
    await cdp.disconnect();
  }
  process.exit(0);
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

// Start server
const transport = new StdioServerTransport();
server.connect(transport).then(async () => {
  console.error('Slack MCP Server running on stdio');

  // Best-effort auto-connect to Slack Desktop on port 9022
  try {
    const cdp = CdpClient.getInstance();
    await cdp.connect({ port: 9022 });
    console.error('Auto-connected to Slack Desktop on port 9022');
  } catch {
    // Connection failed — tools will return errors when called without a connection
    console.error('Auto-connect to port 9022 failed. Use slack_connect tool to connect manually.');
  }
});
