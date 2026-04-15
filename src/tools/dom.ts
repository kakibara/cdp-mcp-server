import { CdpClient } from '../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<{ content: Array<{ type: string; text?: string; data?: string; mimeType?: string }> }> {
  const cdp = CdpClient.getInstance();
  const selector = args.selector as string;
  if (!selector) throw new Error('selector is required');

  const includeChildren = (args.includeChildren as boolean) ?? false;
  const depth = (args.depth as number) ?? 1;

  const expression = `
    (function() {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      
      function getInfo(element, currentDepth, maxDepth) {
        const rect = element.getBoundingClientRect();
        const attrs = {};
        for (const attr of element.attributes || []) {
          attrs[attr.name] = attr.value;
        }
        const info = {
          tagName: element.tagName.toLowerCase(),
          attributes: attrs,
          textContent: element.textContent?.substring(0, 500) ?? '',
          boundingBox: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        };
        if (currentDepth < maxDepth && element.children.length > 0) {
          info.children = Array.from(element.children).map(c => getInfo(c, currentDepth + 1, maxDepth));
        }
        return info;
      }
      
      return JSON.stringify(getInfo(el, 0, ${includeChildren ? depth : 0}));
    })()
  `;

  const { result, exceptionDetails } = await cdp.Runtime.evaluate({
    expression,
    returnByValue: true,
  });

  if (exceptionDetails) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: exceptionDetails.text }, null, 2) }]
    };
  }

  if (!result.value) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ success: false, error: `No element found for selector: ${selector}` }, null, 2) }]
    };
  }

  const elementInfo = JSON.parse(result.value as string);
  return {
    content: [{ type: 'text', text: JSON.stringify({ success: true, ...elementInfo }, null, 2) }]
  };
}
