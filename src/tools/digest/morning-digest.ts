import type { ToolResponse } from '../../types.js';
import { getUnreadCounts } from '../../helpers/slack-store.js';
import { buildSearchQuery } from '../../helpers/search-query.js';
import { navigateToChannel } from '../../helpers/slack-nav.js';
import { getSearchResults, getVisibleMessages } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    // Get all unread channels
    const unreadChannels = await getUnreadCounts();

    // Sort by unread count descending to prioritize busiest channels
    const sorted = [...unreadChannels].sort((a, b) => b.unreadCount - a.unreadCount);

    const maxChannels = (args.maxChannels as number) ?? 5;
    const topChannels = sorted.slice(0, maxChannels);

    // Collect messages from top unread channels
    const channelSummaries: Array<{
      channelName: string;
      unreadCount: number;
      unreadMentionCount: number;
      recentMessages: Array<{ userName: string; text: string; ts: string }>;
    }> = [];

    for (const ch of topChannels) {
      await navigateToChannel(ch.channelName);
      const messages = await getVisibleMessages(10);
      channelSummaries.push({
        channelName: ch.channelName,
        unreadCount: ch.unreadCount,
        unreadMentionCount: ch.unreadMentionCount,
        recentMessages: messages.map((m) => ({
          userName: m.userName,
          text: m.text,
          ts: m.ts,
        })),
      });
    }

    const paginated = applyPagination(channelSummaries, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: {
            totalUnreadChannels: unreadChannels.length,
            channels: paginated.items,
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
