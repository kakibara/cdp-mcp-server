import type { ToolResponse } from '../../types.js';
import { buildSearchQuery } from '../../helpers/search-query.js';
import { getSearchResults } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const project = args.project as string | undefined;
    const channels = args.channels as string[] | undefined;

    if (!project && (!channels || channels.length === 0)) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'project' または 'channels' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const after = args.after as string | undefined;
    const before = args.before as string | undefined;
    const allMessages: Array<{ channelName: string; userName: string; text: string; ts: string }> = [];

    if (channels && channels.length > 0) {
      // Search across specified channels
      for (const channel of channels) {
        const query = buildSearchQuery({ keyword: project, channel, after, before });
        const results = await getSearchResults(query, 50);
        const msgs = results.length > 0 ? results[0].messages : [];
        for (const m of msgs) {
          allMessages.push({
            channelName: m.channelName || channel,
            userName: m.userName,
            text: m.text,
            ts: m.ts,
          });
        }
      }
    } else {
      // Search workspace-wide for project name
      const query = buildSearchQuery({ keyword: project, after, before });
      const results = await getSearchResults(query, 100);
      const msgs = results.length > 0 ? results[0].messages : [];
      for (const m of msgs) {
        allMessages.push({
          channelName: m.channelName,
          userName: m.userName,
          text: m.text,
          ts: m.ts,
        });
      }
    }

    const paginated = applyPagination(allMessages, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { project: project ?? null, channels: channels ?? [], messages: paginated.items },
          pagination: {
            total: paginated.total,
            limit: (args.limit as number) ?? 20,
            offset: (args.offset as number) ?? 0,
            hasMore: paginated.hasMore,
          },
        }),
      }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
