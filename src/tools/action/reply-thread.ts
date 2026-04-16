import type { ToolResponse } from '../../types.js';
import { getChannel } from '../../helpers/slack-store.js';
import { navigateToChannel, waitForElement } from '../../helpers/slack-nav.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channel = args.channel as string | undefined;
    const threadTs = args.threadTs as string | undefined;
    const text = args.text as string | undefined;
    if (!channel) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'channel' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }
    if (!threadTs) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'threadTs' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }
    if (!text) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'text' は必須です", code: 'INVALID_ARGS' }) }],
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

    // Click on the message with the matching timestamp to open the thread
    const cdp = CdpClient.getInstance();
    await cdp.evaluateWithTimeout(`(function() {
      var msgs = document.querySelectorAll('.c-message_kit__message, [data-qa="virtual-list-item"]');
      for (var i = 0; i < msgs.length; i++) {
        var tsEl = msgs[i].querySelector('.c-timestamp, [data-qa="message_timestamp"]');
        var ts = tsEl ? (tsEl.getAttribute('data-ts') || '') : '';
        if (ts === ${JSON.stringify(threadTs)}) {
          var replyBtn = msgs[i].querySelector('[data-qa="reply_bar"], .c-message__reply_bar, .c-message_kit__thread_replies');
          if (replyBtn) { replyBtn.click(); return true; }
          tsEl.click(); return true;
        }
      }
      return false;
    })()`);

    await waitForElement('.p-flexpane__inside [contenteditable="true"], .p-threads_flexpane [contenteditable="true"]', 5000);

    // Focus the thread input and type the reply
    await cdp.evaluateWithTimeout(`(function() {
      var input = document.querySelector('.p-flexpane__inside [contenteditable="true"]')
        || document.querySelector('.p-threads_flexpane [contenteditable="true"]');
      if (input) { input.focus(); return true; }
      return false;
    })()`);

    const client = cdp.getClient();
    for (const char of text) {
      await client.Input.dispatchKeyEvent({ type: 'char', text: char });
    }
    await new Promise(resolve => setTimeout(resolve, 100));
    await client.Input.dispatchKeyEvent({ type: 'keyDown', key: 'Enter', code: 'Enter', keyCode: 13, windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await client.Input.dispatchKeyEvent({ type: 'keyUp', key: 'Enter', code: 'Enter', keyCode: 13, windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { channel: ch.name, threadTs, message: text } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
