import { CdpClient } from '../cdp-client.js';

// --- Internal helpers for CDP Input domain key events ---

async function dispatchKeyDown(key: string, code: string, keyCode: number, modifiers = 0): Promise<void> {
  const client = CdpClient.getInstance().getClient();
  await client.Input.dispatchKeyEvent({
    type: 'keyDown',
    key,
    code,
    keyCode,
    windowsVirtualKeyCode: keyCode,
    nativeVirtualKeyCode: keyCode,
    modifiers,
  });
}

async function dispatchKeyUp(key: string, code: string, keyCode: number, modifiers = 0): Promise<void> {
  const client = CdpClient.getInstance().getClient();
  await client.Input.dispatchKeyEvent({
    type: 'keyUp',
    key,
    code,
    keyCode,
    windowsVirtualKeyCode: keyCode,
    nativeVirtualKeyCode: keyCode,
    modifiers,
  });
}

async function pressKey(key: string, code: string, keyCode: number, modifiers = 0): Promise<void> {
  await dispatchKeyDown(key, code, keyCode, modifiers);
  await dispatchKeyUp(key, code, keyCode, modifiers);
}

async function typeChar(char: string): Promise<void> {
  const client = CdpClient.getInstance().getClient();
  await client.Input.dispatchKeyEvent({
    type: 'char',
    text: char,
  });
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// --- Exported UI operation helpers ---

/**
 * Poll for a DOM element matching the given selector until it appears or timeout.
 * @param selector - CSS selector to look for
 * @param timeout - Maximum wait time in ms (default 5000)
 * @returns true if element was found, false if timed out
 */
export async function waitForElement(selector: string, timeout = 5000): Promise<boolean> {
  const cdp = CdpClient.getInstance();
  const pollInterval = 200;
  const start = Date.now();

  while (Date.now() - start < timeout) {
    const found = await cdp.evaluateWithTimeout(
      `!!document.querySelector(${JSON.stringify(selector)})`
    );
    if (found) return true;
    await delay(pollInterval);
  }
  return false;
}

/**
 * Open Slack's quick-switcher (Cmd+K), type a search query, press Enter,
 * and wait for search results to appear.
 */
export async function executeSearch(query: string): Promise<void> {
  // Cmd+K to open search (Meta = 4 for macOS)
  await pressKey('k', 'KeyK', 75, 4);
  await delay(300);

  // Type the query character by character
  for (const char of query) {
    await typeChar(char);
  }
  await delay(200);

  // Press Enter to execute search
  await pressKey('Enter', 'Enter', 13);

  // Wait for search results container to appear
  await waitForElement('.c-search__results, .p-search_results', 5000);
}

/**
 * Navigate to a channel using Cmd+K quick-switcher.
 */
export async function navigateToChannel(channelName: string): Promise<void> {
  // Cmd+K to open quick-switcher
  await pressKey('k', 'KeyK', 75, 4);
  await delay(300);

  // Type the channel name
  for (const char of channelName) {
    await typeChar(char);
  }
  await delay(500);

  // Press Enter to navigate to the channel
  await pressKey('Enter', 'Enter', 13);
  await delay(300);
}

/**
 * Focus the message input area in the current channel/DM.
 */
export async function focusMessageInput(): Promise<void> {
  const cdp = CdpClient.getInstance();
  await cdp.evaluateWithTimeout(`(function() {
    var input = document.querySelector('[data-qa="message_input"] [contenteditable="true"]')
      || document.querySelector('.ql-editor')
      || document.querySelector('[role="textbox"]');
    if (input) {
      input.focus();
      return true;
    }
    return false;
  })()`);
}

/**
 * Type text into the currently focused input and press Enter to send.
 */
export async function typeAndSend(text: string): Promise<void> {
  for (const char of text) {
    await typeChar(char);
  }
  await delay(100);
  await pressKey('Enter', 'Enter', 13);
}
