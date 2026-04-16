import { ToolResponse } from '../../types.js';
import { buildSearchQuery } from '../../helpers/search-query.js';
import { getSearchResults } from '../../helpers/slack-dom.js';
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

    const u = await getUser(user);
    if (!u) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: `ユーザー '${user}' が見つかりません`, code: 'USER_NOT_FOUND' }) }],
        isError: true,
      };
    }

    const query = buildSearchQuery({ from: u.name });
    const results = await getSearchResults(query, 100);
    const messages = results.length > 0 ? results[0].messages : [];

    // Aggregate reactions received on user's messages
    const reactionMap: Record<string, number> = {};
    let totalReactions = 0;
    for (const msg of messages) {
      for (const r of msg.reactions) {
        if (r.name) {
          reactionMap[r.name] = (reactionMap[r.name] || 0) + r.count;
          totalReactions += r.count;
        }
      }
    }

    const reactions = Object.entries(reactionMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: {
            userId: u.id,
            userName: u.name,
            totalReactions,
            reactions,
            messageCount: messages.length,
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
