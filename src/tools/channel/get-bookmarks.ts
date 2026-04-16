import type { ToolResponse } from '../../types.js';
import { getChannel } from '../../helpers/slack-store.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channel = args.channel as string | undefined;
    if (!channel) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'channel' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const ch = await getChannel(channel);
    if (!ch) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: `チャンネル '${channel}' が見つかりません`, code: 'CHANNEL_NOT_FOUND' }) }],
        isError: true,
      };
    }

    const cdp = CdpClient.getInstance();
    const raw = await cdp.evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      var state = slackDebug.storeInstance.getStateByTeamId(teamId);
      var bookmarks = state.bookmarks && state.bookmarks[${JSON.stringify(ch.id)}];
      if (!bookmarks) return JSON.stringify([]);
      var items = Array.isArray(bookmarks) ? bookmarks : Object.values(bookmarks);
      return JSON.stringify(items.map(function(b) {
        return { id: b.id || '', title: b.title || '', url: b.link || b.url || '', channelId: ${JSON.stringify(ch.id)} };
      }));
    })()`);

    const bookmarks = typeof raw === 'string' ? JSON.parse(raw) : (raw ?? []);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { channel: ch.name, bookmarks, total: bookmarks.length },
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
