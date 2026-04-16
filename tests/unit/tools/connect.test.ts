import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockConnect = vi.fn();

vi.mock('../../../src/cdp-client.js', () => ({
  CdpClient: {
    getInstance: () => ({
      connect: mockConnect,
    }),
  },
}));

import { execute } from '../../../src/tools/connect.js';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('connect tool', () => {
  it('returns success response with target info on successful connection', async () => {
    mockConnect.mockResolvedValue({
      targetId: 'abc-123',
      targetTitle: 'Slack',
      targetUrl: 'https://app.slack.com',
    });

    const result = await execute({});
    expect(result.content).toHaveLength(1);
    expect(result.content[0].type).toBe('text');

    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.success).toBe(true);
    expect(parsed.targetId).toBe('abc-123');
    expect(parsed.targetTitle).toBe('Slack');
    expect(parsed.targetUrl).toBe('https://app.slack.com');
    expect(parsed.message).toContain('Slack');
  });

  it('passes port, host, and targetId to CdpClient.connect', async () => {
    mockConnect.mockResolvedValue({
      targetId: 'xyz',
      targetTitle: 'Slack',
      targetUrl: 'https://app.slack.com',
    });

    await execute({ port: 9222, host: 'localhost', targetId: 'xyz' });
    expect(mockConnect).toHaveBeenCalledWith({
      port: 9222,
      host: 'localhost',
      targetId: 'xyz',
    });
  });

  it('uses undefined for missing optional args', async () => {
    mockConnect.mockResolvedValue({
      targetId: 'def',
      targetTitle: 'Slack',
      targetUrl: 'https://app.slack.com',
    });

    await execute({});
    expect(mockConnect).toHaveBeenCalledWith({
      port: undefined,
      host: undefined,
      targetId: undefined,
    });
  });

  it('throws on connection failure', async () => {
    mockConnect.mockRejectedValue(new Error('Connection refused'));
    await expect(execute({})).rejects.toThrow('Connection refused');
  });
});
