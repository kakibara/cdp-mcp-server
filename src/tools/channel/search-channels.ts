import type { ToolResponse } from '../../types.js';
import { getChannels } from '../../helpers/slack-store.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const prefix = args.prefix as string | undefined;
    const category = args.category as string | undefined;
    const includeArchived = (args.includeArchived as boolean) ?? false;

    const channels = await getChannels();
    let filtered = channels;

    if (!includeArchived) {
      filtered = filtered.filter((ch) => !ch.isArchived);
    }

    if (prefix) {
      const lowerPrefix = prefix.toLowerCase();
      filtered = filtered.filter((ch) =>
        ch.name.toLowerCase().startsWith(lowerPrefix) ||
        (ch.nameNormalized ?? '').toLowerCase().startsWith(lowerPrefix),
      );
    }

    if (category) {
      const lowerCategory = category.toLowerCase();
      filtered = filtered.filter((ch) =>
        ch.name.toLowerCase().includes(lowerCategory) ||
        (ch.nameNormalized ?? '').toLowerCase().includes(lowerCategory) ||
        ch.topic.toLowerCase().includes(lowerCategory) ||
        ch.purpose.toLowerCase().includes(lowerCategory),
      );
    }

    const paginated = applyPagination(filtered, {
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
