import type { ToolResponse } from '../../types.js';
import { getChannel } from '../../helpers/slack-store.js';
import { navigateToChannel, focusMessageInput, typeAndSend } from '../../helpers/slack-nav.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channel = args.channel as string | undefined;
    const text = args.text as string | undefined;
    const scheduledTime = args.scheduledTime as string | undefined;
    if (!channel) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'channel' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }
    if (!text) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'text' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }
    if (!scheduledTime) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'scheduledTime' は必須です", code: 'INVALID_ARGS' }) }],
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
    await focusMessageInput();
    // Use Slack's /remind command to schedule the message
    await typeAndSend(`/remind #${ch.name} "${text}" ${scheduledTime}`);

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { channel: ch.name, message: text, scheduledTime } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
