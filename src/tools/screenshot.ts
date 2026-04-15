import { CdpClient } from '../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<{ content: Array<{ type: string; text?: string; data?: string; mimeType?: string }> }> {
  const cdp = CdpClient.getInstance();
  const selector = args.selector as string | undefined;
  const format = (args.format as string) ?? 'png';
  const quality = (args.quality as number) ?? 80;

  let clip: { x: number; y: number; width: number; height: number; scale: number } | undefined;

  if (selector) {
    const { result } = await cdp.Runtime.evaluate({
      expression: `JSON.stringify(document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect())`,
      returnByValue: true,
    });
    if (result.value && result.value !== 'undefined') {
      const rect = JSON.parse(result.value as string);
      clip = { x: rect.x, y: rect.y, width: rect.width, height: rect.height, scale: 1 };
    }
  }

  const screenshotParams: any = { format };
  if (format !== 'png') screenshotParams.quality = quality;
  if (clip) screenshotParams.clip = clip;

  const { data } = await cdp.Page.captureScreenshot(screenshotParams);

  const mimeType = `image/${format === 'jpeg' ? 'jpeg' : format}`;

  return {
    content: [{
      type: 'image',
      data,
      mimeType,
    }]
  };
}
