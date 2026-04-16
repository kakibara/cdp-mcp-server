import type { ToolResponse } from '../../types.js';
import { CdpClient } from '../../cdp-client.js';

export async function execute(_args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const raw = await CdpClient.getInstance().evaluateWithTimeout(`(function() {
      var teamId = slackDebug.activeTeamId;
      var state = slackDebug.storeInstance.getStateByTeamId(teamId);
      var dnd = state.dnd || {};
      return JSON.stringify({
        enabled: !!dnd.dnd_enabled,
        nextStartTs: dnd.next_dnd_start_ts || null,
        nextEndTs: dnd.next_dnd_end_ts || null,
        snoozeEnabled: !!dnd.snooze_enabled,
        snoozeEndTs: dnd.snooze_endtime || null
      });
    })()`);

    const dndInfo = typeof raw === 'string' ? JSON.parse(raw) : (raw ?? {});

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: dndInfo,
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
