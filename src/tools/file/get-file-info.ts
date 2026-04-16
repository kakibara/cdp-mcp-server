import type { ToolResponse } from '../../types.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const fileId = args.fileId as string | undefined;
    if (!fileId) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'fileId' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const raw = await CdpClient.getInstance().evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      var state = slackDebug.storeInstance.getStateByTeamId(teamId);
      var files = state.files || {};
      var file = files[${JSON.stringify(fileId)}];
      if (!file) return JSON.stringify(null);
      var channels = file.channels || [];
      var channelNames = [];
      var allChannels = state.channels || {};
      for (var i = 0; i < channels.length; i++) {
        var ch = allChannels[channels[i]];
        channelNames.push(ch ? ch.name : channels[i]);
      }
      return JSON.stringify({
        id: file.id || ${JSON.stringify(fileId)},
        name: file.name || '',
        mimetype: file.mimetype || file.filetype || '',
        size: file.size || 0,
        url: file.url_private_download || file.url_private || file.permalink || '',
        title: file.title || '',
        filetype: file.filetype || '',
        created: file.created || 0,
        userId: file.user || '',
        sharedChannels: channelNames,
        permalink: file.permalink || ''
      });
    })()`);

    const fileInfo = typeof raw === 'string' ? JSON.parse(raw) : raw;

    if (!fileInfo) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: `ファイル '${fileId}' が見つかりません`, code: 'FILE_NOT_FOUND' }) }],
        isError: true,
      };
    }

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({ success: true, data: fileInfo }),
      }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
