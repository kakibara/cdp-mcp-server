import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock CdpClient before importing the module under test
vi.mock('../../../src/cdp-client.js', () => {
  const dispatchKeyEvent = vi.fn().mockResolvedValue(undefined);
  const evaluateWithTimeout = vi.fn().mockResolvedValue(undefined);
  const mockClient = {
    Input: { dispatchKeyEvent },
    Runtime: { evaluate: vi.fn() },
  };
  return {
    CdpClient: {
      getInstance: () => ({
        getClient: () => mockClient,
        evaluateWithTimeout,
      }),
    },
    __mockClient: mockClient,
    __dispatchKeyEvent: dispatchKeyEvent,
    __evaluateWithTimeout: evaluateWithTimeout,
  };
});

import {
  executeSearch,
  navigateToChannel,
  focusMessageInput,
  typeAndSend,
  waitForElement,
} from '../../../src/helpers/slack-nav.js';

// Access mocks
const cdpMock = await import('../../../src/cdp-client.js') as any;
const dispatchKeyEvent: ReturnType<typeof vi.fn> = cdpMock.__dispatchKeyEvent;
const evaluateWithTimeout: ReturnType<typeof vi.fn> = cdpMock.__evaluateWithTimeout;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  dispatchKeyEvent.mockClear();
  evaluateWithTimeout.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('waitForElement', () => {
  it('returns true immediately when element exists', async () => {
    evaluateWithTimeout.mockResolvedValueOnce(true);
    const result = await waitForElement('.my-selector');
    expect(result).toBe(true);
    expect(evaluateWithTimeout).toHaveBeenCalledWith(
      '!!document.querySelector(".my-selector")'
    );
  });

  it('returns false after timeout when element never appears', async () => {
    evaluateWithTimeout.mockResolvedValue(false);
    const result = await waitForElement('.missing', 400);
    expect(result).toBe(false);
  });

  it('returns true when element appears on a later poll', async () => {
    evaluateWithTimeout
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    const result = await waitForElement('.delayed', 5000);
    expect(result).toBe(true);
    expect(evaluateWithTimeout).toHaveBeenCalledTimes(3);
  });
});

describe('executeSearch', () => {
  it('dispatches Cmd+K, types query chars, presses Enter', async () => {
    // waitForElement will find the results element immediately
    evaluateWithTimeout.mockResolvedValue(true);

    await executeSearch('hello');

    // Cmd+K: keyDown + keyUp
    const calls = dispatchKeyEvent.mock.calls;
    expect(calls[0][0]).toMatchObject({ type: 'keyDown', key: 'k', modifiers: 4 });
    expect(calls[1][0]).toMatchObject({ type: 'keyUp', key: 'k', modifiers: 4 });

    // 5 chars typed
    const charCalls = calls.filter((c: any) => c[0].type === 'char');
    expect(charCalls).toHaveLength(5);
    expect(charCalls.map((c: any) => c[0].text).join('')).toBe('hello');

    // Enter key at the end (before waitForElement)
    const enterDown = calls.find(
      (c: any) => c[0].type === 'keyDown' && c[0].key === 'Enter'
    );
    expect(enterDown).toBeDefined();
  });
});

describe('navigateToChannel', () => {
  it('dispatches Cmd+K, types channel name, presses Enter', async () => {
    await navigateToChannel('general');

    const calls = dispatchKeyEvent.mock.calls;
    // Cmd+K
    expect(calls[0][0]).toMatchObject({ type: 'keyDown', key: 'k', modifiers: 4 });

    // Channel name chars
    const charCalls = calls.filter((c: any) => c[0].type === 'char');
    expect(charCalls.map((c: any) => c[0].text).join('')).toBe('general');

    // Enter
    const enterDown = calls.find(
      (c: any) => c[0].type === 'keyDown' && c[0].key === 'Enter'
    );
    expect(enterDown).toBeDefined();
  });
});

describe('focusMessageInput', () => {
  it('calls evaluateWithTimeout with focus script', async () => {
    evaluateWithTimeout.mockResolvedValueOnce(true);
    await focusMessageInput();
    expect(evaluateWithTimeout).toHaveBeenCalledTimes(1);
    const expr = evaluateWithTimeout.mock.calls[0][0] as string;
    expect(expr).toContain('focus()');
    expect(expr).toContain('message_input');
  });
});

describe('typeAndSend', () => {
  it('types each character then presses Enter', async () => {
    await typeAndSend('hi');

    const calls = dispatchKeyEvent.mock.calls;
    const charCalls = calls.filter((c: any) => c[0].type === 'char');
    expect(charCalls).toHaveLength(2);
    expect(charCalls[0][0].text).toBe('h');
    expect(charCalls[1][0].text).toBe('i');

    // Enter at the end
    const enterDown = calls.find(
      (c: any) => c[0].type === 'keyDown' && c[0].key === 'Enter'
    );
    expect(enterDown).toBeDefined();
  });
});
