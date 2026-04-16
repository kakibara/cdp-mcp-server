import type { ToolResponse } from '../../types.js';
import { focusMessageInput, typeAndSend } from '../../helpers/slack-nav.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const text = args.text as string | undefined;
    const time = args.time as string | undefined;
    if (!text) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'text' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }
    if (!time) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'time' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    await focusMessageInput();
    await typeAndSend(`/remind me "${text}" ${time}`);

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { reminder: text, time } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
