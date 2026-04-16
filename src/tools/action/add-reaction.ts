import type { ToolResponse } from '../../types.js';
import { getChannel } from '../../helpers/slack-store.js';
import { navigateToChannel, waitForElement } from '../../helpers/slack-nav.js';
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

    const cdp = CdpClient.getInstance();
    // Find the message and click the reaction button
    const found = await cdp.evaluateWithTimeout(`(function() {
      var msgs = document.querySelectorAll('.c-message_kit__message, [data-qa="virtual-list-item"]');
      for (var i = 0; i < msgs.length; i++) {
        var tsEl = msgs[i].querySelector('.c-timestamp, [data-qa="message_timestamp"]');
        var ts = tsEl ? (tsEl.getAttribute('data-ts') || '') : '';
        if (ts === ${JSON.stringify(messageTs)}) {
          var reactionBtn = msgs[i].querySelector('[data-qa="reaction_button"], .c-message_actions__button--reactions, [data-qa="add-reaction"]');
          if (reactionBtn) { reactionBtn.click(); return true; }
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

    // Wait for emoji picker and search for the reaction
    await waitForElement('[data-qa="emoji_picker"], .c-emoji_picker', 3000);

    const emojiName = reaction.replace(/:/g, '');
    const client = cdp.getClient();
    // Type the emoji name in the search box
    const searchFocused = await cdp.evaluateWithTimeout(`(function() {
      var input = document.querySelector('[data-qa="emoji_picker_search"], .c-emoji_picker__search_input, .p-emoji_picker__input');
      if (input) { input.focus(); return true; }
      return false;
    })()`);

    if (searchFocused) {
      for (const char of emojiName) {
        await client.Input.dispatchKeyEvent({ type: 'char', text: char });
      }
      await new Promise(resolve => setTimeout(resolve, 300));
    }

    // Click the first matching emoji
    await cdp.evaluateWithTimeout(`(function() {
      var emoji = document.querySelector('[data-qa="emoji_picker_item"], .c-emoji_picker__emoji_item, [data-emoji-name]');
      if (emoji) { emoji.click(); return true; }
      return false;
    })()`);

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { channel: ch.name, messageTs, reaction: emojiName } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
