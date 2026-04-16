import type { ToolResponse } from '../../types.js';
import { getUsers } from '../../helpers/slack-store.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const query = args.query as string | undefined;
    if (!query) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'query' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const users = await getUsers();
    const lowerQuery = query.toLowerCase();
    const matched = users.filter(
      (u) =>
        u.name.toLowerCase().includes(lowerQuery) ||
        u.realName.toLowerCase().includes(lowerQuery),
    );

    const paginated = applyPagination(matched, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { users: paginated.items },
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
