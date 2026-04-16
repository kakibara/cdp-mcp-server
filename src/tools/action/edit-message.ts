import type { ToolResponse } from '../../types.js';
import { getChannel } from '../../helpers/slack-store.js';
import { navigateToChannel, waitForElement } from '../../helpers/slack-nav.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channel = args.channel as string | undefined;
    const messageTs = args.messageTs as string | undefined;
    const newText = args.newText as string | undefined;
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
    if (!newText) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'newText' は必須です", code: 'INVALID_ARGS' }) }],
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
    // Find the message and open its context menu, then click Edit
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

    await waitForElement('[data-qa="edit_message"], [data-qa="message_action_menu"]', 3000);

    await cdp.evaluateWithTimeout(`(function() {
      var editBtn = document.querySelector('[data-qa="edit_message"]');
      if (editBtn) { editBtn.click(); return true; }
      return false;
    })()`);

    await waitForElement('[data-qa="message_input"] [contenteditable="true"]', 3000);

    // Clear existing text and type new text
    const client = cdp.getClient();
    await client.Input.dispatchKeyEvent({ type: 'keyDown', key: 'a', code: 'KeyA', keyCode: 65, windowsVirtualKeyCode: 65, nativeVirtualKeyCode: 65, modifiers: 4 });
    await client.Input.dispatchKeyEvent({ type: 'keyUp', key: 'a', code: 'KeyA', keyCode: 65, windowsVirtualKeyCode: 65, nativeVirtualKeyCode: 65, modifiers: 4 });

    for (const char of newText) {
      await client.Input.dispatchKeyEvent({ type: 'char', text: char });
    }
    await new Promise(resolve => setTimeout(resolve, 100));
    await client.Input.dispatchKeyEvent({ type: 'keyDown', key: 'Enter', code: 'Enter', keyCode: 13, windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await client.Input.dispatchKeyEvent({ type: 'keyUp', key: 'Enter', code: 'Enter', keyCode: 13, windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { channel: ch.name, messageTs, newText } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
