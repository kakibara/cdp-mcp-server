import type { ToolResponse } from '../../types.js';
import { buildSearchQuery } from '../../helpers/search-query.js';
import { getSearchResults } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

const DECISION_KEYWORDS = ['決定', '決まった', 'decided', 'agreed'];

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channel = args.channel as string | undefined;
    if (!channel) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'channel' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const after = args.after as string | undefined;
    const before = args.before as string | undefined;

    const allDecisions: Array<{ keyword: string; userName: string; text: string; ts: string; channelName: string }> = [];

    for (const keyword of DECISION_KEYWORDS) {
      const query = buildSearchQuery({ keyword, channel, after, before });
      const results = await getSearchResults(query, 50);
      const msgs = results.length > 0 ? results[0].messages : [];
      for (const m of msgs) {
        allDecisions.push({
          keyword,
          userName: m.userName,
          text: m.text,
          ts: m.ts,
          channelName: m.channelName || channel,
        });
      }
    }

    const paginated = applyPagination(allDecisions, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: {
            channel,
            keywords: DECISION_KEYWORDS,
            totalDecisions: allDecisions.length,
            decisions: paginated.items,
          },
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
