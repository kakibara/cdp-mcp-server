import type { ToolResponse } from '../../types.js';
import { getChannel } from '../../helpers/slack-store.js';
import { navigateToChannel } from '../../helpers/slack-nav.js';
import { getVisibleMessages } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channel = args.channel as string | undefined;
    if (!channel) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'channel' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const ch = await getChannel(channel);
    if (!ch) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: `チャンネル '${channel}' が見つかりません`, code: 'CHANNEL_NOT_FOUND' }) }],
        isError: true,
      };
    }

    await navigateToChannel(ch.name);
    const count = (args.count as number) ?? 50;
    const messages = await getVisibleMessages(count);

    const before = args.before as string | undefined;
    const after = args.after as string | undefined;
    let filtered = messages;
    if (before || after) {
      filtered = messages.filter((m) => {
        if (!m.ts) return true;
        if (before && m.ts > before) return false;
        if (after && m.ts < after) return false;
        return true;
      });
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
          data: { channel: ch.name, messages: paginated.items },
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
