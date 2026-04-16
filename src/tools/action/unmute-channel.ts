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
    await cdp.evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      slackDebug.storeInstance.dispatch({
        type: 'CHANNEL_UNMUTE',
        teamId: teamId,
        channelId: ${JSON.stringify(ch.id)}
      });
      return true;
    })()`);

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { channel: ch.name, unmuted: true } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
