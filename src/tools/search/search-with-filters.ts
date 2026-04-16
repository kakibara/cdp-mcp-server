import { ToolResponse, SearchQueryOptions } from '../../types.js';
import { buildSearchQuery } from '../../helpers/search-query.js';
import { getSearchResults } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const options: SearchQueryOptions = {
      keyword: args.keyword as string | undefined,
      channel: args.channel as string | undefined,
      from: args.from as string | undefined,
      before: args.before as string | undefined,
      after: args.after as string | undefined,
      hasReaction: args.hasReaction as string | undefined,
      hasLink: args.hasLink as boolean | undefined,
      hasFile: args.hasFile as boolean | undefined,
      isPinned: args.isPinned as boolean | undefined,
    };

    const query = buildSearchQuery(options);
    if (!query.trim()) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: '少なくとも1つの検索条件を指定してください', code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const results = await getSearchResults(query, 100);
    let messages = results.length > 0 ? results[0].messages : [];

    // Post-search filters that Slack search syntax doesn't support natively
    const excludeBots = args.excludeBots as boolean | undefined;
    if (excludeBots) {
      messages = messages.filter((msg) => !(msg as any).isBot);
    }

    const minReplies = args.minReplies as number | undefined;
    if (minReplies !== undefined && minReplies > 0) {
      messages = messages.filter((msg) => msg.replyCount >= minReplies);
    }

    const regexPattern = args.regexPattern as string | undefined;
    if (regexPattern) {
      const regex = new RegExp(regexPattern);
      messages = messages.filter((msg) => regex.test(msg.text));
    }

    const paginated = applyPagination(messages, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { query, messages: paginated.items },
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
