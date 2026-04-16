import type { ToolResponse } from '../../types.js';
import { buildSearchQuery } from '../../helpers/search-query.js';
import { getSearchResults } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

const FAQ_PATTERNS = ['?', '教えて', 'how to', 'どうすれば', 'やり方'];

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const keyword = args.keyword as string | undefined;
    const channel = args.channel as string | undefined;
    const after = args.after as string | undefined;
    const before = args.before as string | undefined;

    const allQuestions: Array<{ pattern: string; userName: string; text: string; ts: string; channelName: string; replyCount: number }> = [];

    for (const pattern of FAQ_PATTERNS) {
      const searchKeyword = keyword ? `${keyword} ${pattern}` : pattern;
      const query = buildSearchQuery({ keyword: searchKeyword, channel, after, before });
      const results = await getSearchResults(query, 30);
      const msgs = results.length > 0 ? results[0].messages : [];
      for (const m of msgs) {
        allQuestions.push({
          pattern,
          userName: m.userName,
          text: m.text,
          ts: m.ts,
          channelName: m.channelName,
          replyCount: m.replyCount,
        });
      }
    }

    // Sort by reply count descending (more replies = more FAQ-like)
    allQuestions.sort((a, b) => b.replyCount - a.replyCount);

    const paginated = applyPagination(allQuestions, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: {
            patterns: FAQ_PATTERNS,
            totalQuestions: allQuestions.length,
            questions: paginated.items,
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
