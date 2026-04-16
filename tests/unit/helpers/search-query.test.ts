import { describe, it, expect } from 'vitest';
import { buildSearchQuery } from '../../../src/helpers/search-query.js';

describe('buildSearchQuery', () => {
  it('returns empty string when no options are set', () => {
    expect(buildSearchQuery({})).toBe('');
  });

  it('includes keyword as-is', () => {
    expect(buildSearchQuery({ keyword: 'hello' })).toBe('hello');
  });

  it('converts channel to in: modifier', () => {
    expect(buildSearchQuery({ channel: 'general' })).toBe('in:general');
  });

  it('converts from to from: modifier', () => {
    expect(buildSearchQuery({ from: 'alice' })).toBe('from:alice');
  });

  it('converts before to before: modifier', () => {
    expect(buildSearchQuery({ before: '2024-01-01' })).toBe('before:2024-01-01');
  });

  it('converts after to after: modifier', () => {
    expect(buildSearchQuery({ after: '2024-01-01' })).toBe('after:2024-01-01');
  });

  it('converts hasReaction to has::emoji: modifier', () => {
    expect(buildSearchQuery({ hasReaction: 'thumbsup' })).toBe('has::thumbsup:');
  });

  it('converts hasLink true to has:link', () => {
    expect(buildSearchQuery({ hasLink: true })).toBe('has:link');
  });

  it('converts hasFile true to has:file', () => {
    expect(buildSearchQuery({ hasFile: true })).toBe('has:file');
  });

  it('converts isPinned true to is:pinned', () => {
    expect(buildSearchQuery({ isPinned: true })).toBe('is:pinned');
  });

  it('skips hasLink when false', () => {
    expect(buildSearchQuery({ hasLink: false })).toBe('');
  });

  it('skips hasFile when false', () => {
    expect(buildSearchQuery({ hasFile: false })).toBe('');
  });

  it('skips isPinned when false', () => {
    expect(buildSearchQuery({ isPinned: false })).toBe('');
  });

  it('joins multiple conditions with spaces', () => {
    const query = buildSearchQuery({
      keyword: 'deploy',
      channel: 'engineering',
      from: 'bob',
      after: '2024-06-01',
      before: '2024-07-01',
      hasFile: true,
      isPinned: true,
    });
    expect(query).toBe('deploy in:engineering from:bob before:2024-07-01 after:2024-06-01 has:file is:pinned');
  });

  it('skips undefined fields', () => {
    const query = buildSearchQuery({
      keyword: 'test',
      channel: undefined,
      from: undefined,
    });
    expect(query).toBe('test');
  });
});
