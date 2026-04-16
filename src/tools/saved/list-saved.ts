import type { ToolResponse } from '../../types.js';
import { getReduxState, getChannels } from '../../helpers/slack-store.js';
import { applyPagination } from '../../helpers/pagination.js';
import type { SavedItem, SlackMessage, SlackFileRef } from '../../types.js';

export async function execute(args: Record<string, unknown>): Promise<ToolResponse> {
  try {
    const channels = await getChannels();
    const channelMap = new Map(channels.map((ch) => [ch.id, ch.name]));

    const savedItems = await getSavedItems(channelMap);

    const paginated = applyPagination(savedItems, {
      limit: args.limit as number | undefined,
      offset: args.offset as number | undefined,
    });

    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: true,
          data: { savedItems: paginated.items },
          pagination: {
            total: paginated.total,
            limit: (args.limit as number) ?? 20,
            offset: (args.offset as number) ?? 0,
            hasMore: paginated.hasMore,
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

export async function getSavedItems(channelMap: Map<string, string>): Promise<SavedItem[]> {
  const raw = await getReduxState('savedItems');
  const stars = raw ?? await getReduxState('stars');

  if (!stars || (typeof stars === 'object' && Object.keys(stars).length === 0)) {
    return [];
  }

  const items: SavedItem[] = [];
  const entries = Array.isArray(stars) ? stars : Object.values(stars);

  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, any>;

    const channelId = item.channel || item.channelId || '';
    const channelName = channelMap.get(channelId) || item.channelName || '';
    const savedAt = item.date_create
      ? new Date(item.date_create * 1000).toISOString()
      : item.savedAt || '';

    if (item.type === 'file' || item.file) {
      const file = item.file || {};
      const fileRef: SlackFileRef = {
        id: file.id || '',
        name: file.name || file.title || '',
        mimetype: file.mimetype || file.filetype || '',
        size: file.size || 0,
        url: file.url_private || file.permalink || '',
      };
      items.push({ type: 'file', channelId, channelName, file: fileRef, savedAt });
    } else {
      const msg = item.message || item;
      const message: SlackMessage = {
        ts: msg.ts || '',
        channelId,
        channelName,
        userId: msg.user || msg.userId || '',
        userName: msg.username || msg.userName || '',
        text: msg.text || '',
        threadTs: msg.thread_ts || msg.threadTs,
        replyCount: msg.reply_count || msg.replyCount || 0,
        reactions: (msg.reactions || []).map((r: any) => ({
          name: r.name || '',
          count: r.count || 0,
          users: r.users || [],
        })),
        files: (msg.files || []).map((f: any) => ({
          id: f.id || '',
          name: f.name || f.title || '',
          mimetype: f.mimetype || f.filetype || '',
          size: f.size || 0,
          url: f.url_private || f.permalink || '',
        })),
        isPinned: !!msg.is_pinned || !!msg.isPinned,
        permalink: msg.permalink,
      };
      items.push({ type: 'message', channelId, channelName, message, savedAt });
    }
  }

  return items;
}
