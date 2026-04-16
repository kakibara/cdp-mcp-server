// Common response types

export interface ToolResponse {
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

export interface SuccessResult<T> {
  success: true;
  data: T;
  pagination?: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface ErrorResult {
  success: false;
  error: string;
  code?: string;
}

// Slack domain models

export interface SlackChannel {
  id: string;
  name: string;
  nameNormalized?: string;
  isPrivate: boolean;
  isArchived: boolean;
  isMember: boolean;
  topic: string;
  purpose: string;
  memberCount: number;
  unreadCount: number;
  unreadMentionCount: number;
  lastRead: string;
}

export interface SlackUser {
  id: string;
  name: string;
  realName: string;
  email: string;
  title: string;
  statusText: string;
  statusEmoji: string;
  timezone: string;
  timezoneOffset: number;
  isBot: boolean;
  presence: 'active' | 'away';
  avatarUrl: string;
}

export interface SlackReaction {
  name: string;
  count: number;
  users: string[];
}

export interface SlackFileRef {
  id: string;
  name: string;
  mimetype: string;
  size: number;
  url: string;
}

export interface SlackMessage {
  ts: string;
  channelId: string;
  channelName: string;
  userId: string;
  userName: string;
  text: string;
  threadTs?: string;
  replyCount: number;
  reactions: SlackReaction[];
  files: SlackFileRef[];
  isPinned: boolean;
  permalink?: string;
}

export interface SlackThread {
  parentMessage: SlackMessage;
  replies: SlackMessage[];
  participantIds: string[];
  replyCount: number;
  lastReplyTs: string;
}

// Additional types

export interface SearchResult {
  query: string;
  messages: SlackMessage[];
  total: number;
}

export interface UnreadInfo {
  channelId: string;
  channelName: string;
  unreadCount: number;
  unreadMentionCount: number;
  lastRead: string;
}

export interface SavedItem {
  type: 'message' | 'file';
  channelId: string;
  channelName: string;
  message?: SlackMessage;
  file?: SlackFileRef;
  savedAt: string;
}

export interface SlackBookmark {
  id: string;
  title: string;
  url: string;
  channelId: string;
}

export interface SlackCanvas {
  id: string;
  title: string;
  channelId?: string;
}

export interface ReactionStats {
  channelName: string;
  period: { from: string; to: string };
  reactions: Array<{ name: string; count: number }>;
}

export interface UserActivity {
  userId: string;
  userName: string;
  recentMessages: SlackMessage[];
  recentReactions: Array<{ message: SlackMessage; reaction: string }>;
}

// Query and pagination types

export interface SearchQueryOptions {
  keyword?: string;
  channel?: string;
  from?: string;
  before?: string;
  after?: string;
  hasReaction?: string;
  hasLink?: boolean;
  hasFile?: boolean;
  isPinned?: boolean;
  excludeBots?: boolean;
  regexPattern?: string;
  minReplies?: number;
}

export interface PaginationOptions {
  limit?: number;
  offset?: number;
}
