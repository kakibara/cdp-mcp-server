import { CdpClient } from '../cdp-client.js';

export async function execute(args: Record<string, unknown>): Promise<{ content: Array<{ type: string; text?: string; data?: string; mimeType?: string }> }> {
  const cdp = CdpClient.getInstance();
  const expression = args.expression as string;
  if (!expression) throw new Error('expression is required');

  const { result, exceptionDetails } = await cdp.Runtime.evaluate({
    expression,
    awaitPromise: (args.awaitPromise as boolean) ?? true,
    returnByValue: (args.returnByValue as boolean) ?? true,
  });

  if (exceptionDetails) {
    return {
      content: [{
        type: 'text',
        text: JSON.stringify({
          success: false,
          error: exceptionDetails.text ?? exceptionDetails.exception?.description ?? 'Unknown error',
        }, null, 2)
      }]
    };
  }

  return {
    content: [{
      type: 'text',
      text: JSON.stringify({
        success: true,
        result: result.value,
        type: result.type,
      }, null, 2)
    }]
  };
}
