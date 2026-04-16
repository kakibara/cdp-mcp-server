import { SearchQueryOptions } from '../types.js';

export { SearchQueryOptions };

export function buildSearchQuery(options: SearchQueryOptions): string {
  const parts: string[] = [];

  if (options.keyword) {
    parts.push(options.keyword);
  }
  if (options.channel) {
    parts.push(`in:${options.channel}`);
  }
  if (options.from) {
    parts.push(`from:${options.from}`);
  }
  if (options.before) {
    parts.push(`before:${options.before}`);
  }
  if (options.after) {
    parts.push(`after:${options.after}`);
  }
  if (options.hasReaction) {
    parts.push(`has::${options.hasReaction}:`);
  }
  if (options.hasLink) {
    parts.push('has:link');
  }
  if (options.hasFile) {
    parts.push('has:file');
  }
  if (options.isPinned) {
    parts.push('is:pinned');
  }

  return parts.join(' ');
}
