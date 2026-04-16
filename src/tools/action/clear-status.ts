import type { ToolResponse } from '../../types.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(_args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const cdp = CdpClient.getInstance();
    await cdp.evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      slackDebug.storeInstance.dispatch({
        type: 'USER_PROFILE_SET',
        teamId: teamId,
        profile: {
          status_text: '',
          status_emoji: '',
          status_expiration: 0
        }
      });
      return true;
    })()`);

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { statusCleared: true } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
