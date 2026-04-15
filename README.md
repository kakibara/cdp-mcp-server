# cdp-mcp-server

Chrome DevTools Protocol（CDP）を介して Electron / Chromium アプリケーションを AI エージェントから操作するための汎用 MCP サーバー。

TradingView Desktop、Slack Desktop など、`--remote-debugging-port` をサポートするあらゆるアプリケーションに対応します。

## セットアップ

```bash
cd cdp-mcp-server
npm install
npm run build
```

## MCP クライアント設定

### Kiro（`.kiro/settings/mcp.json`）

```json
{
  "mcpServers": {
    "cdp-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/cdp-mcp-server/dist/index.js"]
    }
  }
}
```

### Claude Desktop（`claude_desktop_config.json`）

```json
{
  "mcpServers": {
    "cdp-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/cdp-mcp-server/dist/index.js"]
    }
  }
}
```

## 対象アプリの起動

MCP サーバーが接続するには、対象アプリを CDP デバッグポート付きで起動する必要があります。

### TradingView Desktop

```bash
/Applications/TradingView.app/Contents/MacOS/TradingView --remote-debugging-port=9222
```

### Slack Desktop

```bash
SLACK_DEVELOPER_MENU=true /Applications/Slack.app/Contents/MacOS/Slack --remote-debugging-port=9222
```

### Google Chrome

```bash
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222
```

### Windows の場合

```powershell
# Slack
$env:SLACK_DEVELOPER_MENU="true"
& "C:\Users\<user>\AppData\Local\slack\slack.exe" --remote-debugging-port=9222

# Chrome
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222
```

## ツール一覧

| ツール | 説明 |
|--------|------|
| `connect` | CDP デバッグポートへ接続（デフォルト: localhost:9222） |
| `list_targets` | 接続可能なターゲット（タブ/ウィンドウ）の一覧取得 |
| `get_page_info` | 現在のページ情報（URL、タイトル、ビューポート、UA）を取得 |
| `evaluate_js` | ページコンテキストで JavaScript を実行 |
| `get_dom_element` | CSS セレクタで DOM 要素を検査（属性、テキスト、座標） |
| `take_screenshot` | ページ全体または特定要素のスクリーンショットを取得 |
| `navigate` | 指定 URL へページ遷移 |
| `click_element` | CSS セレクタで指定した要素をクリック |
| `type_text` | テキストを入力（要素指定可） |
| `press_key` | 特殊キーの押下（Enter, Tab, Escape, 矢印キー等） |

## 使用例

### 基本的な接続フロー

```
1. list_targets → 利用可能なターゲットを確認
2. connect     → ターゲットに接続
3. get_page_info / evaluate_js / take_screenshot → 情報取得
4. click_element / type_text / press_key → 操作実行
```

### TradingView のチャートデータ取得

```
connect → evaluate_js で内部バッファにアクセス:

expression: `
  (function() {
    const chart = document.querySelector('.chart-container');
    // TradingView 内部の Study データを取得
    return JSON.stringify(window.TradingView?.activeChart?.getAllStudies());
  })()
`
```

### Slack のチャンネル情報取得

```
connect → evaluate_js で Redux ストアにアクセス:

expression: `
  (function() {
    const teamId = slackDebug.activeTeamId;
    const state = slackDebug.storeInstance.getStateByTeamId(teamId);
    return JSON.stringify(Object.values(state.channels).map(c => ({
      id: c.id, name: c.name, unread_count: c.unread_count_display
    })));
  })()
`
```

### Slack でメッセージ送信

```
1. click_element  → selector: '[data-qa="message_input"]'
2. type_text      → text: 'Hello from AI agent'
3. press_key      → key: 'Enter'
```

## セキュリティ

- 接続先は `localhost` / `127.0.0.1` / `::1` のみ許可（リモート接続不可）
- ポート範囲は 1024〜65535 に制限
- デバッグポート（9222）を外部ネットワークに公開しないでください
- 破壊的操作の実行前には MCP クライアント側で承認フローを設けることを推奨します

## アーキテクチャ

```
MCP Client (Kiro / Claude Desktop)
    │
    │ stdio (JSON-RPC 2.0)
    ▼
┌─────────────────────────┐
│  cdp-mcp-server         │
│  ├── index.ts           │  MCP プロトコル処理
│  ├── cdp-client.ts      │  CDP 接続管理（シングルトン・Keep-alive）
│  └── tools/*.ts         │  各ツールの実装
└─────────┬───────────────┘
          │ WebSocket (CDP)
          ▼
    localhost:9222
          │
┌─────────▼───────────────┐
│  Electron / Chromium    │
│  (TradingView, Slack…)  │
└─────────────────────────┘
```

## ライセンス

MIT
