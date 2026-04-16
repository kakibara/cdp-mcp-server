// Feature: slack-mcp-tools, Property 2: ツール名プレフィックス不変条件
import { describe, it, expect } from 'vitest';
import { toolDefinitions } from '../../src/tools/index.js';

/**
 * **Validates: Requirements 1.6**
 *
 * Property 2: All tool definitions must have names starting with "slack_" prefix.
 * This is a universal property over the actual tool definitions, not a random-input test.
 */
describe('Property 2: ツール名プレフィックス不変条件', () => {
  it('全ツール定義のnameがslack_プレフィックスで始まる', () => {
    expect(toolDefinitions.length).toBeGreaterThan(0);

    for (const tool of toolDefinitions) {
      expect(tool.name, `Tool "${tool.name}" should start with "slack_"`).toMatch(/^slack_/);
    }
  });
});
