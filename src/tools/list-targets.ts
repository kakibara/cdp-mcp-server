import { CdpClient } from '../cdp-client.js';

export async function execute(args: Record<string, unknown>) {
  const targets = await CdpClient.listTargets({
    host: (args.host as string) ?? undefined,
    port: (args.port as number) ?? undefined,
    type: (args.type as string) ?? undefined,
  });
  return {
    content: [{
      type: 'text',
      text: JSON.stringify({ success: true, targets }, null, 2)
    }]
  };
}
