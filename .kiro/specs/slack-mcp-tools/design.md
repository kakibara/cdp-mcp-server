# 設計書: Slack MCP Tools

## 概要

既存の汎用CDP MCPサーバーを、Slack Desktop専用のMCPサーバーへ変換する設計である。既存の`CdpClient`シングルトン、ツール登録パターン（`src/tools/index.ts`）、`execute`関数パターンをそのまま活用しつつ、以下の変更を加える。

1. **接続のSlack特化**: デフォルトポートを9222→9022に変更し、サーバー名を`slack-mcp-server`に変更。全ツール名に`slack_`プレフィックスを付与
2. **共通ヘルパー層の追加**: Reduxストアアクセス、検索クエリ構築、DOM操作のための共通ユーティリティを`src/helpers/`に配置
3. **ツールのカテゴリ別整理**: 80以上のSlack専用ツールを機能カテゴリ別にサブディレクトリで管理
4. **既存汎用ツールの削除**: `navigate`、`evaluate_js`等の汎用ツールを削除し、Slack専用ツールに置き換え

### 設計方針

- **Reduxストア優先**: 可能な限り`slackDebug.storeInstance.getState()`からデータを取得し、DOM操作は最小限にする
- **検索はSlack UIシミュレーション**: Slackの検索機能はCDP Inputドメインを使い、検索バーにクエリを入力→結果をDOMから取得する
- **投稿アクションもUIシミュレーション**: メッセージ投稿はメッセージ入力欄へのテキスト入力＋Enter送信で実現する
- **エラーは構造化レスポンス**: 全ツールが`{isError: true, content: [{type: 'text', text: ...}]}`形式でエラーを返す

## アーキテクチャ

### 全体構成

```mermaid
graph TB
    subgraph MCPクライアント
        LLM[LLM / AIエージェント]
    end

    subgraph MCPサーバー["slack-mcp-server (stdio)"]
        Server[Server<br/>@modelcontextprotocol/sdk]
        Registry[Tool Registry<br/>src/tools/index.ts]
        
        subgraph ツール層["src/tools/"]
            Search[search/<br/>メッセージ検索]
            Channel[channel/<br/>チャンネル情報]
            Thread[thread/<br/>スレッド]
            DM[dm/<br/>DM]
            User[user/<br/>ユーザー情報]
            File[file/<br/>ファイル]
            Reaction[reaction/<br/>リアクション]
            Unread[unread/<br/>未読・通知]
            Saved[saved/<br/>保存アイテム]
            Digest[digest/<br/>横断情報]
            Action[action/<br/>投稿・操作]
        end

        subgraph ヘルパー層["src/helpers/"]
            SlackStore[slack-store.ts<br/>Reduxアクセス]
            QueryBuilder[search-query.ts<br/>検索クエリ構築]
            SlackNav[slack-nav.ts<br/>チャンネル遷移・UI操作]
            DomHelper[slack-dom.ts<br/>DOM取得ヘルパー]
            Pagination[pagination.ts<br/>ページネーション]
        end
    end

    subgraph SlackDesktop["Slack Desktop (Electron)"]
        CDP_EP[CDP Endpoint<br/>localhost:9022]
        Redux[Redux Store]
        DOM[DOM]
        Input[Input Events]
    end

    LLM <-->|stdio| Server
    Server --> Registry
    Registry --> Search & Channel & Thread & DM & User & File & Reaction & Unread & Saved & Digest & Action
    Search & Channel & Thread & DM & User & File & Reaction & Unread & Saved & Digest & Action --> SlackStore & QueryBuilder & SlackNav & DomHelper & Pagination
    SlackStore -->|Runtime.evaluate| CDP_EP
    DomHelper -->|Runtime.evaluate| CDP_EP
    SlackNav -->|Input domain| CDP_EP
    CDP_EP --> Redux & DOM & Input
```

### データアクセスパターン

ツールが使用するデータアクセス方法は3種類に分類される。

| パターン | 用途 | CDPドメイン | 例 |
|---------|------|-----------|-----|
| **Reduxストア読み取り** | チャンネル一覧、ユーザー情報、未読状態、メタデータ | `Runtime.evaluate` | `slackDebug.storeInstance.getState().channels` |
| **DOM読み取り** | 検索結果、メッセージ本文、UI状態 | `Runtime.evaluate` | `document.querySelectorAll('.c-search_message__content')` |
| **UIシミュレーション** | 検索実行、メッセージ投稿、チャンネル遷移 | `Input.dispatchKeyEvent` / `Input.dispatchMouseEvent` | 検索バーにクエリ入力→Enter |


## コンポーネントとインターフェース

### 1. CdpClient の変更（`src/cdp-client.ts`）

既存の`CdpClient`シングルトンに以下の変更を加える。

- デフォルトポートを`9222`→`9022`に変更
- 接続エラーメッセージをSlack固有のものに変更（「Slack Desktopが`--remote-debugging-port=9022`で起動されていることを確認してください」）
- 自動再接続ロジックの追加（`disconnect`イベント時に再接続を試行）
- CDP式実行のタイムアウト（5秒）をラップするユーティリティメソッド`evaluateWithTimeout`の追加

```typescript
// CdpClient への追加メソッド
async evaluateWithTimeout(expression: string, timeout?: number): Promise<any> {
  // Runtime.evaluate を5秒タイムアウト付きで実行
}
```

### 2. ヘルパー層（`src/helpers/`）

#### 2.1 `slack-store.ts` — Reduxストアアクセス

Slack DesktopのReduxストアから各種データを取得する共通関数群。

```typescript
// 主要エクスポート関数
export async function getChannels(): Promise<SlackChannel[]>;
export async function getChannel(nameOrId: string): Promise<SlackChannel | null>;
export async function getUsers(): Promise<SlackUser[]>;
export async function getUser(nameOrId: string): Promise<SlackUser | null>;
export async function getCurrentUser(): Promise<SlackUser>;
export async function getUnreadCounts(): Promise<UnreadInfo[]>;
export async function getTeamId(): Promise<string>;
export async function getReduxState(path?: string): Promise<any>;
```

内部では`CdpClient.getInstance().Runtime.evaluate`を使い、以下のパターンでデータを取得する。

```javascript
(function() {
  const teamId = slackDebug.activeTeamId;
  const state = slackDebug.storeInstance.getStateByTeamId(teamId);
  return JSON.stringify(Object.values(state.channels));
})()
```

#### 2.2 `search-query.ts` — 検索クエリビルダー

Slackの検索クエリ構文を組み立てるユーティリティ。

```typescript
export interface SearchQueryOptions {
  keyword?: string;
  channel?: string;       // → "in:channel"
  from?: string;          // → "from:user"
  before?: string;        // → "before:YYYY-MM-DD"
  after?: string;         // → "after:YYYY-MM-DD"
  during?: string;        // → "during:month/year"
  hasReaction?: string;   // → "has::emoji:"
  hasLink?: boolean;      // → "has:link"
  hasFile?: boolean;      // → "has:file"
  isPinned?: boolean;     // → "is:pinned"
  isThread?: boolean;     // → "is:thread"
}

export function buildSearchQuery(options: SearchQueryOptions): string;
```

`buildSearchQuery`は各フィールドを対応するSlack検索修飾子に変換し、スペース区切りで結合する純粋関数。

#### 2.3 `slack-nav.ts` — UI操作ヘルパー

検索実行やチャンネル遷移など、UIシミュレーションが必要な操作の共通関数。

```typescript
export async function executeSearch(query: string): Promise<void>;
export async function navigateToChannel(channelName: string): Promise<void>;
export async function focusMessageInput(): Promise<void>;
export async function typeAndSend(text: string): Promise<void>;
export async function waitForElement(selector: string, timeout?: number): Promise<boolean>;
```

- `executeSearch`: Cmd/Ctrl+K → 検索バーにクエリ入力 → Enter → 結果表示待ち
- `navigateToChannel`: サイドバーのチャンネルをクリック、またはCmd+K→チャンネル名入力→Enter
- `waitForElement`: 指定セレクタの要素が出現するまでポーリング（デフォルト5秒タイムアウト）

#### 2.4 `slack-dom.ts` — DOM取得ヘルパー

Slack UIからデータを抽出するDOM操作関数群。

```typescript
export async function getSearchResults(limit?: number): Promise<SearchResult[]>;
export async function getVisibleMessages(limit?: number): Promise<MessageInfo[]>;
export async function getThreadReplies(): Promise<MessageInfo[]>;
export async function getPinnedItems(): Promise<PinnedItem[]>;
export async function getChannelMembers(): Promise<MemberInfo[]>;
```

#### 2.5 `pagination.ts` — ページネーション

大量データ取得時の件数制限とオフセット処理。

```typescript
export interface PaginationOptions {
  limit?: number;   // デフォルト: 20, 最大: 100
  offset?: number;  // デフォルト: 0
}

export function applyPagination<T>(items: T[], options: PaginationOptions): {
  items: T[];
  total: number;
  hasMore: boolean;
};
```

### 3. ツール登録パターン（`src/tools/index.ts`）

既存パターンを拡張し、カテゴリ別のツールファイルを動的にインポートする。全ツール名に`slack_`プレフィックスを付与する。

```typescript
// ツール定義の構造（各カテゴリファイルからエクスポート）
export interface SlackToolDefinition {
  name: string;           // "slack_search_messages" 等
  description: string;
  inputSchema: object;
}

// 各カテゴリファイルは definitions と handlers をエクスポート
// src/tools/search/index.ts
export const definitions: SlackToolDefinition[];
export const handlers: Record<string, (args: Record<string, unknown>) => Promise<ToolResponse>>;
```

### 4. ツールカテゴリ構成

```
src/tools/
├── index.ts                    # 全カテゴリの統合登録
├── search/                     # 要件2: メッセージ検索
│   ├── index.ts
│   ├── search-messages.ts
│   ├── search-in-channel.ts
│   ├── search-by-user.ts
│   ├── search-mentions.ts
│   ├── search-my-reactions.ts
│   ├── search-unanswered-mentions.ts
│   └── search-with-filters.ts
├── channel/                    # 要件3: チャンネル情報
│   ├── index.ts
│   ├── get-messages.ts
│   ├── get-info.ts
│   ├── get-pins.ts
│   ├── get-bookmarks.ts
│   ├── get-members.ts
│   ├── list-joined.ts
│   ├── list-public.ts
│   └── search-channels.ts
├── thread/                     # 要件4: スレッド
│   ├── index.ts
│   ├── get-replies.ts
│   ├── list-following.ts
│   ├── list-participated.ts
│   ├── list-unread.ts
│   └── get-participants.ts
├── dm/                         # 要件5: DM
│   ├── index.ts
│   ├── list-conversations.ts
│   ├── get-history.ts
│   ├── list-group-dms.ts
│   ├── search-dms.ts
│   └── list-unread.ts
├── user/                       # 要件6: ユーザー情報
│   ├── index.ts
│   ├── get-profile.ts
│   ├── search-users.ts
│   ├── get-presence.ts
│   ├── get-status.ts
│   ├── get-timezone.ts
│   ├── list-usergroups.ts
│   └── get-usergroup-members.ts
├── file/                       # 要件7: ファイル
│   ├── index.ts
│   ├── list-in-channel.ts
│   ├── search-files.ts
│   ├── list-by-user.ts
│   ├── get-file-info.ts
│   ├── list-links.ts
│   └── list-canvas.ts
├── reaction/                   # 要件8: リアクション
│   ├── index.ts
│   ├── get-reactions.ts
│   ├── search-by-reaction.ts
│   ├── get-stats.ts
│   ├── get-user-stats.ts
│   └── find-unreacted.ts
├── unread/                     # 要件9: 未読・通知
│   ├── index.ts
│   ├── get-all-unread.ts
│   ├── get-unread-messages.ts
│   ├── get-unread-mentions.ts
│   ├── get-read-position.ts
│   └── get-dnd-schedule.ts
├── saved/                      # 要件10: 保存アイテム
│   ├── index.ts
│   ├── list-saved.ts
│   ├── search-saved.ts
│   └── list-by-channel.ts
├── digest/                     # 要件11: 横断情報
│   ├── index.ts
│   ├── morning-digest.ts
│   ├── project-summary.ts
│   ├── topic-search.ts
│   ├── user-activity.ts
│   ├── meeting-context.ts
│   ├── handover-info.ts
│   ├── decision-tracker.ts
│   ├── faq-finder.ts
│   └── similar-questions.ts
├── action/                     # 要件12: 投稿・アクション
│   ├── index.ts
│   ├── send-message.ts
│   ├── reply-thread.ts
│   ├── send-dm.ts
│   ├── schedule-message.ts
│   ├── edit-message.ts
│   ├── delete-message.ts
│   ├── add-reaction.ts
│   ├── remove-reaction.ts
│   ├── save-item.ts
│   ├── unsave-item.ts
│   ├── set-reminder.ts
│   ├── list-reminders.ts
│   ├── delete-reminder.ts
│   ├── join-channel.ts
│   ├── leave-channel.ts
│   ├── set-status.ts
│   ├── clear-status.ts
│   ├── set-presence.ts
│   ├── upload-file.ts
│   ├── mute-channel.ts
│   ├── unmute-channel.ts
│   ├── set-notification.ts
│   ├── pin-message.ts
│   └── unpin-message.ts
└── connect.ts                  # 要件1: 接続（既存を改修）
```

### 5. サーバーエントリポイント（`src/index.ts`）

```typescript
// 変更点
const server = new Server(
  { name: 'slack-mcp-server', version: '1.0.0' },  // 名前変更
  { capabilities: { tools: {} } }
);
```

起動時に自動的にポート9022へ接続を試行する。接続失敗時はツール呼び出し時にエラーを返す。


## データモデル

### 共通レスポンス型

```typescript
// 全ツールの戻り値型
interface ToolResponse {
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

// 成功レスポンスのJSON構造
interface SuccessResult<T> {
  success: true;
  data: T;
  pagination?: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

// エラーレスポンスのJSON構造
interface ErrorResult {
  success: false;
  error: string;
  code?: string;  // "NOT_CONNECTED" | "CHANNEL_NOT_FOUND" | "TIMEOUT" | "REDUX_ACCESS_FAILED"
}
```

### Slackドメインモデル

```typescript
interface SlackChannel {
  id: string;
  name: string;
  isPrivate: boolean;
  isArchived: boolean;
  isMember: boolean;
  topic: string;
  purpose: string;
  memberCount: number;
  unreadCount: number;
  unreadMentionCount: number;
  lastRead: string;        // タイムスタンプ
}

interface SlackUser {
  id: string;
  name: string;            // ユーザー名
  realName: string;        // 表示名
  email: string;
  title: string;           // 役職
  statusText: string;
  statusEmoji: string;
  timezone: string;
  timezoneOffset: number;
  isBot: boolean;
  presence: 'active' | 'away';
  avatarUrl: string;
}

interface SlackMessage {
  ts: string;              // タイムスタンプ（メッセージID）
  channelId: string;
  channelName: string;
  userId: string;
  userName: string;
  text: string;
  threadTs?: string;       // スレッド親のタイムスタンプ
  replyCount: number;
  reactions: SlackReaction[];
  files: SlackFileRef[];
  isPinned: boolean;
  permalink?: string;
}

interface SlackReaction {
  name: string;            // 絵文字名
  count: number;
  users: string[];         // ユーザーID配列
}

interface SlackFileRef {
  id: string;
  name: string;
  mimetype: string;
  size: number;
  url: string;
}

interface SlackThread {
  parentMessage: SlackMessage;
  replies: SlackMessage[];
  participantIds: string[];
  replyCount: number;
  lastReplyTs: string;
}

interface SearchResult {
  query: string;
  messages: SlackMessage[];
  total: number;
}

interface UnreadInfo {
  channelId: string;
  channelName: string;
  unreadCount: number;
  unreadMentionCount: number;
  lastRead: string;
}

interface SavedItem {
  type: 'message' | 'file';
  channelId: string;
  channelName: string;
  message?: SlackMessage;
  file?: SlackFileRef;
  savedAt: string;
}

interface SlackBookmark {
  id: string;
  title: string;
  url: string;
  channelId: string;
}

interface SlackCanvas {
  id: string;
  title: string;
  channelId?: string;
}

interface ReactionStats {
  channelName: string;
  period: { from: string; to: string };
  reactions: Array<{ name: string; count: number }>;
}

interface UserActivity {
  userId: string;
  userName: string;
  recentMessages: SlackMessage[];
  recentReactions: Array<{ message: SlackMessage; reaction: string }>;
}

interface SearchQueryOptions {
  keyword?: string;
  channel?: string;
  from?: string;
  before?: string;
  after?: string;
  hasReaction?: string;
  hasLink?: boolean;
  hasFile?: boolean;
  isPinned?: boolean;
  excludeBots?: boolean;
  regexPattern?: string;
  minReplies?: number;
}
```


## 正確性プロパティ

*プロパティとは、システムの全ての有効な実行において真であるべき特性や振る舞いのことである。プロパティは、人間が読める仕様と機械が検証可能な正確性保証の橋渡しとなる。*

### プロパティ反省（Property Reflection）

preworkで特定されたプロパティ候補を統合・整理する。

- 要件2.2〜2.9は全て`buildSearchQuery`関数の異なる入力に対するテスト → 1つの包括的プロパティに統合
- 要件2.5（複合条件のAND結合）は上記に包含される
- 要件13.4（レスポンス形式）と13.5（エラーレスポンス形式）は1つのレスポンス形式不変条件に統合
- 残りの1.2, 1.6, 2.14, 13.2, 14.6は個別プロパティとして維持

### Property 1: ホストバリデーション

*任意の*文字列に対して、`CdpClient`のホストバリデーションは`localhost`、`127.0.0.1`、`::1`のみを許可し、それ以外の全ての文字列を拒否する。

**Validates: Requirements 1.2**

### Property 2: ツール名プレフィックス不変条件

*任意の*ツール定義に対して、そのツール名は必ず`slack_`プレフィックスで始まる。

**Validates: Requirements 1.6**

### Property 3: 検索クエリビルダーの正確性

*任意の*有効な`SearchQueryOptions`に対して、`buildSearchQuery`が生成するクエリ文字列は以下を満たす：
- `channel`が指定されている場合、`in:{channel}`を含む
- `from`が指定されている場合、`from:{user}`を含む
- `before`が指定されている場合、`before:{date}`を含む
- `after`が指定されている場合、`after:{date}`を含む
- `hasReaction`が指定されている場合、`has::{emoji}:`を含む
- `hasLink`がtrueの場合、`has:link`を含む
- `hasFile`がtrueの場合、`has:file`を含む
- `isPinned`がtrueの場合、`is:pinned`を含む
- `keyword`が指定されている場合、そのキーワードを含む
- 複数条件が指定された場合、全修飾子がスペース区切りで結合される

**Validates: Requirements 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9**

### Property 4: Botフィルタリングの正確性

*任意の*メッセージリストに対して、Bot除外フィルタを適用した結果には`isBot`がtrueのメッセージが一つも含まれない。

**Validates: Requirements 2.14**

### Property 5: レスポンス形式の不変条件

*任意の*ツール実行結果に対して、レスポンスは`content`配列を持ち、各要素は`{type: 'text', text: string}`形式である。エラー発生時は追加で`isError: true`が設定される。

**Validates: Requirements 13.4, 13.5**

### Property 6: ページネーションの正確性

*任意の*配列と`limit`/`offset`パラメータに対して、`applyPagination`は以下を満たす：
- 返される要素数は`min(limit, 残り要素数)`と等しい
- 返される要素は元の配列の`offset`位置から始まる連続部分配列である
- `hasMore`は`offset + limit < total`の場合にのみtrueである
- `total`は元の配列の長さと等しい

**Validates: Requirements 14.6**


## エラーハンドリング

### エラー分類と対応

| エラーコード | 発生条件 | ユーザーへのメッセージ | 対応 |
|------------|---------|-------------------|------|
| `NOT_CONNECTED` | CDP接続が確立されていない | 「Slack Desktopが`--remote-debugging-port=9022`で起動されていることを確認してください」 | 自動再接続を試行後、失敗時にエラー返却 |
| `REDUX_ACCESS_FAILED` | `slackDebug`オブジェクトにアクセスできない | 「Slack Desktopの開発者モードが有効であることを確認してください（SLACK_DEVELOPER_MENU=true）」 | エラー返却 |
| `CHANNEL_NOT_FOUND` | 指定チャンネルが見つからない | 「チャンネル '{name}' が見つかりません」 | エラー返却 |
| `USER_NOT_FOUND` | 指定ユーザーが見つからない | 「ユーザー '{name}' が見つかりません」 | エラー返却 |
| `TIMEOUT` | CDP式の実行が5秒を超過 | 「操作がタイムアウトしました（5秒）」 | エラー返却 |
| `ELEMENT_NOT_FOUND` | DOM要素が見つからない | 「UI要素が見つかりません。Slackの画面が正しく表示されていることを確認してください」 | エラー返却 |
| `INVALID_ARGS` | ツール引数が不正 | 「引数 '{param}' は必須です」 | エラー返却 |

### エラーハンドリングの実装パターン

全ツールの`execute`関数は`src/tools/index.ts`の`handleToolCall`でラップされ、未捕捉例外は自動的に`{isError: true}`レスポンスに変換される。

```typescript
// src/tools/index.ts の handleToolCall（既存パターンを維持）
export async function handleToolCall(name: string, args: Record<string, unknown>) {
  const handler = handlers[name];
  if (!handler) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: `Unknown tool: ${name}` }) }],
      isError: true,
    };
  }
  try {
    return await handler(args);
  } catch (err: any) {
    return {
      content: [{ type: 'text', text: JSON.stringify({ error: err.message ?? String(err) }) }],
      isError: true,
    };
  }
}
```

### 自動再接続

`CdpClient`の`disconnect`イベントハンドラで、指数バックオフ（1秒、2秒、4秒、最大3回）で再接続を試行する。全試行失敗後は`NOT_CONNECTED`状態に遷移し、次のツール呼び出し時にエラーを返す。

## テスト戦略

### テストフレームワーク

- **ユニットテスト**: Vitest
- **プロパティベーステスト**: fast-check（Vitest統合）
- **モック**: Vitestのモック機能でCdpClientをモック

### テスト構成

```
tests/
├── unit/
│   ├── helpers/
│   │   ├── search-query.test.ts      # buildSearchQuery のユニットテスト
│   │   ├── pagination.test.ts         # applyPagination のユニットテスト
│   │   └── slack-store.test.ts        # Reduxアクセスヘルパーのユニットテスト（モック）
│   └── tools/
│       ├── connect.test.ts            # 接続ツールのユニットテスト
│       └── search-messages.test.ts    # 検索ツールのユニットテスト（モック）
├── property/
│   ├── host-validation.prop.test.ts   # Property 1: ホストバリデーション
│   ├── tool-naming.prop.test.ts       # Property 2: ツール名プレフィックス
│   ├── search-query.prop.test.ts      # Property 3: 検索クエリビルダー
│   ├── bot-filter.prop.test.ts        # Property 4: Botフィルタリング
│   ├── response-format.prop.test.ts   # Property 5: レスポンス形式
│   └── pagination.prop.test.ts        # Property 6: ページネーション
└── integration/
    └── cdp-mock.test.ts               # モックCDP環境での統合テスト
```

### プロパティベーステストの設定

- ライブラリ: `fast-check`
- 各プロパティテストは最低100回のイテレーションを実行
- 各テストにはコメントで設計書のプロパティ番号を参照
- タグ形式: `Feature: slack-mcp-tools, Property {number}: {property_text}`

```typescript
// 例: Property 3 のテスト
import fc from 'fast-check';
import { buildSearchQuery, SearchQueryOptions } from '../../src/helpers/search-query';

describe('Property 3: 検索クエリビルダーの正確性', () => {
  // Feature: slack-mcp-tools, Property 3: 検索クエリビルダーの正確性
  it('任意のSearchQueryOptionsに対して正しい修飾子を生成する', () => {
    fc.assert(
      fc.property(
        fc.record({
          keyword: fc.option(fc.string({ minLength: 1 })),
          channel: fc.option(fc.string({ minLength: 1 })),
          from: fc.option(fc.string({ minLength: 1 })),
          before: fc.option(fc.string({ minLength: 1 })),
          after: fc.option(fc.string({ minLength: 1 })),
          hasLink: fc.option(fc.boolean()),
          hasFile: fc.option(fc.boolean()),
          isPinned: fc.option(fc.boolean()),
        }),
        (options) => {
          const query = buildSearchQuery(options);
          if (options.channel) expect(query).toContain(`in:${options.channel}`);
          if (options.from) expect(query).toContain(`from:${options.from}`);
          if (options.before) expect(query).toContain(`before:${options.before}`);
          if (options.after) expect(query).toContain(`after:${options.after}`);
          if (options.hasLink) expect(query).toContain('has:link');
          if (options.hasFile) expect(query).toContain('has:file');
          if (options.isPinned) expect(query).toContain('is:pinned');
          if (options.keyword) expect(query).toContain(options.keyword);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### ユニットテスト方針

- ユニットテストは具体的な例とエッジケースに集中
- CDPとの通信はモックで代替
- 各ツールの引数バリデーション、エラーハンドリングをカバー
- プロパティテストでカバーされる範囲のユニットテストは最小限に抑える

### 統合テスト方針

- モックCDP環境を構築し、`Runtime.evaluate`の戻り値をシミュレート
- 各カテゴリから代表的なツール1-2個を選んで統合テスト
- 接続→ツール実行→レスポンス検証のフローを確認
