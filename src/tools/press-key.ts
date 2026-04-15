import { CdpClient } from '../cdp-client.js';

const KEY_MAP: Record<string, { keyCode: number; code: string; key: string }> = {
  Enter:      { keyCode: 13, code: 'Enter', key: 'Enter' },
  Tab:        { keyCode: 9,  code: 'Tab', key: 'Tab' },
  Escape:     { keyCode: 27, code: 'Escape', key: 'Escape' },
  Backspace:  { keyCode: 8,  code: 'Backspace', key: 'Backspace' },
  Delete:     { keyCode: 46, code: 'Delete', key: 'Delete' },
  Space:      { keyCode: 32, code: 'Space', key: ' ' },
  ArrowUp:    { keyCode: 38, code: 'ArrowUp', key: 'ArrowUp' },
  ArrowDown:  { keyCode: 40, code: 'ArrowDown', key: 'ArrowDown' },
  ArrowLeft:  { keyCode: 37, code: 'ArrowLeft', key: 'ArrowLeft' },
  ArrowRight: { keyCode: 39, code: 'ArrowRight', key: 'ArrowRight' },
  Home:       { keyCode: 36, code: 'Home', key: 'Home' },
  End:        { keyCode: 35, code: 'End', key: 'End' },
  PageUp:     { keyCode: 33, code: 'PageUp', key: 'PageUp' },
  PageDown:   { keyCode: 34, code: 'PageDown', key: 'PageDown' },
};

export async function execute(args: Record<string, unknown>): Promise<{ content: Array<{ type: string; text: string }> }> {
  const cdp = CdpClient.getInstance();
  const key = args.key as string;
  if (!key) throw new Error('key is required');

  const keyInfo = KEY_MAP[key];
  if (!keyInfo) {
    return {
      content: [{ type: 'text', text: JSON.stringify({
        success: false,
        error: `Unknown key: ${key}. Supported keys: ${Object.keys(KEY_MAP).join(', ')}`,
      }, null, 2) }]
    };
  }

  const mods = (args.modifiers as Record<string, boolean>) ?? {};
  let modifiers = 0;
  if (mods.alt) modifiers |= 1;
  if (mods.ctrl) modifiers |= 2;
  if (mods.meta) modifiers |= 4;
  if (mods.shift) modifiers |= 8;

  await cdp.Input.dispatchKeyEvent({
    type: 'rawKeyDown',
    windowsVirtualKeyCode: keyInfo.keyCode,
    code: keyInfo.code,
    key: keyInfo.key,
    modifiers,
  });

  await cdp.Input.dispatchKeyEvent({
    type: 'keyUp',
    windowsVirtualKeyCode: keyInfo.keyCode,
    code: keyInfo.code,
    key: keyInfo.key,
    modifiers,
  });

  return {
    content: [{
      type: 'text',
      text: JSON.stringify({
        success: true,
        key,
        message: `Pressed ${key}${modifiers ? ' with modifiers' : ''}`,
      }, null, 2)
    }]
  };
}
