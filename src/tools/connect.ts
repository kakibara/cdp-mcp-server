import { CdpClient } from '../cdp-client.js';

export async function execute(args: Record<string, unknown>) {
  const cdp = CdpClient.getInstance();
  const result = await cdp.connect({
    port: (args.port as number) ?? undefined,
    host: (args.host as string) ?? undefined,
    targetId: (args.targetId as string) ?? undefined,
  });
  return {
    content: [{
      type: 'text',
      text: JSON.stringify({
        success: true,
        ...result,
        message: `Connected to "${result.targetTitle}" (${result.targetUrl})`
      }, null, 2)
    }]
  };
}
