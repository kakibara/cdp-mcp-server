import type { ToolResponse } from '../../types.js';
import { getUser } from '../../helpers/slack-store.js';
import { navigateToChannel, focusMessageInput, typeAndSend } from '../../helpers/slack-nav.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const user = args.user as string | undefined;
    const text = args.text as string | undefined;
    if (!user) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'user' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }
    if (!text) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'text' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const u = await getUser(user);
    if (!u) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: `ユーザー '${user}' が見つかりません`, code: 'USER_NOT_FOUND' }) }],
        isError: true,
      };
    }

    // Navigate to the DM with the user via quick-switcher
    await navigateToChannel(u.name);
    await focusMessageInput();
    await typeAndSend(text);

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { user: u.name, message: text } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
