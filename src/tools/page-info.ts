import { CdpClient } from '../cdp-client.js';

export async function execute(_args: Record<string, unknown>) {
  const cdp = CdpClient.getInstance();
  const { result } = await cdp.Runtime.evaluate({
    expression: `JSON.stringify({
      url: window.location.href,
      title: document.title,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      userAgent: navigator.userAgent
    })`,
    returnByValue: true,
  });
  const info = JSON.parse(result.value as string);
  return {
    content: [{
      type: 'text',
      text: JSON.stringify({ success: true, ...info }, null, 2)
    }]
  };
}
