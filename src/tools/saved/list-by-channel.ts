import type { ToolResponse, SavedItem } from '../../types.js';
import { getChannels } from '../../helpers/slack-store.js';
import { getSavedItems } from './list-saved.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channels = await getChannels();
    const channelMap = new Map(channels.map((ch) => [ch.id, ch.name]));

    const items = await getSavedItems(channelMap);

    const grouped: Record<string, { channelId: string; channelName: string; items: SavedItem[] }> = {};

    for (const item of items) {
      const key = item.channelId || 'unknown';
      if (!grouped[key]) {
        grouped[key] = {
          channelId: item.channelId,
          channelName: item.channelName,
          items: [],
        };
      }
      grouped[key].items.push(item);
    }

    const channelGroups = Object.values(grouped);

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: {
            totalItems: items.length,
            channelCount: channelGroups.length,
            channels: channelGroups,
          },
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
