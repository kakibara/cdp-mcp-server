import * as connect from './connect.js';
import * as listTargets from './list-targets.js';
import * as pageInfo from './page-info.js';
import * as evaluateJs from './evaluate-js.js';
import * as dom from './dom.js';
import * as screenshot from './screenshot.js';
import * as navigate from './navigate.js';
import * as click from './click.js';
import * as typeText from './type-text.js';
import * as pressKey from './press-key.js';

export const toolDefinitions = [
  {
    name: 'connect',
    description: 'Connect to a CDP debug port of an Electron/Chromium application',
    inputSchema: {
      type: 'object' as const,
      properties: {
        port: { type: 'number', description: 'Debug port (default: 9222)' },
        host: { type: 'string', description: 'Host (default: localhost, only localhost allowed)' },
        targetId: { type: 'string', description: 'Target ID to connect to (default: first page target)' },
      },
    },
  },
  {
    name: 'list_targets',
    description: 'List available CDP targets (tabs/windows) on the debug port',
    inputSchema: {
      type: 'object' as const,
      properties: {
        host: { type: 'string', description: 'Host (default: localhost)' },
        port: { type: 'number', description: 'Debug port (default: 9222)' },
        type: { type: 'string', description: 'Filter by target type (page, background_page, service_worker)' },
      },
    },
  },
  {
    name: 'get_page_info',
    description: 'Get current page information (URL, title, viewport, user agent)',
    inputSchema: { type: 'object' as const, properties: {} },
  },
  {
    name: 'evaluate_js',
    description: 'Execute JavaScript in the connected page context via Runtime.evaluate',
    inputSchema: {
      type: 'object' as const,
      properties: {
        expression: { type: 'string', description: 'JavaScript expression to evaluate' },
        awaitPromise: { type: 'boolean', description: 'Wait for promise resolution (default: true)' },
        returnByValue: { type: 'boolean', description: 'Return serialized value (default: true)' },
      },
      required: ['expression'],
    },
  },
  {
    name: 'get_dom_element',
    description: 'Get DOM element info by CSS selector (tag, attributes, bounding box, text)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        selector: { type: 'string', description: 'CSS selector' },
        includeChildren: { type: 'boolean', description: 'Include child elements (default: false)' },
        depth: { type: 'number', description: 'Child traversal depth (default: 1)' },
      },
      required: ['selector'],
    },
  },
  {
    name: 'take_screenshot',
    description: 'Capture a screenshot of the page or a specific element',
    inputSchema: {
      type: 'object' as const,
      properties: {
        selector: { type: 'string', description: 'CSS selector to capture specific element' },
        format: { type: 'string', enum: ['png', 'jpeg', 'webp'], description: 'Image format (default: png)' },
        quality: { type: 'number', description: 'JPEG/WebP quality 0-100 (default: 80)' },
      },
    },
  },
  {
    name: 'navigate',
    description: 'Navigate to a URL in the connected page',
    inputSchema: {
      type: 'object' as const,
      properties: {
        url: { type: 'string', description: 'URL to navigate to' },
        timeout: { type: 'number', description: 'Navigation timeout in ms (default: 30000)' },
      },
      required: ['url'],
    },
  },
  {
    name: 'click_element',
    description: 'Click a DOM element by CSS selector',
    inputSchema: {
      type: 'object' as const,
      properties: {
        selector: { type: 'string', description: 'CSS selector of element to click' },
        button: { type: 'string', enum: ['left', 'right', 'middle'], description: 'Mouse button (default: left)' },
        clickCount: { type: 'number', description: 'Click count (default: 1, 2 for double-click)' },
      },
      required: ['selector'],
    },
  },
  {
    name: 'type_text',
    description: 'Type text into the focused element or a specified element',
    inputSchema: {
      type: 'object' as const,
      properties: {
        text: { type: 'string', description: 'Text to type' },
        selector: { type: 'string', description: 'CSS selector to focus before typing' },
        delay: { type: 'number', description: 'Delay between keystrokes in ms (default: 0)' },
      },
      required: ['text'],
    },
  },
  {
    name: 'press_key',
    description: 'Press a special key (Enter, Tab, Escape, Arrow keys, etc.)',
    inputSchema: {
      type: 'object' as const,
      properties: {
        key: { type: 'string', description: 'Key name: Enter, Tab, Escape, Backspace, Delete, Space, ArrowUp/Down/Left/Right, Home, End, PageUp, PageDown' },
        modifiers: {
          type: 'object',
          description: 'Modifier keys',
          properties: {
            ctrl: { type: 'boolean' },
            alt: { type: 'boolean' },
            shift: { type: 'boolean' },
            meta: { type: 'boolean' },
          },
        },
      },
      required: ['key'],
    },
  },
];

const handlers: Record<string, (args: Record<string, unknown>) => Promise<any>> = {
  connect: connect.execute,
  list_targets: listTargets.execute,
  get_page_info: pageInfo.execute,
  evaluate_js: evaluateJs.execute,
  get_dom_element: dom.execute,
  take_screenshot: screenshot.execute,
  navigate: navigate.execute,
  click_element: click.execute,
  type_text: typeText.execute,
  press_key: pressKey.execute,
};

export async function handleToolCall(name: string, args: Record<string, unknown>) {
  const handler = handlers[name];
  if (!handler) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: `Unknown tool: ${name}` }) }],
      isError: true,
    };
  }
  try {
    return await handler(args);
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
