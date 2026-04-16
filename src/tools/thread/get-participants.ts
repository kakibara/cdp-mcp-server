import type { ToolResponse } from '../../types.js';
import { getChannel } from '../../helpers/slack-store.js';
import { navigateToChannel } from '../../helpers/slack-nav.js';
import { getThreadReplies } from '../../helpers/slack-dom.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channel = args.channel as string | undefined;
    if (!channel) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'channel' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const threadTs = args.threadTs as string | undefined;
    if (!threadTs) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'threadTs' は必須です", code: 'INVALID_ARGS' }) }],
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

    // Click on the thread to open the thread panel
    const cdp = CdpClient.getInstance();
    await cdp.evaluateWithTimeout(`(function() {
      var msg = document.querySelector('[data-ts="${threadTs}"]')
        || document.querySelector('.c-message_kit__message[data-ts="${threadTs}"]');
      if (msg) {
        var replyBtn = msg.querySelector('.c-message__reply_count, [data-qa="reply_count"], .p-message_thread_link');
        if (replyBtn) { replyBtn.click(); return true; }
        msg.click();
        return true;
      }
      return false;
    })()`);

    await new Promise(resolve => setTimeout(resolve, 500));

    const replies = await getThreadReplies();

    // Extract unique participants from replies
    const participantMap = new Map<string, string>();
    for (const reply of replies) {
      if (reply.userName && !participantMap.has(reply.userName)) {
        participantMap.set(reply.userName, reply.userId);
      }
    }

    const participants = Array.from(participantMap.entries()).map(([userName, userId]) => ({
      userId,
      userName,
    }));

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { channel: ch.name, threadTs, participants, participantCount: participants.length },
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
