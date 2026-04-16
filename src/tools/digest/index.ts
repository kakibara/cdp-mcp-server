import type { ToolResponse } from '../../types.js';
import * as morningDigest from './morning-digest.js';
import * as projectSummary from './project-summary.js';
import * as topicSearch from './topic-search.js';
import * as userActivity from './user-activity.js';
import * as meetingContext from './meeting-context.js';
import * as handoverInfo from './handover-info.js';
import * as decisionTracker from './decision-tracker.js';
import * as faqFinder from './faq-finder.js';
import * as similarQuestions from './similar-questions.js';

export const definitions = [
  {
    name: 'slack_digest_morning',
    description: 'Morning catchup digest: summarizes unread channels since last night, showing top unread channels with recent messages',
    inputSchema: {
      type: 'object' as const,
      properties: {
        maxChannels: { type: 'number', description: 'Max number of top unread channels to include (default: 5)' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_digest_project_summary',
    description: 'Cross-project summary: collects messages from multiple channels related to a project',
    inputSchema: {
      type: 'object' as const,
      properties: {
        project: { type: 'string', description: 'Project name to search for' },
        channels: { type: 'array', items: { type: 'string' }, description: 'List of channel names to search across' },
        after: { type: 'string', description: 'Search after date (YYYY-MM-DD)' },
        before: { type: 'string', description: 'Search before date (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_digest_topic_search',
    description: 'Cross-channel topic search: searches for a topic keyword across all channels and groups results by channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        topic: { type: 'string', description: 'Topic keyword to search for' },
        after: { type: 'string', description: 'Search after date (YYYY-MM-DD)' },
        before: { type: 'string', description: 'Search before date (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['topic'],
    },
  },
  {
    name: 'slack_digest_user_activity',
    description: 'User activity summary: collects recent posts and reactions for a specified user',
    inputSchema: {
      type: 'object' as const,
      properties: {
        user: { type: 'string', description: 'Username to get activity for' },
        after: { type: 'string', description: 'Search after date (YYYY-MM-DD)' },
        before: { type: 'string', description: 'Search before date (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['user'],
    },
  },
  {
    name: 'slack_digest_meeting_context',
    description: 'Pre-meeting context collection: gathers relevant messages from channels and participants before a meeting',
    inputSchema: {
      type: 'object' as const,
      properties: {
        meeting: { type: 'string', description: 'Meeting name or topic to search for' },
        participants: { type: 'array', items: { type: 'string' }, description: 'List of participant usernames' },
        channels: { type: 'array', items: { type: 'string' }, description: 'List of relevant channel names' },
        after: { type: 'string', description: 'Search after date (YYYY-MM-DD)' },
        before: { type: 'string', description: 'Search before date (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_digest_handover',
    description: 'Handover info collection: gathers decisions, open issues, and assignments for project handover',
    inputSchema: {
      type: 'object' as const,
      properties: {
        project: { type: 'string', description: 'Project name to collect handover info for' },
        channels: { type: 'array', items: { type: 'string' }, description: 'List of channel names to search across' },
        after: { type: 'string', description: 'Search after date (YYYY-MM-DD)' },
        before: { type: 'string', description: 'Search before date (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_digest_decisions',
    description: 'Decision tracking: finds messages containing decision keywords (決定, 決まった, decided, agreed) in a channel',
    inputSchema: {
      type: 'object' as const,
      properties: {
        channel: { type: 'string', description: 'Channel name to track decisions in' },
        after: { type: 'string', description: 'Search after date (YYYY-MM-DD)' },
        before: { type: 'string', description: 'Search before date (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['channel'],
    },
  },
  {
    name: 'slack_digest_faq',
    description: 'FAQ pattern discovery: finds question-like messages (containing ?, 教えて, how to) and ranks by reply count',
    inputSchema: {
      type: 'object' as const,
      properties: {
        keyword: { type: 'string', description: 'Optional keyword to narrow FAQ search' },
        channel: { type: 'string', description: 'Optional channel to search in' },
        after: { type: 'string', description: 'Search after date (YYYY-MM-DD)' },
        before: { type: 'string', description: 'Search before date (YYYY-MM-DD)' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
    },
  },
  {
    name: 'slack_digest_similar_questions',
    description: 'Similar question search: finds past questions similar to the given question text',
    inputSchema: {
      type: 'object' as const,
      properties: {
        question: { type: 'string', description: 'Question text to find similar questions for' },
        channel: { type: 'string', description: 'Optional channel to search in' },
        limit: { type: 'number', description: 'Max results to return (default: 20, max: 100)' },
        offset: { type: 'number', description: 'Offset for pagination (default: 0)' },
      },
      required: ['question'],
    },
  },
];

export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>> = {
  slack_digest_morning: morningDigest.execute,
  slack_digest_project_summary: projectSummary.execute,
  slack_digest_topic_search: topicSearch.execute,
  slack_digest_user_activity: userActivity.execute,
  slack_digest_meeting_context: meetingContext.execute,
  slack_digest_handover: handoverInfo.execute,
  slack_digest_decisions: decisionTracker.execute,
  slack_digest_faq: faqFinder.execute,
  slack_digest_similar_questions: similarQuestions.execute,
};
