import type { ToolResponse } from '../../types.js';
import { focusMessageInput, typeAndSend, waitForElement } from '../../helpers/slack-nav.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(_args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    await focusMessageInput();
    await typeAndSend('/remind list');

    // Wait for the reminder list response from Slackbot
    await waitForElement('.c-message_kit__message, [data-qa="message_container"]', 5000);
    await new Promise(resolve => setTimeout(resolve, 1000));

    const cdp = CdpClient.getInstance();
    const raw = await cdp.evaluateWithTimeout(`(function() {
      var msgs = document.querySelectorAll('.c-message_kit__message, [data-qa="virtual-list-item"]');
      if (msgs.length === 0) return JSON.stringify([]);
      var lastMsg = msgs[msgs.length - 1];
      var contentEl = lastMsg.querySelector('.p-rich_text_section, .c-message_kit__text, [data-qa="message-text"]');
      var text = contentEl ? contentEl.textContent.trim() : '';
      return JSON.stringify({ text: text });
    })()`);

    const result = typeof raw === 'string' ? JSON.parse(raw) : raw;

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { reminders: result } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
