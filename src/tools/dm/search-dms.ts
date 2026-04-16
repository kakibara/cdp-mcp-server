import type { ToolResponse } from '../../types.js';
import { getSearchResults } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const keyword = args.keyword as string | undefined;
    if (!keyword) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'keyword' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    // Use Slack search with "is:dm" modifier to restrict to DMs
    const query = `${keyword} is:dm`;
    const results = await getSearchResults(query, 100);
    const messages = results.length > 0 ? results[0].messages : [];

    const paginated = applyPagination(messages, {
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
