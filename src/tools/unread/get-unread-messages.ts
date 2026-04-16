import type { ToolResponse, SlackMessage } from '../../types.js';
import { getUnreadCounts } from '../../helpers/slack-store.js';
import { navigateToChannel } from '../../helpers/slack-nav.js';
import { getVisibleMessages } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const unreadChannels = await getUnreadCounts();

    const allMessages: (SlackMessage & { fromChannel: string })[] = [];

    for (const ch of unreadChannels) {
      if (ch.unreadCount <= 0) continue;
      await navigateToChannel(ch.channelName);
      const messages = await getVisibleMessages(ch.unreadCount);
      for (const msg of messages) {
        allMessages.push({ ...msg, channelName: ch.channelName, fromChannel: ch.channelName });
      }
    }

    const paginated = applyPagination(allMessages, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { messages: paginated.items },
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
