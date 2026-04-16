# 実装計画: Slack MCP Tools

## 概要

既存の汎用CDP MCPサーバーをSlack Desktop専用MCPサーバーへ変換する。基盤層（CdpClient変更、パッケージ設定）→ヘルパー層→ツールカテゴリ（11カテゴリ）→ツール登録統合→テストの順で段階的に実装する。

## タスク

- [x] 1. プロジェクト基盤の変更
  - [x] 1.1 package.jsonの更新
    - パッケージ名を`cdp-mcp-server`から`slack-mcp-server`に変更
    - `bin`フィールドのキーも`slack-mcp-server`に変更
    - devDependenciesに`vitest`と`fast-check`を追加
    - scriptsに`"test": "vitest --run"`を追加
    - _要件: 1.6_

  - [x] 1.2 CdpClientの改修（`src/cdp-client.ts`）
    - デフォルトポートを`9222`→`9022`に変更
    - 接続エラーメッセージをSlack固有のものに変更（「Slack Desktopが`--remote-debugging-port=9022`で起動されていることを確認してください」）
    - `disconnect`イベントで指数バックオフ自動再接続（1秒、2秒、4秒、最大3回）を追加
    - `evaluateWithTimeout(expression: string, timeout?: number): Promise<any>`メソッドを追加（デフォルト5秒タイムアウト）
    - _要件: 1.1, 1.2, 1.3, 1.4, 1.5, 14.1, 14.5_

  - [x] 1.3 サーバーエントリポイントの改修（`src/index.ts`）
    - サーバー名を`cdp-mcp-server`から`slack-mcp-server`に変更
    - 起動時にポート9022への自動接続を試行するロジックを追加
    - _要件: 1.6_

  - [x] 1.4 旧汎用ツールファイルの削除
    - 以下のファイルを削除: `src/tools/navigate.ts`, `src/tools/screenshot.ts`, `src/tools/click.ts`, `src/tools/dom.ts`, `src/tools/evaluate-js.ts`, `src/tools/list-targets.ts`, `src/tools/page-info.ts`, `src/tools/press-key.ts`, `src/tools/type-text.ts`
    - _要件: 13.1_

- [x] 2. 共通データモデルとヘルパー層
  - [x] 2.1 共通型定義の作成（`src/types.ts`）
    - `ToolResponse`, `SuccessResult<T>`, `ErrorResult`型を定義
    - `SlackChannel`, `SlackUser`, `SlackMessage`, `SlackReaction`, `SlackFileRef`, `SlackThread`型を定義
    - `SearchResult`, `UnreadInfo`, `SavedItem`, `SlackBookmark`, `SlackCanvas`, `ReactionStats`, `UserActivity`型を定義
    - `SearchQueryOptions`, `PaginationOptions`型を定義
    - _要件: 13.4, 13.5, 14.6_

  - [x] 2.2 Reduxストアアクセスヘルパー（`src/helpers/slack-store.ts`）
    - `getChannels()`, `getChannel(nameOrId)`, `getUsers()`, `getUser(nameOrId)`, `getCurrentUser()`, `getUnreadCounts()`, `getTeamId()`, `getReduxState(path?)`を実装
    - `CdpClient.getInstance().evaluateWithTimeout`を使用してReduxストアにアクセス
    - Reduxアクセス失敗時に`REDUX_ACCESS_FAILED`エラーを返す
    - _要件: 13.6, 14.2, 14.7_

  - [x] 2.3 検索クエリビルダー（`src/helpers/search-query.ts`）
    - `buildSearchQuery(options: SearchQueryOptions): string`を実装
    - 各フィールドを対応するSlack検索修飾子（`in:`, `from:`, `before:`, `after:`, `has:`, `is:`等）に変換
    - 複数条件をスペース区切りで結合する純粋関数として実装
    - _要件: 13.7, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9_

  - [x] 2.4 検索クエリビルダーのプロパティテスト（`tests/property/search-query.prop.test.ts`）
    - **Property 3: 検索クエリビルダーの正確性**
    - 任意のSearchQueryOptionsに対して正しい修飾子が生成されることを検証
    - **検証対象: 要件 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9**

  - [x] 2.5 UI操作ヘルパー（`src/helpers/slack-nav.ts`）
    - `executeSearch(query)`, `navigateToChannel(channelName)`, `focusMessageInput()`, `typeAndSend(text)`, `waitForElement(selector, timeout?)`を実装
    - CDP Inputドメインを使用したキーボード・マウスイベントシミュレーション
    - _要件: 14.4_

  - [x] 2.6 DOM取得ヘルパー（`src/helpers/slack-dom.ts`）
    - `getSearchResults(limit?)`, `getVisibleMessages(limit?)`, `getThreadReplies()`, `getPinnedItems()`, `getChannelMembers()`を実装
    - `Runtime.evaluate`でDOM要素からデータを抽出
    - _要件: 14.3_

  - [x] 2.7 ページネーションヘルパー（`src/helpers/pagination.ts`）
    - `applyPagination<T>(items, options): { items, total, hasMore }`を実装
    - デフォルトlimit: 20、最大: 100
    - _要件: 14.6_

  - [x] 2.8 ページネーションのプロパティテスト（`tests/property/pagination.prop.test.ts`）
    - **Property 6: ページネーションの正確性**
    - 任意の配列とlimit/offsetに対して正しいスライスとhasMoreフラグを検証
    - **検証対象: 要件 14.6**

- [x] 3. チェックポイント - 基盤とヘルパー層の確認
  - 全テストが通ることを確認し、不明点があればユーザーに質問する。

- [x] 4. 検索ツールカテゴリ（`src/tools/search/`）
  - [x] 4.1 検索カテゴリのindex.tsとツール実装
    - `search-messages.ts`: ワークスペース全体のキーワード検索
    - `search-in-channel.ts`: チャンネル内検索
    - `search-by-user.ts`: ユーザー別検索
    - `search-mentions.ts`: 自分宛てメンション検索
    - `search-my-reactions.ts`: 自分がリアクションしたメッセージ検索
    - `search-unanswered-mentions.ts`: 未返信メンション検索
    - `search-with-filters.ts`: 複合フィルター検索（日付範囲、リアクション、ファイル添付、リンク、ピン留め、最小返信数、Bot除外、正規表現）
    - `index.ts`で全ツールのdefinitionsとhandlersをエクスポート
    - 全ツール名に`slack_`プレフィックスを付与
    - _要件: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.11, 2.12, 2.13, 2.14, 2.15_

  - [x] 4.2 Botフィルタリングのプロパティテスト（`tests/property/bot-filter.prop.test.ts`）
    - **Property 4: Botフィルタリングの正確性**
    - 任意のメッセージリストに対してBot除外フィルタ適用後にisBotがtrueのメッセージが含まれないことを検証
    - **検証対象: 要件 2.14**

- [x] 5. チャンネルツールカテゴリ（`src/tools/channel/`）
  - [x] 5.1 チャンネルカテゴリのindex.tsとツール実装
    - `get-messages.ts`: チャンネルの最新メッセージ取得（件数指定・日付範囲指定）
    - `get-info.ts`: チャンネルのトピック・説明取得
    - `get-pins.ts`: ピン留めアイテム一覧
    - `get-bookmarks.ts`: ブックマーク一覧
    - `get-members.ts`: メンバー一覧・メンバー数
    - `list-joined.ts`: 参加チャンネル一覧
    - `list-public.ts`: 未参加パブリックチャンネル一覧
    - `search-channels.ts`: チャンネル検索（プレフィックス、カテゴリ、アーカイブ済み）
    - `index.ts`で全ツールのdefinitionsとhandlersをエクスポート
    - _要件: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11_

- [x] 6. スレッドツールカテゴリ（`src/tools/thread/`）
  - [x] 6.1 スレッドカテゴリのindex.tsとツール実装
    - `get-replies.ts`: スレッド内全返信取得
    - `list-following.ts`: フォロー中スレッド一覧
    - `list-participated.ts`: 参加済みスレッド一覧
    - `list-unread.ts`: 未読返信スレッド一覧
    - `get-participants.ts`: スレッド参加者一覧
    - `index.ts`で全ツールのdefinitionsとhandlersをエクスポート
    - _要件: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [x] 7. DM・ユーザー・ファイルツールカテゴリ
  - [x] 7.1 DMカテゴリ（`src/tools/dm/`）
    - `list-conversations.ts`: DM相手ユーザー一覧
    - `get-history.ts`: 指定ユーザーとのDM履歴
    - `list-group-dms.ts`: グループDM一覧
    - `search-dms.ts`: DM内キーワード検索
    - `list-unread.ts`: 未読DM一覧
    - `index.ts`で全ツールのdefinitionsとhandlersをエクスポート
    - _要件: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [x] 7.2 ユーザーカテゴリ（`src/tools/user/`）
    - `get-profile.ts`: プロフィール情報取得
    - `search-users.ts`: ユーザー検索
    - `get-presence.ts`: プレゼンス状態取得
    - `get-status.ts`: カスタムステータス取得
    - `get-timezone.ts`: タイムゾーン情報取得
    - `list-usergroups.ts`: ユーザーグループ一覧
    - `get-usergroup-members.ts`: グループメンバー一覧
    - `index.ts`で全ツールのdefinitionsとhandlersをエクスポート
    - _要件: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7_

  - [x] 7.3 ファイルカテゴリ（`src/tools/file/`）
    - `list-in-channel.ts`: チャンネル内ファイル一覧
    - `search-files.ts`: ファイル検索
    - `list-by-user.ts`: ユーザー別ファイル一覧
    - `get-file-info.ts`: ファイル詳細情報
    - `list-links.ts`: 共有リンク一覧
    - `list-canvas.ts`: Canvas一覧・内容取得
    - `index.ts`で全ツールのdefinitionsとhandlersをエクスポート
    - _要件: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7_

- [x] 8. チェックポイント - ツールカテゴリ前半の確認
  - 全テストが通ることを確認し、不明点があればユーザーに質問する。

- [x] 9. リアクション・未読・保存ツールカテゴリ
  - [x] 9.1 リアクションカテゴリ（`src/tools/reaction/`）
    - `get-reactions.ts`: メッセージのリアクション取得
    - `search-by-reaction.ts`: リアクション名でメッセージ検索
    - `get-stats.ts`: チャンネルのリアクション統計
    - `get-user-stats.ts`: ユーザーのリアクション統計
    - `find-unreacted.ts`: リアクションなしメッセージ検索
    - `index.ts`で全ツールのdefinitionsとhandlersをエクスポート
    - _要件: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [x] 9.2 未読・通知カテゴリ（`src/tools/unread/`）
    - `get-all-unread.ts`: 全チャンネル未読状態一覧
    - `get-unread-messages.ts`: 未読メッセージ横断取得
    - `get-unread-mentions.ts`: 未読メンション一覧
    - `get-read-position.ts`: チャンネル既読位置取得
    - `get-dnd-schedule.ts`: DNDスケジュール取得
    - `index.ts`で全ツールのdefinitionsとhandlersをエクスポート
    - _要件: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [x] 9.3 保存アイテムカテゴリ（`src/tools/saved/`）
    - `list-saved.ts`: 保存済みアイテム一覧
    - `search-saved.ts`: 保存済みアイテム内検索（キーワード・日付範囲）
    - `list-by-channel.ts`: チャンネル別保存アイテム
    - `index.ts`で全ツールのdefinitionsとhandlersをエクスポート
    - _要件: 10.1, 10.2, 10.3, 10.4_

- [x] 10. ダイジェスト・アクションツールカテゴリ
  - [x] 10.1 ダイジェストカテゴリ（`src/tools/digest/`）
    - `morning-digest.ts`: 朝のキャッチアップダイジェスト
    - `project-summary.ts`: プロジェクト横断サマリー
    - `topic-search.ts`: トピック横断検索
    - `user-activity.ts`: ユーザーアクティビティまとめ
    - `meeting-context.ts`: 会議前コンテキスト収集
    - `handover-info.ts`: 引き継ぎ情報収集
    - `decision-tracker.ts`: 決定事項追跡
    - `faq-finder.ts`: FAQ発見
    - `similar-questions.ts`: 類似質問検索
    - `index.ts`で全ツールのdefinitionsとhandlersをエクスポート
    - _要件: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 11.9_

  - [x] 10.2 アクションカテゴリ（`src/tools/action/`）
    - `send-message.ts`: メッセージ投稿
    - `reply-thread.ts`: スレッド返信
    - `send-dm.ts`: DM送信
    - `schedule-message.ts`: 予約投稿
    - `edit-message.ts`: メッセージ編集
    - `delete-message.ts`: メッセージ削除
    - `add-reaction.ts` / `remove-reaction.ts`: リアクション追加・削除
    - `save-item.ts` / `unsave-item.ts`: 保存アイテム追加・削除
    - `set-reminder.ts` / `list-reminders.ts` / `delete-reminder.ts`: リマインダー管理
    - `join-channel.ts` / `leave-channel.ts`: チャンネル参加・退出
    - `set-status.ts` / `clear-status.ts`: ステータス設定・クリア
    - `set-presence.ts`: プレゼンス設定
    - `upload-file.ts`: ファイルアップロード
    - `mute-channel.ts` / `unmute-channel.ts`: ミュート設定
    - `set-notification.ts`: 通知設定変更
    - `pin-message.ts` / `unpin-message.ts`: ピン留め・解除
    - `index.ts`で全ツールのdefinitionsとhandlersをエクスポート
    - _要件: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 12.8, 12.9, 12.10, 12.11, 12.12, 12.13, 12.14, 12.15, 12.16, 12.17, 12.18, 12.19, 12.20, 12.21, 12.22, 12.23, 12.24_

- [x] 11. ツール登録の統合（`src/tools/index.ts`）
  - [x] 11.1 ツールレジストリの完全書き換え
    - 旧汎用ツールのインポートを全て削除
    - 11カテゴリ（search, channel, thread, dm, user, file, reaction, unread, saved, digest, action）＋connectからdefinitionsとhandlersをインポート
    - 全カテゴリのdefinitionsを結合して`toolDefinitions`をエクスポート
    - 全カテゴリのhandlersを結合して`handleToolCall`で使用
    - `handleToolCall`の既存エラーハンドリングパターンを維持
    - _要件: 13.1, 13.2, 13.3, 13.4, 13.5_

  - [x] 11.2 ツール名プレフィックスのプロパティテスト（`tests/property/tool-naming.prop.test.ts`）
    - **Property 2: ツール名プレフィックス不変条件**
    - 全ツール定義のnameが`slack_`プレフィックスで始まることを検証
    - **検証対象: 要件 1.6**

  - [x] 11.3 レスポンス形式のプロパティテスト（`tests/property/response-format.prop.test.ts`）
    - **Property 5: レスポンス形式の不変条件**
    - 任意のツール実行結果がcontent配列を持ち、各要素が`{type: 'text', text: string}`形式であることを検証
    - **検証対象: 要件 13.4, 13.5**

- [x] 12. チェックポイント - 全ツール統合の確認
  - 全テストが通ることを確認し、不明点があればユーザーに質問する。

- [x] 13. ホストバリデーションとユニットテスト
  - [x] 13.1 ホストバリデーションのプロパティテスト（`tests/property/host-validation.prop.test.ts`）
    - **Property 1: ホストバリデーション**
    - 任意の文字列に対してlocalhost/127.0.0.1/::1のみ許可、それ以外は拒否されることを検証
    - **検証対象: 要件 1.2**

  - [x] 13.2 ユニットテスト（`tests/unit/`）
    - `tests/unit/helpers/search-query.test.ts`: buildSearchQueryの具体例・エッジケーステスト
    - `tests/unit/helpers/pagination.test.ts`: applyPaginationの具体例テスト
    - `tests/unit/helpers/slack-store.test.ts`: Reduxアクセスヘルパーのモックテスト
    - `tests/unit/tools/connect.test.ts`: 接続ツールのユニットテスト
    - `tests/unit/tools/search-messages.test.ts`: 検索ツールのモックテスト
    - _要件: 13.4, 13.5, 13.6, 13.7, 14.1, 14.2_

  - [x] 13.3 統合テスト（`tests/integration/cdp-mock.test.ts`）
    - モックCDP環境を構築し、Runtime.evaluateの戻り値をシミュレート
    - 接続→ツール実行→レスポンス検証のフローを確認
    - 各カテゴリから代表的なツール1-2個を選んでテスト
    - _要件: 1.1, 1.3, 13.4, 14.1_

- [x] 14. 最終チェックポイント - 全テスト通過の確認
  - 全テストが通ることを確認し、不明点があればユーザーに質問する。

## 備考

- `*`マーク付きタスクはオプションであり、MVP実装時にはスキップ可能
- 各タスクは具体的な要件番号を参照しトレーサビリティを確保
- チェックポイントで段階的に動作を検証
- プロパティテストは設計書の正確性プロパティ（Property 1〜6）に対応
- ユニットテストは具体例とエッジケースに集中し、プロパティテストと相補的に機能する
