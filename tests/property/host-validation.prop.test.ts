// Feature: slack-mcp-tools, Property 1: ホストバリデーション
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { CdpClient } from '../../src/cdp-client.js';

const ALLOWED_HOSTS = ['localhost', '127.0.0.1', '::1'];

/**
 * **Validates: Requirements 1.2**
 *
 * Property 1: ホストバリデーション
 * 任意の文字列に対して、CdpClientのホストバリデーションは
 * localhost、127.0.0.1、::1のみを許可し、それ以外の全ての文字列を拒否する。
 *
 * We test through the static `listTargets` method which also validates hosts
 * and is easier to test since it doesn't modify instance state.
 */
describe('Property 1: ホストバリデーション', () => {
  it('許可されていない任意のホストに対して "not allowed" エラーをスローする', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string().filter((s) => !ALLOWED_HOSTS.includes(s)),
        async (arbitraryHost) => {
          await expect(
            CdpClient.listTargets({ host: arbitraryHost }),
          ).rejects.toThrow('not allowed');
        },
      ),
      { numRuns: 100 },
    );
  });

  it('許可されたホスト (localhost, 127.0.0.1, ::1) は "not allowed" エラーをスローしない', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(...ALLOWED_HOSTS),
        async (allowedHost) => {
          try {
            await CdpClient.listTargets({ host: allowedHost });
          } catch (err: any) {
            // Connection errors (ECONNREFUSED etc.) are expected since
            // there's no actual CDP server running — the key assertion is
            // that the error is NOT a host validation rejection.
            expect(err.message).not.toContain('not allowed');
          }
        },
      ),
      { numRuns: 100 },
    );
  });
});
