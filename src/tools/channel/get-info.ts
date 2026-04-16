import type { ToolResponse } from '../../types.js';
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

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: {
            id: ch.id,
            name: ch.name,
            topic: ch.topic,
            purpose: ch.purpose,
            isPrivate: ch.isPrivate,
            isArchived: ch.isArchived,
            isMember: ch.isMember,
            memberCount: ch.memberCount,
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
