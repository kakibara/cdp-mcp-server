import type { ToolResponse } from '../../types.js';
import { getUser } from '../../helpers/slack-store.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const user = args.user as string | undefined;
    if (!user) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'user' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const userInfo = await getUser(user);
    if (!userInfo) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: `ユーザー '${user}' が見つかりません`, code: 'USER_NOT_FOUND' }) }],
        isError: true,
      };
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: {
            id: userInfo.id,
            name: userInfo.name,
            realName: userInfo.realName,
            email: userInfo.email,
            title: userInfo.title,
            avatarUrl: userInfo.avatarUrl,
            isBot: userInfo.isBot,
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
