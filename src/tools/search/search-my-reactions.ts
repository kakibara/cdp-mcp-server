import { ToolResponse } from '../../types.js';
import { slackApiCall, getSlackContext } from '../../helpers/slack-store.js';
import { applyPagination } from '../../helpers/pagination.js';

/**
 * Get messages that the current user has reacted to.
 * Scans recent channels via conversations.history and filters messages
 * where the current user is in the reaction users list.
 * Optionally filter by a specific reaction emoji name.
 */
export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const reaction = args.reaction as string | undefined;
    const ctx = await getSlackContext();

    // Get recent channels (sorted by recent activity)
    const chData = await slackApiCall('conversations.list', {
      types: 'public_channel,private_channel,im,mpim',
      exclude_archived: 'true',
      limit: '20',
    });
    const channels: any[] = chData.channels ?? [];

    // Scan each channel's recent history for messages the user reacted to
    const reactedMessages: any[] = [];
    for (const ch of channels.slice(0, 15)) {
      try {
        const hist = await slackApiCall('conversations.history', {
          channel: ch.id,
          limit: '30',
        });
        const messages: any[] = hist.messages ?? [];
        for (const m of messages) {
          if (!m.reactions) continue;
          const myReactions = m.reactions.filter((r: any) =>
            r.users && r.users.includes(ctx.userId),
          );
          if (myReactions.length === 0) continue;
          if (reaction && !myReactions.some((r: any) => r.name === reaction)) continue;

          reactedMessages.push({
            ts: m.ts ?? '',
            channelId: ch.id,
            channelName: ch.name ?? ch.id,
            userId: m.user ?? '',
            userName: '',
            text: (m.text ?? '').substring(0, 500),
            replyCount: m.reply_count ?? 0,
            myReactions: myReactions.map((r: any) => r.name),
            reactions: m.reactions.map((r: any) => ({
              name: r.name ?? '',
              count: r.count ?? 0,
              users: r.users ?? [],
            })),
            files: [],
            isPinned: false,
          });
        }
      } catch {
        // Skip channels we can't access
      }
    }

    // Sort by timestamp descending
    reactedMessages.sort((a, b) => parseFloat(b.ts) - parseFloat(a.ts));

    const paginated = applyPagination(reactedMessages, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: {
            description: 'Messages the current user has reacted to',
            reaction: reaction ?? null,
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
