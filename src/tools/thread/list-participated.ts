import type { ToolResponse } from '../../types.js';
import { CdpClient } from '../../cdp-client.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const raw = await CdpClient.getInstance().evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      var state = slackDebug.storeInstance.getStateByTeamId(teamId);
      var threads = state.threads || {};
      var selfId = state.self && state.self.id;
      var threadMap = threads.threads || threads.threadMap || {};
      var channels = state.channels || {};
      var result = [];

      var threadIds = Object.keys(threadMap);
      for (var i = 0; i < threadIds.length; i++) {
        var thread = threadMap[threadIds[i]];
        if (!thread) continue;
        var participants = thread.reply_users || thread.participants || [];
        var isParticipant = false;
        for (var j = 0; j < participants.length; j++) {
          if (participants[j] === selfId) { isParticipant = true; break; }
        }
        if (!isParticipant) continue;
        var channelId = thread.channel_id || thread.channelId || '';
        var ch = channels[channelId];
        result.push({
          threadTs: thread.thread_ts || thread.ts || threadIds[i],
          channelId: channelId,
          channelName: ch ? ch.name : '',
          replyCount: thread.reply_count || 0,
          lastReplyTs: thread.latest_reply || thread.last_reply_ts || '',
          snippet: thread.root_msg_text || thread.snippet || ''
        });
      }
      return JSON.stringify(result);
    })()`);

    const threads = typeof raw === 'string' ? JSON.parse(raw) : (raw ?? []);

    const paginated = applyPagination(threads, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { threads: paginated.items },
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
