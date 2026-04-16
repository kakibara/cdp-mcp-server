import type { ToolResponse } from '../../types.js';
import { CdpClient } from '../../cdp-client.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const raw = await CdpClient.getInstance().evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      var state = slackDebug.storeInstance.getStateByTeamId(teamId);
      var threads = state.threads || {};
      var threadMap = threads.threads || threads.threadMap || {};
      var unreadIds = threads.unreadIds || threads.unread || [];
      var channels = state.channels || {};
      var result = [];

      var ids = Array.isArray(unreadIds) ? unreadIds : Object.keys(unreadIds);
      // If no explicit unread list, check each thread for unread state
      if (ids.length === 0) {
        var allIds = Object.keys(threadMap);
        for (var k = 0; k < allIds.length; k++) {
          var t = threadMap[allIds[k]];
          if (t && (t.unread_replies > 0 || t.has_unreads)) {
            ids.push(allIds[k]);
          }
        }
      }

      for (var i = 0; i < ids.length; i++) {
        var threadId = ids[i];
        var thread = threadMap[threadId];
        if (!thread) continue;
        var channelId = thread.channel_id || thread.channelId || '';
        var ch = channels[channelId];
        result.push({
          threadTs: thread.thread_ts || thread.ts || threadId,
          channelId: channelId,
          channelName: ch ? ch.name : '',
          replyCount: thread.reply_count || 0,
          unreadReplies: thread.unread_replies || 0,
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
