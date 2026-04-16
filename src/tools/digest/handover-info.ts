import type { ToolResponse } from '../../types.js';
import { buildSearchQuery } from '../../helpers/search-query.js';
import { getSearchResults } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const project = args.project as string | undefined;
    const channels = args.channels as string[] | undefined;

    if (!project && (!channels || channels.length === 0)) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'project' または 'channels' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const after = args.after as string | undefined;
    const before = args.before as string | undefined;

    const decisionKeywords = ['決定', '決まった', 'decided', 'agreed'];
    const issueKeywords = ['課題', '問題', 'issue', 'TODO', 'FIXME'];
    const assignKeywords = ['担当', 'assign', 'アサイン'];

    const searchInScope = async (keyword: string): Promise<Array<{ channelName: string; userName: string; text: string; ts: string; category: string }>> => {
      const results: Array<{ channelName: string; userName: string; text: string; ts: string; category: string }> = [];
      if (channels && channels.length > 0) {
        for (const channel of channels) {
          const query = buildSearchQuery({ keyword, channel, after, before });
          const searchResults = await getSearchResults(query, 20);
          const msgs = searchResults.length > 0 ? searchResults[0].messages : [];
          for (const m of msgs) {
            results.push({ channelName: m.channelName || channel, userName: m.userName, text: m.text, ts: m.ts, category: keyword });
          }
        }
      } else {
        const query = buildSearchQuery({ keyword: `${project} ${keyword}`, after, before });
        const searchResults = await getSearchResults(query, 20);
        const msgs = searchResults.length > 0 ? searchResults[0].messages : [];
        for (const m of msgs) {
          results.push({ channelName: m.channelName, userName: m.userName, text: m.text, ts: m.ts, category: keyword });
        }
      }
      return results;
    };

    const decisions: Array<{ channelName: string; userName: string; text: string; ts: string; category: string }> = [];
    for (const kw of decisionKeywords) {
      decisions.push(...await searchInScope(kw));
    }

    const openIssues: Array<{ channelName: string; userName: string; text: string; ts: string; category: string }> = [];
    for (const kw of issueKeywords) {
      openIssues.push(...await searchInScope(kw));
    }

    const assignments: Array<{ channelName: string; userName: string; text: string; ts: string; category: string }> = [];
    for (const kw of assignKeywords) {
      assignments.push(...await searchInScope(kw));
    }

    const allItems = [
      ...decisions.map((d) => ({ ...d, type: 'decision' })),
      ...openIssues.map((i) => ({ ...i, type: 'issue' })),
      ...assignments.map((a) => ({ ...a, type: 'assignment' })),
    ];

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
            project: project ?? null,
            decisions: decisions.length,
            openIssues: openIssues.length,
            assignments: assignments.length,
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
