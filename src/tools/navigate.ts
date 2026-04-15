import { CdpClient } from '../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<{ content: Array<{ type: string; text: string }> }> {
  const cdp = CdpClient.getInstance();
  const url = args.url as string;
  if (!url) throw new Error('url is required');
  const timeout = (args.timeout as number) ?? 30000;

  await cdp.Page.enable();

  const navResult = await cdp.Page.navigate({ url });

  // Wait for load event with timeout
  await Promise.race([
    new Promise<void>(resolve => {
      cdp.Page.loadEventFired(() => resolve());
    }),
    new Promise<void>((_, reject) =>
      setTimeout(() => reject(new Error(`Navigation timeout after ${timeout}ms`)), timeout)
    ),
  ]);

  return {
    content: [{
      type: 'text',
      text: JSON.stringify({
        success: true,
        url,
        frameId: navResult.frameId,
        message: `Navigated to ${url}`,
      }, null, 2)
    }]
  };
}
