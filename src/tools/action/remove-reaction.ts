import type { ToolResponse } from '../../types.js';
import { getChannel } from '../../helpers/slack-store.js';
import { navigateToChannel } from '../../helpers/slack-nav.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channel = args.channel as string | undefined;
    const messageTs = args.messageTs as string | undefined;
    const reaction = args.reaction as string | undefined;
    if (!channel) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'channel' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }
    if (!messageTs) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'messageTs' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }
    if (!reaction) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'reaction' は必須です", code: 'INVALID_ARGS' }) }],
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

    const emojiName = reaction.replace(/:/g, '');
    const cdp = CdpClient.getInstance();
    // Find the message and click the existing reaction to toggle it off
    const removed = await cdp.evaluateWithTimeout(`(function() {
      var msgs = document.querySelectorAll('.c-message_kit__message, [data-qa="virtual-list-item"]');
      for (var i = 0; i < msgs.length; i++) {
        var tsEl = msgs[i].querySelector('.c-timestamp, [data-qa="message_timestamp"]');
        var ts = tsEl ? (tsEl.getAttribute('data-ts') || '') : '';
        if (ts === ${JSON.stringify(messageTs)}) {
          var reactions = msgs[i].querySelectorAll('.c-reaction, [data-qa="reaction"]');
          for (var j = 0; j < reactions.length; j++) {
            var nameEl = reactions[j].querySelector('.c-reaction__emoji, [data-qa="reaction_emoji"]');
            var name = nameEl ? (nameEl.getAttribute('data-emoji') || nameEl.textContent.trim()) : '';
            if (name === ${JSON.stringify(emojiName)}) {
              reactions[j].click();
              return true;
            }
          }
        }
      }
      return false;
    })()`);

    if (!removed) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: 'リアクションが見つかりません', code: 'ELEMENT_NOT_FOUND' }) }],
        isError: true,
      };
    }

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { channel: ch.name, messageTs, reaction: emojiName, removed: true } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
