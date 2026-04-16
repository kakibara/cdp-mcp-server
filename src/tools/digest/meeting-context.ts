import type { ToolResponse } from '../../types.js';
import { buildSearchQuery } from '../../helpers/search-query.js';
import { getSearchResults } from '../../helpers/slack-dom.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const meeting = args.meeting as string | undefined;
    const participants = args.participants as string[] | undefined;
    const channels = args.channels as string[] | undefined;

    if (!meeting && (!participants || participants.length === 0)) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'meeting' または 'participants' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const after = args.after as string | undefined;
    const before = args.before as string | undefined;
    const allMessages: Array<{ channelName: string; userName: string; text: string; ts: string; source: string }> = [];

    // Search for meeting-related messages
    if (meeting) {
      if (channels && channels.length > 0) {
        for (const channel of channels) {
          const query = buildSearchQuery({ keyword: meeting, channel, after, before });
          const results = await getSearchResults(query, 30);
          const msgs = results.length > 0 ? results[0].messages : [];
          for (const m of msgs) {
            allMessages.push({
              channelName: m.channelName || channel,
              userName: m.userName,
              text: m.text,
              ts: m.ts,
              source: 'meeting-keyword',
            });
          }
        }
      } else {
        const query = buildSearchQuery({ keyword: meeting, after, before });
        const results = await getSearchResults(query, 50);
        const msgs = results.length > 0 ? results[0].messages : [];
        for (const m of msgs) {
          allMessages.push({
            channelName: m.channelName,
            userName: m.userName,
            text: m.text,
            ts: m.ts,
            source: 'meeting-keyword',
          });
        }
      }
    }

    // Search for participant activity
    if (participants && participants.length > 0) {
      for (const participant of participants) {
        const query = buildSearchQuery({ from: participant, after, before });
        const results = await getSearchResults(query, 20);
        const msgs = results.length > 0 ? results[0].messages : [];
        for (const m of msgs) {
          allMessages.push({
            channelName: m.channelName,
            userName: m.userName,
            text: m.text,
            ts: m.ts,
            source: `participant:${participant}`,
          });
        }
      }
    }

    const paginated = applyPagination(allMessages, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: {
            meeting: meeting ?? null,
            participants: participants ?? [],
            totalMessages: allMessages.length,
            messages: paginated.items,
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
