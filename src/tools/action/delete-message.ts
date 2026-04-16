import type { ToolResponse } from '../../types.js';
import { getChannel } from '../../helpers/slack-store.js';
import { navigateToChannel, waitForElement } from '../../helpers/slack-nav.js';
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
    const found = await cdp.evaluateWithTimeout(`(function() {
      var msgs = document.querySelectorAll('.c-message_kit__message, [data-qa="virtual-list-item"]');
      for (var i = 0; i < msgs.length; i++) {
        var tsEl = msgs[i].querySelector('.c-timestamp, [data-qa="message_timestamp"]');
        var ts = tsEl ? (tsEl.getAttribute('data-ts') || '') : '';
        if (ts === ${JSON.stringify(messageTs)}) {
          var moreBtn = msgs[i].querySelector('[data-qa="more_actions_button"], .c-message_actions__button--overflow');
          if (moreBtn) { moreBtn.click(); return true; }
        }
      }
      return false;
    })()`);

    if (!found) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: 'メッセージが見つかりません', code: 'ELEMENT_NOT_FOUND' }) }],
        isError: true,
      };
    }

    await waitForElement('[data-qa="delete_message"], [data-qa="message_action_menu"]', 3000);

    await cdp.evaluateWithTimeout(`(function() {
      var deleteBtn = document.querySelector('[data-qa="delete_message"]');
      if (deleteBtn) { deleteBtn.click(); return true; }
      return false;
    })()`);

    // Confirm deletion dialog
    await waitForElement('[data-qa="dialog_go"], .c-dialog__go', 3000);
    await cdp.evaluateWithTimeout(`(function() {
      var confirmBtn = document.querySelector('[data-qa="dialog_go"], .c-dialog__go');
      if (confirmBtn) { confirmBtn.click(); return true; }
      return false;
    })()`);

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { channel: ch.name, messageTs, deleted: true } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
