import { CdpClient } from '../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<{ content: Array<{ type: string; text: string }> }> {
  const cdp = CdpClient.getInstance();
  const text = args.text as string;
  if (!text) throw new Error('text is required');

  const selector = args.selector as string | undefined;
  const delay = (args.delay as number) ?? 0;

  // Focus element if selector provided
  if (selector) {
    const { result } = await cdp.Runtime.evaluate({
      expression: `(() => {
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return false;
        el.focus();
        return true;
      })()`,
      returnByValue: true,
    });
    if (!result.value) {
      return {
        content: [{ type: 'text', text: JSON.stringify({ success: false, error: `Element not found: ${selector}` }, null, 2) }]
      };
    }
  }

  // Type each character
  for (const char of text) {
    await cdp.Input.dispatchKeyEvent({ type: 'char', text: char });
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  return {
    content: [{
      type: 'text',
      text: JSON.stringify({
        success: true,
        typedLength: text.length,
        message: `Typed ${text.length} characters`,
      }, null, 2)
    }]
  };
}
