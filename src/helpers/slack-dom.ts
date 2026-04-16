import { CdpClient } from '../cdp-client.js';
import { slackApiCall } from './slack-store.js';
import type { SearchResult, SlackMessage } from '../types.js';

const DEFAULT_SEARCH_LIMIT = 20;
const DEFAULT_MESSAGE_LIMIT = 50;

/**
 * Search messages using the Slack Web API (search.messages) via CDP fetch.
 * Falls back to an empty result set on error.
 *
 * @param query  Search query string. When empty, returns an empty result.
 * @param limit  Maximum number of results to return.
 */
export async function getSearchResults(
  query: string = '',
  limit: number = DEFAULT_SEARCH_LIMIT,
): Promise<SearchResult[]> {
  if (!query) {
    return [{ query: '', messages: [], total: 0 }];
  }

  const data = await slackApiCall('search.messages', {
    query,
    count: String(limit),
    sort: 'timestamp',
    sort_dir: 'desc',
  });

  const matches: any[] = data?.messages?.matches ?? [];

  const messages: SlackMessage[] = matches.map((m: any) => ({
    ts: m.ts ?? '',
    channelId: m.channel?.id ?? '',
    channelName: m.channel?.name ?? '',
    userId: m.user ?? '',
    userName: m.username ?? '',
    text: m.text ?? '',
    replyCount: 0,
    reactions: [],
    files: [],
    isPinned: false,
    permalink: m.permalink ?? '',
  }));

  return [{
    query,
    messages,
    total: data?.messages?.total ?? messages.length,
  }];
}


/**
 * Get currently visible messages in the active channel.
 */
export async function getVisibleMessages(limit: number = DEFAULT_MESSAGE_LIMIT): Promise<SlackMessage[]> {
  const cdp = CdpClient.getInstance();
  const raw = await cdp.evaluateWithTimeout(`(function() {
    var msgs = document.querySelectorAll('.c-message_kit__message, .c-virtual_list__item [data-qa="message_container"], [data-qa="virtual-list-item"]');
    var results = [];
    var max = Math.min(msgs.length, ${limit});
    for (var i = 0; i < max; i++) {
      var msg = msgs[i];

      var contentEl = msg.querySelector('.p-rich_text_section, .c-message_kit__text, [data-qa="message-text"]');
      var text = contentEl ? contentEl.textContent.trim() : '';
      if (!text) continue;

      var senderEl = msg.querySelector('.c-message__sender_button, .c-message_kit__sender, [data-qa="message_sender_name"]');
      var userName = senderEl ? senderEl.textContent.trim() : '';

      var tsEl = msg.querySelector('.c-timestamp, .c-message__timestamp, [data-qa="message_timestamp"]');
      var timestamp = tsEl ? (tsEl.getAttribute('data-ts') || tsEl.textContent.trim()) : '';

      var reactionEls = msg.querySelectorAll('.c-reaction_bar .c-reaction, [data-qa="reaction"]');
      var reactions = [];
      for (var j = 0; j < reactionEls.length; j++) {
        var rEl = reactionEls[j];
        var nameEl = rEl.querySelector('.c-reaction__emoji, [data-qa="reaction_emoji"]');
        var countEl = rEl.querySelector('.c-reaction__count, [data-qa="reaction_count"]');
        reactions.push({
          name: nameEl ? nameEl.getAttribute('data-emoji') || nameEl.textContent.trim() : '',
          count: countEl ? parseInt(countEl.textContent.trim(), 10) || 1 : 1,
          users: []
        });
      }

      results.push({
        text: text,
        userName: userName,
        timestamp: timestamp,
        reactions: reactions
      });
    }
    return JSON.stringify(results);
  })()`);

  const parsed: Array<{
    text: string;
    userName: string;
    timestamp: string;
    reactions: Array<{ name: string; count: number; users: string[] }>;
  }> = typeof raw === 'string' ? JSON.parse(raw) : (raw ?? []);

  return parsed.map((m) => ({
    ts: m.timestamp,
    channelId: '',
    channelName: '',
    userId: '',
    userName: m.userName,
    text: m.text,
    replyCount: 0,
    reactions: m.reactions,
    files: [],
    isPinned: false,
  }));
}

/**
 * Get thread replies from the thread panel.
 */
export async function getThreadReplies(): Promise<SlackMessage[]> {
  const cdp = CdpClient.getInstance();
  const raw = await cdp.evaluateWithTimeout(`(function() {
    var panel = document.querySelector('.p-flexpane__inside, .p-threads_flexpane, [data-qa="threads_flexpane"]');
    if (!panel) return JSON.stringify([]);

    var msgs = panel.querySelectorAll('.c-message_kit__message, [data-qa="message_container"]');
    var results = [];
    for (var i = 0; i < msgs.length; i++) {
      var msg = msgs[i];

      var contentEl = msg.querySelector('.p-rich_text_section, .c-message_kit__text, [data-qa="message-text"]');
      var text = contentEl ? contentEl.textContent.trim() : '';
      if (!text) continue;

      var senderEl = msg.querySelector('.c-message__sender_button, .c-message_kit__sender, [data-qa="message_sender_name"]');
      var userName = senderEl ? senderEl.textContent.trim() : '';

      var tsEl = msg.querySelector('.c-timestamp, [data-qa="message_timestamp"]');
      var timestamp = tsEl ? (tsEl.getAttribute('data-ts') || tsEl.textContent.trim()) : '';

      var reactionEls = msg.querySelectorAll('.c-reaction_bar .c-reaction, [data-qa="reaction"]');
      var reactions = [];
      for (var j = 0; j < reactionEls.length; j++) {
        var rEl = reactionEls[j];
        var nameEl = rEl.querySelector('.c-reaction__emoji, [data-qa="reaction_emoji"]');
        var countEl = rEl.querySelector('.c-reaction__count, [data-qa="reaction_count"]');
        reactions.push({
          name: nameEl ? nameEl.getAttribute('data-emoji') || nameEl.textContent.trim() : '',
          count: countEl ? parseInt(countEl.textContent.trim(), 10) || 1 : 1,
          users: []
        });
      }

      results.push({
        text: text,
        userName: userName,
        timestamp: timestamp,
        reactions: reactions
      });
    }
    return JSON.stringify(results);
  })()`);

  const parsed: Array<{
    text: string;
    userName: string;
    timestamp: string;
    reactions: Array<{ name: string; count: number; users: string[] }>;
  }> = typeof raw === 'string' ? JSON.parse(raw) : (raw ?? []);

  return parsed.map((m) => ({
    ts: m.timestamp,
    channelId: '',
    channelName: '',
    userId: '',
    userName: m.userName,
    text: m.text,
    replyCount: 0,
    reactions: m.reactions,
    files: [],
    isPinned: false,
  }));
}

/**
 * Get pinned items from the channel.
 */
export async function getPinnedItems(): Promise<any[]> {
  const cdp = CdpClient.getInstance();
  const raw = await cdp.evaluateWithTimeout(`(function() {
    var items = document.querySelectorAll('.p-pinned_items__item, [data-qa="pinned_item"], .c-pinned_item');
    var results = [];
    for (var i = 0; i < items.length; i++) {
      var item = items[i];

      var contentEl = item.querySelector('.p-rich_text_section, .c-message_kit__text, [data-qa="message-text"]');
      var text = contentEl ? contentEl.textContent.trim() : '';

      var senderEl = item.querySelector('.c-message__sender_button, [data-qa="message_sender_name"]');
      var userName = senderEl ? senderEl.textContent.trim() : '';

      var tsEl = item.querySelector('.c-timestamp, [data-qa="message_timestamp"]');
      var timestamp = tsEl ? (tsEl.getAttribute('data-ts') || tsEl.textContent.trim()) : '';

      results.push({
        text: text,
        userName: userName,
        timestamp: timestamp
      });
    }
    return JSON.stringify(results);
  })()`);

  return typeof raw === 'string' ? JSON.parse(raw) : (raw ?? []);
}

/**
 * Get channel members from the members panel.
 */
export async function getChannelMembers(): Promise<any[]> {
  const cdp = CdpClient.getInstance();
  const raw = await cdp.evaluateWithTimeout(`(function() {
    var items = document.querySelectorAll('.c-member_list_item, [data-qa="member_item"], .p-channel_details__members_item');
    var results = [];
    for (var i = 0; i < items.length; i++) {
      var item = items[i];

      var nameEl = item.querySelector('.c-member_list_item__name, [data-qa="member_name"], .p-channel_details__member_name');
      var name = nameEl ? nameEl.textContent.trim() : '';

      var titleEl = item.querySelector('.c-member_list_item__title, [data-qa="member_title"]');
      var title = titleEl ? titleEl.textContent.trim() : '';

      var presenceEl = item.querySelector('.c-presence, [data-qa="member_presence"]');
      var presence = presenceEl ? presenceEl.getAttribute('data-qa-presence') || presenceEl.textContent.trim() : '';

      results.push({
        name: name,
        title: title,
        presence: presence
      });
    }
    return JSON.stringify(results);
  })()`);

  return typeof raw === 'string' ? JSON.parse(raw) : (raw ?? []);
}
