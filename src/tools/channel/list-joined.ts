import type { ToolResponse } from '../../types.js';
import { getChannels } from '../../helpers/slack-store.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channels = await getChannels();
    const type = (args.type as string) ?? 'all';
    let joined = channels.filter((ch) => ch.isMember);

    if (type === 'public') {
      joined = joined.filter((ch) => !ch.isPrivate);
    } else if (type === 'private') {
      joined = joined.filter((ch) => ch.isPrivate);
    }

    const paginated = applyPagination(joined, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { channels: paginated.items },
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
