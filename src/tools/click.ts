import { CdpClient } from '../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<{ content: Array<{ type: string; text: string }> }> {
  const cdp = CdpClient.getInstance();
  const selector = args.selector as string;
  if (!selector) throw new Error('selector is required');

  const button = (args.button as string) ?? 'left';
  const clickCount = (args.clickCount as number) ?? 1;

  // Get element bounding box
  const { result } = await cdp.Runtime.evaluate({
    expression: `JSON.stringify(document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect())`,
    returnByValue: true,
  });

  if (!result.value || result.value === 'undefined') {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: `Element not found: ${selector}` }, null, 2) }]
    };
  }

  const rect = JSON.parse(result.value as string);
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;

  const buttonMap: Record<string, string> = { left: 'left', right: 'right', middle: 'middle' };

  await cdp.Input.dispatchMouseEvent({
    type: 'mousePressed',
    x, y,
    button: buttonMap[button] ?? 'left',
    clickCount,
  });

  await cdp.Input.dispatchMouseEvent({
    type: 'mouseReleased',
    x, y,
    button: buttonMap[button] ?? 'left',
    clickCount,
  });

  return {
    content: [{
      type: 'text',
      text: JSON.stringify({
        success: true,
        clickedAt: { x: Math.round(x), y: Math.round(y) },
        message: `Clicked ${selector} at (${Math.round(x)}, ${Math.round(y)})`,
      }, null, 2)
    }]
  };
}
