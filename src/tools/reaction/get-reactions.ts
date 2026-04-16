import { ToolResponse } from '../../types.js';
import { navigateToChannel } from '../../helpers/slack-nav.js';
import { getChannel } from '../../helpers/slack-store.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channel = args.channel as string | undefined;
    const messageTs = args.messageTs as string | undefined;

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

    const ch = await getChannel(channel);
    if (!ch) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: `チャンネル '${channel}' が見つかりません`, code: 'CHANNEL_NOT_FOUND' }) }],
        isError: true,
      };
    }

    await navigateToChannel(ch.name);

    const cdp = CdpClient.getInstance();
    const raw = await cdp.evaluateWithTimeout(`(function() {
      var msgs = document.querySelectorAll('.c-message_kit__message, .c-virtual_list__item [data-qa="message_container"], [data-qa="virtual-list-item"]');
      var targetTs = ${JSON.stringify(messageTs)};
      for (var i = 0; i < msgs.length; i++) {
        var msg = msgs[i];
        var tsEl = msg.querySelector('.c-timestamp, .c-message__timestamp, [data-qa="message_timestamp"]');
        var ts = tsEl ? (tsEl.getAttribute('data-ts') || '') : '';
        if (ts !== targetTs) continue;

        var reactionEls = msg.querySelectorAll('.c-reaction_bar .c-reaction, [data-qa="reaction"]');
        var reactions = [];
        for (var j = 0; j < reactionEls.length; j++) {
          var rEl = reactionEls[j];
          var nameEl = rEl.querySelector('.c-reaction__emoji, [data-qa="reaction_emoji"]');
          var countEl = rEl.querySelector('.c-reaction__count, [data-qa="reaction_count"]');
          reactions.push({
            name: nameEl ? (nameEl.getAttribute('data-emoji') || nameEl.textContent.trim()) : '',
            count: countEl ? (parseInt(countEl.textContent.trim(), 10) || 1) : 1,
            users: []
          });
        }
        return JSON.stringify({ found: true, reactions: reactions });
      }
      return JSON.stringify({ found: false, reactions: [] });
    })()`);

    const parsed = typeof raw === 'string' ? JSON.parse(raw) : (raw ?? { found: false, reactions: [] });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: {
            channel: ch.name,
            messageTs,
            found: parsed.found,
            reactions: parsed.reactions,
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
