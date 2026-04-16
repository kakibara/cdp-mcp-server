import type { ToolResponse } from '../../types.js';
import { CdpClient } from '../../cdp-client.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const usergroup = args.usergroup as string | undefined;
    if (!usergroup) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'usergroup' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const raw = await CdpClient.getInstance().evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      var state = slackDebug.storeInstance.getStateByTeamId(teamId);
      var usergroups = state.usergroups || {};
      var members = state.members || {};
      var target = null;
      var ids = Object.keys(usergroups);
      for (var i = 0; i < ids.length; i++) {
        var ug = usergroups[ids[i]];
        if (!ug) continue;
        if (ug.id === ${JSON.stringify(usergroup)} || ug.handle === ${JSON.stringify(usergroup)} || ug.name === ${JSON.stringify(usergroup)}) {
          target = ug;
          break;
        }
      }
      if (!target) return JSON.stringify({ error: 'NOT_FOUND' });
      var userIds = target.users || [];
      var result = [];
      for (var j = 0; j < userIds.length; j++) {
        var u = members[userIds[j]];
        if (!u) continue;
        var profile = u.profile || {};
        result.push({
          id: u.id || userIds[j],
          name: u.name || '',
          realName: profile.real_name || u.real_name || '',
          title: profile.title || '',
          avatarUrl: profile.image_72 || profile.image_48 || ''
        });
      }
      return JSON.stringify({ groupName: target.name, handle: target.handle, members: result });
    })()`);

    const parsed = typeof raw === 'string' ? JSON.parse(raw) : (raw ?? {});

    if (parsed.error === 'NOT_FOUND') {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: `ユーザーグループ '${usergroup}' が見つかりません`, code: 'USER_NOT_FOUND' }) }],
        isError: true,
      };
    }

    const membersList = parsed.members ?? [];
    const paginated = applyPagination(membersList, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { groupName: parsed.groupName, handle: parsed.handle, members: paginated.items },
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
