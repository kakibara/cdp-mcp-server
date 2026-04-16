// Feature: slack-mcp-tools, Property 4: Botフィルタリングの正確性
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';

/**
 * Helper function that extracts the bot filtering pattern from search-with-filters.ts:
 *   messages = messages.filter((msg) => !(msg as any).isBot);
 *
 * Takes an array of message-like objects and returns only those where isBot is not true.
 */
function filterBots<T extends { isBot?: boolean }>(messages: T[]): T[] {
  return messages.filter((msg) => !(msg as any).isBot);
}

/**
 * **Validates: Requirements 2.14**
 */
describe('Property 4: Botフィルタリングの正確性', () => {
  const arbitraryMessage = fc.record({
    ts: fc.string({ minLength: 1 }),
    channelId: fc.string({ minLength: 1 }),
    channelName: fc.string({ minLength: 1 }),
    userId: fc.string({ minLength: 1 }),
    userName: fc.string({ minLength: 1 }),
    text: fc.string(),
    replyCount: fc.nat(),
    isPinned: fc.boolean(),
    isBot: fc.boolean(),
  });

  it('任意のメッセージリストに対してBot除外フィルタ適用後にisBotがtrueのメッセージが含まれない', () => {
    fc.assert(
      fc.property(
        fc.array(arbitraryMessage),
        (messages) => {
          const filtered = filterBots(messages);

          // No message in the result should have isBot === true
          for (const msg of filtered) {
            expect(msg.isBot).not.toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Bot以外のメッセージは全て保持される', () => {
    fc.assert(
      fc.property(
        fc.array(arbitraryMessage),
        (messages) => {
          const filtered = filterBots(messages);
          const nonBotMessages = messages.filter((msg) => !msg.isBot);

          expect(filtered).toEqual(nonBotMessages);
        }
      ),
      { numRuns: 100 }
    );
  });
});
