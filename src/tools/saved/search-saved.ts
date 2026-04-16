import type { ToolResponse, SavedItem } from '../../types.js';
import { getChannels } from '../../helpers/slack-store.js';
import { applyPagination } from '../../helpers/pagination.js';
import { getSavedItems } from './list-saved.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const keyword = args.keyword as string | undefined;
    const after = args.after as string | undefined;
    const before = args.before as string | undefined;

    const channels = await getChannels();
    const channelMap = new Map(channels.map((ch) => [ch.id, ch.name]));

    let items = await getSavedItems(channelMap);

    if (keyword) {
      const lowerKeyword = keyword.toLowerCase();
      items = items.filter((item) => {
        if (item.message) {
          return item.message.text.toLowerCase().includes(lowerKeyword);
        }
        if (item.file) {
          return item.file.name.toLowerCase().includes(lowerKeyword);
        }
        return false;
      });
    }

    if (after) {
      const afterDate = new Date(after);
      items = items.filter((item) => {
        if (!item.savedAt) return false;
        return new Date(item.savedAt) >= afterDate;
      });
    }

    if (before) {
      const beforeDate = new Date(before);
      items = items.filter((item) => {
        if (!item.savedAt) return false;
        return new Date(item.savedAt) <= beforeDate;
      });
    }

    const paginated = applyPagination(items, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { savedItems: paginated.items },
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
