import type { ToolResponse } from '../../types.js';
import { buildSearchQuery } from '../../helpers/search-query.js';
import { getSearchResults } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const question = args.question as string | undefined;
    if (!question) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'question' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const channel = args.channel as string | undefined;

    // Extract key terms from the question for search
    const query = buildSearchQuery({ keyword: question, channel });
    const results = await getSearchResults(query, 100);
    const messages = results.length > 0 ? results[0].messages : [];

    // Filter to messages that look like questions (contain ? or question patterns)
    const questionPatterns = ['?', '？', '教えて', 'どうすれば', 'how to', 'how do', 'what is', 'why'];
    const similarQuestions = messages.filter((m) =>
      questionPatterns.some((p) => m.text.toLowerCase().includes(p))
    );

    const mapped = similarQuestions.map((m) => ({
      channelName: m.channelName,
      userName: m.userName,
      text: m.text,
      ts: m.ts,
      replyCount: m.replyCount,
    }));

    const paginated = applyPagination(mapped, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: {
            originalQuestion: question,
            totalSimilar: similarQuestions.length,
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
