import { CdpClient } from '../cdp-client.js';
import type { SlackChannel, SlackUser, UnreadInfo } from '../types.js';

export class ReduxAccessError extends Error {
  code = 'REDUX_ACCESS_FAILED';
  constructor(detail?: string) {
    super(
      detail
        ? `Redux store access failed: ${detail}`
        : 'Redux store not found. Ensure Slack Desktop is fully loaded.',
    );
    this.name = 'ReduxAccessError';
  }
}

// ---------------------------------------------------------------------------
// Core: React fiber-based Redux store access
// ---------------------------------------------------------------------------

/** JS expression that finds the Redux store via React fiber tree and returns context. */
const FIBER_STORE_EXPR = `(function() {
  var container = document.querySelector('.p-client_container');
  if (!container) return JSON.stringify({ error: 'no container' });
  var fiberKey = Object.keys(container).find(function(k) {
    return k.startsWith('__reactFiber') || k.startsWith('__reactContainer');
  });
  if (!fiberKey) return JSON.stringify({ error: 'no fiber key' });
  var fiber = container[fiberKey];
  var queue = [fiber];
  var visited = new Set();
  var store = null;
  while (queue.length > 0) {
    var current = queue.shift();
    if (!current || visited.has(current)) continue;
    visited.add(current);
    if (current.pendingProps && current.pendingProps.store &&
        typeof current.pendingProps.store.getState === 'function') {
      store = current.pendingProps.store;
      break;
    }
    if (current.child) queue.push(current.child);
    if (current.sibling) queue.push(current.sibling);
    if (current.return) queue.push(current.return);
  }
  if (!store) return JSON.stringify({ error: 'no store' });
  var state = store.getState();
  var teamId = state.workspaces.focusedWorkspace;
  var meta = state.workspaces.workspacesMeta[teamId];
  return JSON.stringify({
    token: meta.token,
    teamId: teamId,
    userId: meta.user_id
  });
})()`;

export interface SlackContext {
  token: string;
  teamId: string;
  userId: string;
}

/**
 * Get Slack context (token, teamId, userId) by walking the React fiber tree
 * to find the Redux store inside the Slack Desktop Electron page.
 */
export async function getSlackContext(): Promise<SlackContext> {
  const cdp = CdpClient.getInstance();
  let raw: string;
  try {
    raw = await cdp.evaluateWithTimeout(FIBER_STORE_EXPR, 8000) as string;
  } catch {
    throw new ReduxAccessError('CDP evaluation failed');
  }
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (parsed.error) {
    throw new ReduxAccessError(parsed.error);
  }
  if (!parsed.token || !parsed.teamId) {
    throw new ReduxAccessError('token or teamId missing from store state');
  }
  return { token: parsed.token, teamId: parsed.teamId, userId: parsed.userId };
}

// ---------------------------------------------------------------------------
// slackApiCall – call any Slack Web API method via fetch inside the page
// ---------------------------------------------------------------------------

/**
 * Call a Slack Web API method by executing `fetch('/api/<method>')` inside the
 * Slack Desktop page context via CDP Runtime.evaluate.
 *
 * @param method  Slack API method name, e.g. "conversations.list"
 * @param params  Key-value pairs to send as form-urlencoded body (token is added automatically)
 * @returns       Parsed JSON response from the API
 */
export async function slackApiCall(
  method: string,
  params: Record<string, string> = {},
): Promise<any> {
  const { token } = await getSlackContext();

  // Build URL-encoded body parts (token first, then caller params)
  const bodyParts = [`token=${encodeURIComponent(token)}`];
  for (const [k, v] of Object.entries(params)) {
    bodyParts.push(`${encodeURIComponent(k)}=${encodeURIComponent(v)}`);
  }
  const body = bodyParts.join('&');

  const expr = `(function() {
  return fetch('/api/${method}', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    credentials: 'include',
    body: ${JSON.stringify(body)}
  }).then(function(r) { return r.json(); })
    .then(function(data) { return JSON.stringify(data); });
})()`;

  const cdp = CdpClient.getInstance();
  const client = cdp.getClient();
  const { result, exceptionDetails } = await Promise.race([
    client.Runtime.evaluate({ expression: expr, awaitPromise: true, returnByValue: true }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Slack API call timed out (15s)')), 15000),
    ),
  ]);

  if (exceptionDetails) {
    throw new Error(`Slack API ${method} failed: ${exceptionDetails.text ?? 'unknown error'}`);
  }

  const data = typeof result?.value === 'string' ? JSON.parse(result.value) : result?.value;
  if (data && data.ok === false) {
    throw new Error(`Slack API ${method} error: ${data.error ?? 'unknown'}`);
  }
  return data;
}

// ---------------------------------------------------------------------------
// High-level helpers (same signatures as before, now backed by Web API)
// ---------------------------------------------------------------------------

export async function getTeamId(): Promise<string> {
  const ctx = await getSlackContext();
  return ctx.teamId;
}

export async function getReduxState(path?: string): Promise<any> {
  const pathExpr = path
    ? `var parts = ${JSON.stringify(path)}.split('.');
       var current = state;
       for (var i = 0; i < parts.length; i++) {
         if (current == null) return null;
         current = current[parts[i]];
       }
       return JSON.stringify(current);`
    : `return JSON.stringify(state);`;

  const expr = `(function() {
  var container = document.querySelector('.p-client_container');
  if (!container) throw new Error('no container');
  var fiberKey = Object.keys(container).find(function(k) {
    return k.startsWith('__reactFiber') || k.startsWith('__reactContainer');
  });
  if (!fiberKey) throw new Error('no fiber key');
  var fiber = container[fiberKey];
  var queue = [fiber];
  var visited = new Set();
  var store = null;
  while (queue.length > 0) {
    var current = queue.shift();
    if (!current || visited.has(current)) continue;
    visited.add(current);
    if (current.pendingProps && current.pendingProps.store &&
        typeof current.pendingProps.store.getState === 'function') {
      store = current.pendingProps.store;
      break;
    }
    if (current.child) queue.push(current.child);
    if (current.sibling) queue.push(current.sibling);
    if (current.return) queue.push(current.return);
  }
  if (!store) throw new Error('no store');
  var state = store.getState();
  ${pathExpr}
})()`;

  const cdp = CdpClient.getInstance();
  try {
    const raw = await cdp.evaluateWithTimeout(expr, 8000);
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    throw new ReduxAccessError();
  }
}

export async function getChannels(): Promise<SlackChannel[]> {
  const allChannels: SlackChannel[] = [];
  let cursor: string | undefined;

  do {
    const params: Record<string, string> = {
      types: 'public_channel,private_channel',
      exclude_archived: 'false',
      limit: '200',
    };
    if (cursor) params.cursor = cursor;

    const data = await slackApiCall('conversations.list', params);
    const channels: any[] = data.channels ?? [];
    for (const ch of channels) {
      allChannels.push({
        id: ch.id ?? '',
        name: ch.name ?? '',
        nameNormalized: ch.name_normalized ?? ch.name ?? '',
        isPrivate: !!ch.is_private,
        isArchived: !!ch.is_archived,
        isMember: !!ch.is_member,
        topic: ch.topic?.value ?? '',
        purpose: ch.purpose?.value ?? '',
        memberCount: ch.num_members ?? 0,
        unreadCount: ch.unread_count ?? 0,
        unreadMentionCount: ch.unread_count_display ?? 0,
        lastRead: ch.last_read ?? '',
      });
    }

    cursor = data.response_metadata?.next_cursor || undefined;
  } while (cursor);

  return allChannels;
}

export async function getChannel(nameOrId: string): Promise<SlackChannel | null> {
  // Try direct lookup first
  try {
    const data = await slackApiCall('conversations.info', { channel: nameOrId });
    const ch = data.channel;
    if (ch) {
      return {
        id: ch.id ?? '',
        name: ch.name ?? '',
        nameNormalized: ch.name_normalized ?? ch.name ?? '',
        isPrivate: !!ch.is_private,
        isArchived: !!ch.is_archived,
        isMember: !!ch.is_member,
        topic: ch.topic?.value ?? '',
        purpose: ch.purpose?.value ?? '',
        memberCount: ch.num_members ?? 0,
        unreadCount: ch.unread_count ?? 0,
        unreadMentionCount: ch.unread_count_display ?? 0,
        lastRead: ch.last_read ?? '',
      };
    }
  } catch {
    // If direct lookup fails (e.g. nameOrId is a name, not an ID), fall back to list
  }
  const channels = await getChannels();
  return channels.find((ch) => ch.id === nameOrId || ch.name === nameOrId) ?? null;
}

export async function getUsers(): Promise<SlackUser[]> {
  const data = await slackApiCall('users.list', { limit: '1000' });
  const members: any[] = data.members ?? [];
  return members.map((u: any) => {
    const profile = u.profile ?? {};
    return {
      id: u.id ?? '',
      name: u.name ?? '',
      realName: profile.real_name ?? u.real_name ?? '',
      email: profile.email ?? '',
      title: profile.title ?? '',
      statusText: profile.status_text ?? '',
      statusEmoji: profile.status_emoji ?? '',
      timezone: u.tz ?? '',
      timezoneOffset: u.tz_offset ?? 0,
      isBot: !!u.is_bot,
      presence: (u.presence as 'active' | 'away') ?? 'away',
      avatarUrl: profile.image_72 ?? profile.image_48 ?? '',
    };
  });
}

export async function getUser(nameOrId: string): Promise<SlackUser | null> {
  // Try direct lookup by ID first
  try {
    const data = await slackApiCall('users.info', { user: nameOrId });
    const u = data.user;
    if (u) {
      const profile = u.profile ?? {};
      return {
        id: u.id ?? '',
        name: u.name ?? '',
        realName: profile.real_name ?? u.real_name ?? '',
        email: profile.email ?? '',
        title: profile.title ?? '',
        statusText: profile.status_text ?? '',
        statusEmoji: profile.status_emoji ?? '',
        timezone: u.tz ?? '',
        timezoneOffset: u.tz_offset ?? 0,
        isBot: !!u.is_bot,
        presence: (u.presence as 'active' | 'away') ?? 'away',
        avatarUrl: profile.image_72 ?? profile.image_48 ?? '',
      };
    }
  } catch {
    // Fall back to list search if direct lookup fails (e.g. nameOrId is a username)
  }
  const users = await getUsers();
  return users.find((u) => u.id === nameOrId || u.name === nameOrId) ?? null;
}

export async function getCurrentUser(): Promise<SlackUser> {
  const ctx = await getSlackContext();
  const data = await slackApiCall('users.info', { user: ctx.userId });
  const u = data.user;
  if (!u) throw new Error('Current user not found');
  const profile = u.profile ?? {};
  return {
    id: u.id ?? '',
    name: u.name ?? '',
    realName: profile.real_name ?? u.real_name ?? '',
    email: profile.email ?? '',
    title: profile.title ?? '',
    statusText: profile.status_text ?? '',
    statusEmoji: profile.status_emoji ?? '',
    timezone: u.tz ?? '',
    timezoneOffset: u.tz_offset ?? 0,
    isBot: !!u.is_bot,
    presence: (u.presence as 'active' | 'away') ?? 'away',
    avatarUrl: profile.image_72 ?? profile.image_48 ?? '',
  };
}

export async function getUnreadCounts(): Promise<UnreadInfo[]> {
  const data = await slackApiCall('conversations.list', {
    types: 'public_channel,private_channel',
    exclude_archived: 'true',
    limit: '1000',
  });
  const channels: any[] = data.channels ?? [];
  const unreads: UnreadInfo[] = [];
  for (const ch of channels) {
    const unread = ch.unread_count ?? 0;
    const mentions = ch.unread_count_display ?? 0;
    if (unread > 0 || mentions > 0) {
      unreads.push({
        channelId: ch.id ?? '',
        channelName: ch.name ?? '',
        unreadCount: unread,
        unreadMentionCount: mentions,
        lastRead: ch.last_read ?? '',
      });
    }
  }
  return unreads;
}
