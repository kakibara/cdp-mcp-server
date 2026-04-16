import type { ToolResponse } from '../../types.js';
import { buildSearchQuery } from '../../helpers/search-query.js';
import { getSearchResults } from '../../helpers/slack-dom.js';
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

    const after = args.after as string | undefined;
    const before = args.before as string | undefined;

    // Search for user's recent messages
    const msgQuery = buildSearchQuery({ from: user, after, before });
    const msgResults = await getSearchResults(msgQuery, 100);
    const recentMessages = msgResults.length > 0 ? msgResults[0].messages : [];

    // Search for messages the user reacted to
    const reactionQuery = buildSearchQuery({ keyword: `from:${user} has:reaction`, after, before });
    const reactionResults = await getSearchResults(reactionQuery, 50);
    const reactedMessages = reactionResults.length > 0 ? reactionResults[0].messages : [];

    const activity = {
      userId: '',
      userName: user,
      recentMessages: recentMessages.map((m) => ({
        channelName: m.channelName,
        text: m.text,
        ts: m.ts,
        replyCount: m.replyCount,
        reactions: m.reactions,
      })),
      recentReactions: reactedMessages.map((m) => ({
        channelName: m.channelName,
        text: m.text,
        ts: m.ts,
      })),
    };

    const allItems = [...activity.recentMessages, ...activity.recentReactions];
    const paginated = applyPagination(allItems, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: {
            userName: user,
            totalMessages: activity.recentMessages.length,
            totalReactions: activity.recentReactions.length,
            items: paginated.items,
          },
          pagination: {
            total: paginated.total,
            limit: (args.limit as number) ?? 20,
            offset: (args.offset as number) ?? 0,
            hasMore: paginated.hasMore,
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
