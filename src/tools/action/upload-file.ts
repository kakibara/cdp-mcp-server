import type { ToolResponse } from '../../types.js';
import { getChannel } from '../../helpers/slack-store.js';
import { navigateToChannel, waitForElement } from '../../helpers/slack-nav.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channel = args.channel as string | undefined;
    const filePath = args.filePath as string | undefined;
    if (!channel) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'channel' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }
    if (!filePath) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'filePath' は必須です", code: 'INVALID_ARGS' }) }],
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

    // Find the file input element and set the file path
    const cdp = CdpClient.getInstance();
    const client = cdp.getClient();

    // Enable DOM domain to find file input
    await client.DOM.enable();
    const doc = await client.DOM.getDocument();
    const fileInputNode = await client.DOM.querySelector({ nodeId: doc.root.nodeId, selector: 'input[type="file"]' });

    if (!fileInputNode.nodeId) {
      // Click the attachment button to reveal the file input
      await cdp.evaluateWithTimeout(`(function() {
        var attachBtn = document.querySelector('[data-qa="attachments_button"], .c-message_actions__button--attachment, [data-qa="file_upload_button"]');
        if (attachBtn) { attachBtn.click(); return true; }
        return false;
      })()`);
      await waitForElement('input[type="file"]', 3000);
    }

    // Set files via CDP DOM.setFileInputFiles
    const updatedNode = await client.DOM.querySelector({ nodeId: doc.root.nodeId, selector: 'input[type="file"]' });
    if (updatedNode.nodeId) {
      await client.DOM.setFileInputFiles({ nodeId: updatedNode.nodeId, files: [filePath] });
    }

    // Wait for upload dialog and confirm
    await waitForElement('[data-qa="upload_dialog_go"], .c-dialog__go', 5000);
    await cdp.evaluateWithTimeout(`(function() {
      var uploadBtn = document.querySelector('[data-qa="upload_dialog_go"], .c-dialog__go');
      if (uploadBtn) { uploadBtn.click(); return true; }
      return false;
    })()`);

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { channel: ch.name, filePath, uploaded: true } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
