import type { ToolResponse } from '../../types.js';
import { CdpClient } from '../../cdp-client.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const raw = await CdpClient.getInstance().evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      var state = slackDebug.storeInstance.getStateByTeamId(teamId);
      var usergroups = state.usergroups || {};
      var result = [];
      var ids = Object.keys(usergroups);
      for (var i = 0; i < ids.length; i++) {
        var ug = usergroups[ids[i]];
        if (!ug) continue;
        result.push({
          id: ug.id || ids[i],
          name: ug.name || '',
          handle: ug.handle || '',
          description: ug.description || '',
          memberCount: (ug.users && ug.users.length) || 0,
          isActive: !ug.date_delete
        });
      }
      return JSON.stringify(result);
    })()`);

    const usergroups = typeof raw === 'string' ? JSON.parse(raw) : (raw ?? []);

    const paginated = applyPagination(usergroups, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { usergroups: paginated.items },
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
