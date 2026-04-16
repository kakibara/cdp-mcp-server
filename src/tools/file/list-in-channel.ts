import type { ToolResponse } from '../../types.js';
import { buildSearchQuery } from '../../helpers/search-query.js';
import { getSearchResults } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channel = args.channel as string | undefined;
    if (!channel) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'channel' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const query = buildSearchQuery({ channel, hasFile: true });
    const results = await getSearchResults(query, 100);
    const messages = results.length > 0 ? results[0].messages : [];

    // Extract file references from messages
    const files = messages.flatMap((msg) =>
      msg.files.length > 0
        ? msg.files.map((f) => ({ ...f, sharedBy: msg.userName, sharedAt: msg.ts, channelName: msg.channelName }))
        : [{ id: '', name: msg.text, mimetype: '', size: 0, url: '', sharedBy: msg.userName, sharedAt: msg.ts, channelName: msg.channelName }]
    );

    const paginated = applyPagination(files, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { channel, files: paginated.items },
          pagination: { total: paginated.total, limit: (args.limit as number) ?? 20, offset: (args.offset as number) ?? 0, hasMore: paginated.hasMore },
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
