import type { ToolResponse } from '../../types.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const reminderId = args.reminderId as string | undefined;
    if (!reminderId) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: "引数 'reminderId' は必須です", code: 'INVALID_ARGS' }) }],
        isError: true,
      };
    }

    const cdp = CdpClient.getInstance();
    await cdp.evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      slackDebug.storeInstance.dispatch({
        type: 'REMINDERS_DELETE',
        teamId: teamId,
        reminderId: ${JSON.stringify(reminderId)}
      });
      return true;
    })()`);

    return {
      content: [{ type: 'text', text: JSON.stringify({ success: true, data: { reminderId, deleted: true } }) }],
    };
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
