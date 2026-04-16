import type { ToolResponse } from '../../types.js';
import { CdpClient } from '../../cdp-client.js';
import { applyPagination } from '../../helpers/pagination.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const canvasId = args.canvasId as string | undefined;

    // If canvasId is provided, get specific canvas content
    if (canvasId) {
      const raw = await CdpClient.getInstance().evaluateWithTimeout(`(function() {
        var teamId = slackDebug.activeTeamId;
        var state = slackDebug.storeInstance.getStateByTeamId(teamId);
        var files = state.files || {};
        var file = files[${JSON.stringify(canvasId)}];
        if (!file) return JSON.stringify(null);
        return JSON.stringify({
          id: file.id || ${JSON.stringify(canvasId)},
          title: file.title || file.name || '',
          channelId: (file.channels && file.channels[0]) || '',
          content: file.preview || file.plain_text || '',
          created: file.created || 0,
          updated: file.updated || 0,
          userId: file.user || ''
        });
      })()`);

      const canvas = typeof raw === 'string' ? JSON.parse(raw) : raw;

      if (!canvas) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ success: false, error: `Canvas '${canvasId}' が見つかりません`, code: 'CANVAS_NOT_FOUND' }) }],
          isError: true,
        };
      }

      return {
        content: [{
          type: 'text',
          text: JSON.stringify({ success: true, data: canvas }),
        }],
      };
    }

    // List all canvas documents
    const raw = await CdpClient.getInstance().evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      var state = slackDebug.storeInstance.getStateByTeamId(teamId);
      var files = state.files || {};
      var result = [];
      var ids = Object.keys(files);
      for (var i = 0; i < ids.length; i++) {
        var f = files[ids[i]];
        if (!f) continue;
        if (f.filetype === 'quip' || f.filetype === 'canvas' || (f.mimetype && f.mimetype.indexOf('canvas') !== -1)) {
          result.push({
            id: f.id || ids[i],
            title: f.title || f.name || '',
            channelId: (f.channels && f.channels[0]) || '',
            created: f.created || 0,
            updated: f.updated || 0,
            userId: f.user || ''
          });
        }
      }
      return JSON.stringify(result);
    })()`);

    const canvases = typeof raw === 'string' ? JSON.parse(raw) : (raw ?? []);

    const paginated = applyPagination(canvases, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { canvases: paginated.items },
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
