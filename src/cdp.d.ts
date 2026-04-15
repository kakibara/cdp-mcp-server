declare module 'chrome-remote-interface' {
  interface CDPOptions {
    host?: string;
    port?: number;
    target?: string;
  }

  interface CDPListOptions {
    host?: string;
    port?: number;
  }

  interface CDPTarget {
    id: string;
    type: string;
    title: string;
    url: string;
    webSocketDebuggerUrl?: string;
  }

  interface CDPClient {
    Runtime: any;
    DOM: any;
    Input: any;
    Page: any;
    Network: any;
    on(event: string, callback: (...args: any[]) => void): void;
    close(): Promise<void>;
  }

  function CDP(options?: CDPOptions): Promise<CDPClient>;

  namespace CDP {
    function List(options?: CDPListOptions): Promise<CDPTarget[]>;
    type Client = CDPClient;
  }

  export = CDP;
}
