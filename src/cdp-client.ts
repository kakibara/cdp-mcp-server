import CDP from 'chrome-remote-interface';

const ALLOWED_HOSTS = ['localhost', '127.0.0.1', '::1'];
const MIN_PORT = 1024;
const MAX_PORT = 65535;

export class CdpClient {
  private client: CDP.Client | null = null;
  private config: { host: string; port: number } = { host: 'localhost', port: 9022 };
  private reconnectAttempts = 0;
  private static readonly MAX_RECONNECT_ATTEMPTS = 3;
  private isManualDisconnect = false;
  private state: 'disconnected' | 'connecting' | 'connected' | 'reconnecting' = 'disconnected';
  private static instance: CdpClient | null = null;

  private constructor() {}

  static getInstance(): CdpClient {
    if (!CdpClient.instance) {
      CdpClient.instance = new CdpClient();
    }
    return CdpClient.instance;
  }

  async connect(options?: { port?: number; host?: string; targetId?: string }): Promise<{
    targetId: string;
    targetTitle: string;
    targetUrl: string;
  }> {
    const host = options?.host ?? this.config.host;
    const port = options?.port ?? this.config.port;

    this.validateHost(host);

    if (port < MIN_PORT || port > MAX_PORT || !Number.isInteger(port)) {
      throw new Error(`Invalid port: ${port}. Must be an integer between ${MIN_PORT} and ${MAX_PORT}.`);
    }

    this.config = { host, port };
    this.state = 'connecting';

    try {
      // Fetch available targets
      const targets: any[] = await CDP.List({ host, port });

      let targetId = options?.targetId;
      if (!targetId) {
        const pageTarget = targets.find((t: any) => t.type === 'page');
        if (!pageTarget) {
          throw new Error('No page target found. Ensure the application has at least one open page.');
        }
        targetId = pageTarget.id;
      } else {
        const found = targets.find((t: any) => t.id === targetId);
        if (!found) {
          throw new Error(`Target with id "${targetId}" not found. Available targets: ${targets.map((t: any) => t.id).join(', ')}`);
        }
      }

      // Connect to the target
      this.client = await CDP({ host, port, target: targetId }) as any;

      this.client!.on('disconnect', () => {
        this.client = null;
        if (!this.isManualDisconnect) {
          this.handleDisconnect();
        } else {
          this.state = 'disconnected';
        }
      });

      this.state = 'connected';
      this.reconnectAttempts = 0;

      const target = targets.find((t: any) => t.id === targetId)!;
      return {
        targetId: target.id,
        targetTitle: target.title ?? '',
        targetUrl: target.url ?? '',
      };
    } catch (err: any) {
      this.state = 'disconnected';
      this.client = null;

      if (err.code === 'ECONNREFUSED') {
        throw new Error(`Slack Desktopが\`--remote-debugging-port=9022\`で起動されていることを確認してください`);
      }
      throw err;
    }
  }

  async disconnect(): Promise<void> {
    this.isManualDisconnect = true;
    if (this.client) {
      try {
        await this.client.close();
      } catch {
        // Ignore close errors
      }
      this.client = null;
    }
    this.state = 'disconnected';
    this.isManualDisconnect = false;
  }

  private async handleDisconnect(): Promise<void> {
    if (this.reconnectAttempts >= CdpClient.MAX_RECONNECT_ATTEMPTS) {
      this.state = 'disconnected';
      this.reconnectAttempts = 0;
      return;
    }

    this.state = 'reconnecting';
    const delay = Math.pow(2, this.reconnectAttempts) * 1000; // 1s, 2s, 4s
    this.reconnectAttempts++;

    await new Promise(resolve => setTimeout(resolve, delay));

    try {
      await this.connect({ host: this.config.host, port: this.config.port });
    } catch {
      // connect failed, the disconnect handler will fire again if needed,
      // or we've already incremented attempts. If still under max, retry via recursion.
      if (this.reconnectAttempts < CdpClient.MAX_RECONNECT_ATTEMPTS) {
        await this.handleDisconnect();
      } else {
        this.state = 'disconnected';
        this.reconnectAttempts = 0;
      }
    }
  }

  async evaluateWithTimeout(expression: string, timeout: number = 5000): Promise<any> {
    const client = this.getClient();
    const result = await Promise.race([
      client.Runtime.evaluate({ expression, returnByValue: true }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error(`操作がタイムアウトしました（${timeout / 1000}秒）`)), timeout)
      ),
    ]);
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.text ?? 'Expression evaluation failed');
    }
    return result.result?.value;
  }

  getClient(): CDP.Client {
    if (!this.client || this.state !== 'connected') {
      throw new Error("Not connected. Use 'connect' tool first.");
    }
    return this.client;
  }

  isConnected(): boolean {
    return this.state === 'connected' && this.client !== null;
  }

  get Runtime() { return this.getClient().Runtime; }
  get DOM() { return this.getClient().DOM; }
  get Input() { return this.getClient().Input; }
  get Page() { return this.getClient().Page; }
  get Network() { return this.getClient().Network; }

  private validateHost(host: string): void {
    if (!ALLOWED_HOSTS.includes(host)) {
      throw new Error(`Host "${host}" is not allowed. Only localhost connections are permitted (${ALLOWED_HOSTS.join(', ')}).`);
    }
  }

  static async listTargets(options?: {
    host?: string;
    port?: number;
    type?: string;
  }): Promise<Array<{ id: string; type: string; title: string; url: string }>> {
    const host = options?.host ?? 'localhost';
    const port = options?.port ?? 9022;

    // Validate host even for static method
    if (!ALLOWED_HOSTS.includes(host)) {
      throw new Error(`Host "${host}" is not allowed. Only localhost connections are permitted (${ALLOWED_HOSTS.join(', ')}).`);
    }

    if (port < MIN_PORT || port > MAX_PORT || !Number.isInteger(port)) {
      throw new Error(`Invalid port: ${port}. Must be an integer between ${MIN_PORT} and ${MAX_PORT}.`);
    }

    try {
      const targets: any[] = await CDP.List({ host, port });
      const filtered = options?.type
        ? targets.filter((t: any) => t.type === options.type)
        : targets;

      return filtered.map((t: any) => ({
        id: t.id,
        type: t.type,
        title: t.title ?? '',
        url: t.url ?? '',
      }));
    } catch (err: any) {
      if (err.code === 'ECONNREFUSED') {
        throw new Error(`Connection refused on ${host}:${port}. Ensure the application is running with remote debugging enabled.`);
      }
      throw err;
    }
  }
}
