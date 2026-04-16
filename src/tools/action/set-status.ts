import type { ToolResponse } from '../../types.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const statusText = args.statusText as string | undefined;
    const statusEmoji = args.statusEmoji as string | undefined;
    const expiration = args.expiration as number | undefined;
    if (!statusText) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'statusText' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const cdp = CdpClient.getInstance();
    await cdp.evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      slackDebug.storeInstance.dispatch({
        type: 'USER_PROFILE_SET',
        teamId: teamId,
        profile: {
          status_text: ${JSON.stringify(statusText)},
          status_emoji: ${JSON.stringify(statusEmoji ?? '')},
          status_expiration: ${expiration ?? 0}
        }
      });
      return true;
    })()`);

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { statusText, statusEmoji: statusEmoji ?? '', expiration: expiration ?? 0 } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
