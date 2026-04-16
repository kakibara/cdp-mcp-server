import type { ToolResponse } from '../../types.js';
import { CdpClient } from '../../cdp-client.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const raw = await CdpClient.getInstance().evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      var state = slackDebug.storeInstance.getStateByTeamId(teamId);
      var channels = state.channels || {};
      var members = state.members || {};
      var result = [];
      var ids = Object.keys(channels);
      for (var i = 0; i < ids.length; i++) {
        var ch = channels[ids[i]];
        if (!ch || !ch.is_mpim) continue;
        var memberIds = ch.members || [];
        var memberNames = [];
        for (var j = 0; j < memberIds.length; j++) {
          var u = members[memberIds[j]];
          memberNames.push(u ? (u.name || memberIds[j]) : memberIds[j]);
        }
        result.push({
          channelId: ch.id || ids[i],
          name: ch.name || '',
          purpose: (ch.purpose && ch.purpose.value) || '',
          memberCount: memberIds.length,
          members: memberNames,
          unreadCount: ch.unread_count || 0
        });
      }
      return JSON.stringify(result);
    })()`);

    const groupDms = typeof raw === 'string' ? JSON.parse(raw) : (raw ?? []);

    const paginated = applyPagination(groupDms, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { groupDms: paginated.items },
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
