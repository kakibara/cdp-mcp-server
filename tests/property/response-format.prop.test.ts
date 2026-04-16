// Feature: slack-mcp-tools, Property 5: レスポンス形式の不変条件
import { describe, it, expect } from 'vitest';
import { handleToolCall } from '../../src/tools/index.js';

/**
 * **Validates: Requirements 13.4, 13.5**
 *
 * Property 5: All tool responses must have a `content` array where each element
 * has `{type: 'text', text: string}` format. Error responses must also set `isError: true`.
 */
describe('Property 5: レスポンス形式の不変条件', () => {
  it('未知のツール名に対してcontent配列を持つレスポンスを返す', async () => {
    const result = await handleToolCall('nonexistent_tool', {});

    expect(result).toHaveProperty('content');
    expect(Array.isArray(result.content)).toBe(true);
    expect(result.content.length).toBeGreaterThan(0);

    for (const item of result.content) {
      expect(item).toHaveProperty('type', 'text');
      expect(typeof item.text).toBe('string');
    }
  });

  it('未知のツール名に対してisError: trueが設定される', async () => {
    const result = await handleToolCall('nonexistent_tool', {});

    expect(result.isError).toBe(true);
  });

  it('エラーレスポンスのtextがJSON形式のエラーメッセージを含む', async () => {
    const result = await handleToolCall('unknown_tool_xyz', {});

    expect(result.content.length).toBe(1);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveProperty('error');
    expect(typeof parsed.error).toBe('string');
    expect(parsed.error).toContain('Unknown tool');
  });
});
