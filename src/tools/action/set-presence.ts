import type { ToolResponse } from '../../types.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const presence = args.presence as string | undefined;
    if (!presence || (presence !== 'auto' && presence !== 'away')) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'presence' は 'auto' または 'away' である必要があります", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const cdp = CdpClient.getInstance();
    await cdp.evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      slackDebug.storeInstance.dispatch({
        type: 'PRESENCE_SET',
        teamId: teamId,
        presence: ${JSON.stringify(presence)}
      });
      return true;
    })()`);

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { presence } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
