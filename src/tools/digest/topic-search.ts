import type { ToolResponse } from '../../types.js';
import { buildSearchQuery } from '../../helpers/search-query.js';
import { getSearchResults } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const topic = args.topic as string | undefined;
    if (!topic) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'topic' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const after = args.after as string | undefined;
    const before = args.before as string | undefined;

    const query = buildSearchQuery({ keyword: topic, after, before });
    const results = await getSearchResults(query, 100);
    const messages = results.length > 0 ? results[0].messages : [];

    // Group messages by channel
    const byChannel: Record<string, Array<{ userName: string; text: string; ts: string }>> = {};
    for (const m of messages) {
      const ch = m.channelName || 'unknown';
      if (!byChannel[ch]) byChannel[ch] = [];
      byChannel[ch].push({ userName: m.userName, text: m.text, ts: m.ts });
    }

    const channelResults = Object.entries(byChannel).map(([channelName, msgs]) => ({
      channelName,
      messageCount: msgs.length,
      messages: msgs,
    }));

    const paginated = applyPagination(channelResults, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { topic, totalMessages: messages.length, channels: paginated.items },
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
