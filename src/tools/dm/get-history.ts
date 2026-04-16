import type { ToolResponse } from '../../types.js';
import { getUser } from '../../helpers/slack-store.js';
import { navigateToChannel } from '../../helpers/slack-nav.js';
import { getVisibleMessages } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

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

    // Navigate to the DM with this user via quick-switcher
    await navigateToChannel(userInfo.name);
    const count = (args.count as number) ?? 50;
    const messages = await getVisibleMessages(count);

    const paginated = applyPagination(messages, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { user: userInfo.name, messages: paginated.items },
          pagination: { total: paginated.total, limit: (args.limit as number) ?? 20, offset: (args.offset as number) ?? 0, hasMore: paginated.hasMore },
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
