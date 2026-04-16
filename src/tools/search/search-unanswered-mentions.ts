import { ToolResponse } from '../../types.js';
import { getSearchResults } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';
import { getCurrentUser } from '../../helpers/slack-store.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const currentUser = await getCurrentUser();
    const query = `@${currentUser.name}`;
    const results = await getSearchResults(query, 100);
    const allMessages = results.length > 0 ? results[0].messages : [];

    // Filter to messages with no replies (unanswered)
    const unanswered = allMessages.filter((msg) => msg.replyCount === 0);
    const paginated = applyPagination(unanswered, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { query, messages: paginated.items },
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
