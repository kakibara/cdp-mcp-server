import { ToolResponse } from '../../types.js';
import { navigateToChannel } from '../../helpers/slack-nav.js';
import { getVisibleMessages } from '../../helpers/slack-dom.js';
import { getChannel } from '../../helpers/slack-store.js';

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

    const from = (args.from as string) || '';
    const to = (args.to as string) || '';

    await navigateToChannel(ch.name);
    const messages = await getVisibleMessages(100);

    // Aggregate reaction counts from visible messages
    const reactionMap: Record<string, number> = {};
    for (const msg of messages) {
      for (const r of msg.reactions) {
        if (r.name) {
          reactionMap[r.name] = (reactionMap[r.name] || 0) + r.count;
        }
      }
    }

    const reactions = Object.entries(reactionMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: {
            channelName: ch.name,
            period: { from, to },
            reactions,
            messageCount: messages.length,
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
