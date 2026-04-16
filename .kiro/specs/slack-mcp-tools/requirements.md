# 要件定義書: Slack MCP Tools

## はじめに

既存の汎用CDP（Chrome DevTools Protocol）ベースMCPサーバーを、Slack Desktop（Electronアプリ）に特化したMCPサーバーへ変換する。CDP経由でSlackの内部状態（Reduxストア、DOM）にアクセスし、日常的なSlackユーザー向けの「情報の検索・発見・理解」を中心とした80以上のツールを提供する。

対象ユーザーはワークスペース管理者ではなく、一般のSlackユーザーである。接続先はlocalhost:9022で動作するSlack Desktop（`--remote-debugging-port=9022`で起動）とする。

## 用語集

- **MCP_Server**: MCPプロトコルに準拠し、stdioトランスポートで動作するSlack専用ツールサーバー
- **CDP_Client**: Chrome DevTools Protocolを介してSlack Desktopと通信するシングルトンクライアント
- **Slack_Desktop**: `--remote-debugging-port=9022`で起動されたElectronベースのSlackデスクトップアプリケーション
- **Redux_Store**: Slack Desktopのフロントエンドが保持する内部状態ストア（`slackDebug.storeInstance.getState()`でアクセス）
- **Tool_Registry**: MCPサーバー内でツール定義とハンドラーを管理する登録機構
- **CDP_Expression**: `Runtime.evaluate`を通じてSlack Desktop内で実行されるJavaScript式
- **Channel**: Slackのパブリックチャンネルまたはプライベートチャンネル
- **Thread**: メッセージに対する返信の連鎖（スレッド）
- **DM**: ダイレクトメッセージ（1対1またはグループ）
- **Reaction**: メッセージに付与される絵文字リアクション
- **Pinned_Item**: チャンネル内でピン留めされたメッセージまたはファイル
- **Bookmark**: チャンネルに保存されたブックマークリンク
- **Saved_Item**: ユーザーが「後で」保存したメッセージやファイル
- **Presence**: ユーザーのオンライン/オフライン/離席状態
- **DND_Schedule**: おやすみモード（Do Not Disturb）のスケジュール設定

## 要件

### 要件1: CDP接続管理とSlack Desktop特化

**ユーザーストーリー:** 開発者として、MCPサーバーがSlack Desktopに自動的に接続し安定した通信を維持できるようにしたい。これにより、各ツールが確実にSlackの内部状態にアクセスできる。

#### 受け入れ基準

1. THE MCP_Server SHALL デフォルトポートとして9022を使用してSlack_Desktopに接続する
2. THE CDP_Client SHALL localhostのみへの接続を許可し、外部ホストへの接続を拒否する
3. WHEN CDP接続が切断された場合, THE CDP_Client SHALL 自動的に再接続を試行する
4. IF Slack_Desktopがポート9022で応答しない場合, THEN THE MCP_Server SHALL 「Slack Desktopが--remote-debugging-port=9022で起動されていることを確認してください」というエラーメッセージを返す
5. WHEN 接続が確立された場合, THE CDP_Client SHALL Slack_Desktopのページターゲットを自動的に選択する
6. THE MCP_Server SHALL サーバー名を「slack-mcp-server」、全ツール名に「slack_」プレフィックスを付与する

### 要件2: メッセージ検索・発見

**ユーザーストーリー:** Slackユーザーとして、様々な条件でメッセージを検索したい。これにより、必要な情報を素早く見つけることができる。

#### 受け入れ基準

1. WHEN キーワードが指定された場合, THE MCP_Server SHALL ワークスペース全体からキーワードに一致するメッセージを検索して返す
2. WHEN チャンネル名とキーワードが指定された場合, THE MCP_Server SHALL 指定チャンネル内のみでキーワード検索を実行する
3. WHEN ユーザー名とキーワードが指定された場合, THE MCP_Server SHALL 指定ユーザーの投稿のみでキーワード検索を実行する
4. WHEN 開始日と終了日が指定された場合, THE MCP_Server SHALL 指定期間内のメッセージのみを検索対象とする
5. WHEN チャンネル名、ユーザー名、日付範囲、キーワードが組み合わせて指定された場合, THE MCP_Server SHALL 全条件をAND結合して検索を実行する
6. WHEN リアクション名が指定された場合, THE MCP_Server SHALL 指定リアクションが付与されたメッセージを検索する
7. WHEN ファイル添付フィルターが有効な場合, THE MCP_Server SHALL ファイルが添付されたメッセージのみを返す
8. WHEN リンクフィルターが有効な場合, THE MCP_Server SHALL URLリンクを含むメッセージのみを返す
9. WHEN ピン留めフィルターが有効な場合, THE MCP_Server SHALL ピン留めされたメッセージのみを返す
10. WHEN 最小返信数が指定された場合, THE MCP_Server SHALL 指定数以上の返信があるスレッドの親メッセージを返す
11. THE MCP_Server SHALL 自分宛てのメンション（@自分）を含むメッセージを検索する機能を提供する
12. THE MCP_Server SHALL 自分がリアクションしたメッセージを検索する機能を提供する
13. THE MCP_Server SHALL 自分宛てのメンションのうち未返信のものを検索する機能を提供する
14. WHEN Bot除外フィルターが有効な場合, THE MCP_Server SHALL Botによる投稿を除外して検索結果を返す
15. WHEN 正規表現パターンが指定された場合, THE MCP_Server SHALL パターンに一致するメッセージを検索する

### 要件3: チャンネルの閲覧・情報取得

**ユーザーストーリー:** Slackユーザーとして、チャンネルの情報や最新メッセージを取得したい。これにより、チャンネルの状況を素早く把握できる。

#### 受け入れ基準

1. WHEN チャンネル名と取得件数が指定された場合, THE MCP_Server SHALL 指定チャンネルの最新メッセージを指定件数分返す
2. WHEN チャンネル名と日付範囲が指定された場合, THE MCP_Server SHALL 指定期間内のメッセージを返す
3. WHEN チャンネル名が指定された場合, THE MCP_Server SHALL チャンネルのトピックと説明（description）を返す
4. WHEN チャンネル名が指定された場合, THE MCP_Server SHALL チャンネルのピン留めアイテム一覧を返す
5. WHEN チャンネル名が指定された場合, THE MCP_Server SHALL チャンネルのブックマーク一覧を返す
6. WHEN チャンネル名が指定された場合, THE MCP_Server SHALL チャンネルのメンバー一覧を返す
7. WHEN チャンネル名が指定された場合, THE MCP_Server SHALL チャンネルのメンバー数を返す
8. THE MCP_Server SHALL ユーザーが参加している全チャンネルの一覧を返す機能を提供する
9. THE MCP_Server SHALL ユーザーが未参加のパブリックチャンネル一覧を返す機能を提供する
10. WHEN プレフィックスまたはカテゴリが指定された場合, THE MCP_Server SHALL 名前が一致するチャンネルの一覧を返す
11. WHEN 検索キーワードが指定された場合, THE MCP_Server SHALL アーカイブ済みチャンネルを検索して返す

### 要件4: スレッドの閲覧・追跡

**ユーザーストーリー:** Slackユーザーとして、スレッドの内容を確認し追跡したい。これにより、議論の流れを把握できる。

#### 受け入れ基準

1. WHEN チャンネル名とスレッドのタイムスタンプが指定された場合, THE MCP_Server SHALL スレッド内の全返信メッセージを返す
2. THE MCP_Server SHALL ユーザーがフォロー中のスレッド一覧を返す機能を提供する
3. THE MCP_Server SHALL ユーザーが参加した（返信した）スレッド一覧を返す機能を提供する
4. WHEN スレッドのタイムスタンプとキーワードが指定された場合, THE MCP_Server SHALL スレッド内でキーワード検索を実行する
5. THE MCP_Server SHALL 未読の返信があるスレッド一覧を返す機能を提供する
6. WHEN チャンネル名とスレッドのタイムスタンプが指定された場合, THE MCP_Server SHALL スレッドの参加者一覧を返す

### 要件5: DM・グループDMの閲覧

**ユーザーストーリー:** Slackユーザーとして、DMやグループDMの内容を確認したい。これにより、個別のやり取りを把握できる。

#### 受け入れ基準

1. THE MCP_Server SHALL DMの相手ユーザー一覧を返す機能を提供する
2. WHEN ユーザー名が指定された場合, THE MCP_Server SHALL 指定ユーザーとのDM履歴を返す
3. THE MCP_Server SHALL グループDMの一覧を返す機能を提供する
4. WHEN キーワードが指定された場合, THE MCP_Server SHALL DM全体からキーワード検索を実行する
5. THE MCP_Server SHALL 未読のDM一覧を返す機能を提供する

### 要件6: ユーザー情報の取得

**ユーザーストーリー:** Slackユーザーとして、他のユーザーの情報を確認したい。これにより、コミュニケーション相手の状況を把握できる。

#### 受け入れ基準

1. WHEN ユーザー名またはIDが指定された場合, THE MCP_Server SHALL ユーザーのプロフィール情報（表示名、メールアドレス、役職、アイコン）を返す
2. WHEN 名前の一部が指定された場合, THE MCP_Server SHALL 名前が一致するユーザーを検索して返す
3. WHEN ユーザー名が指定された場合, THE MCP_Server SHALL ユーザーのプレゼンス状態（オンライン/オフライン/離席）を返す
4. WHEN ユーザー名が指定された場合, THE MCP_Server SHALL ユーザーのカスタムステータス（テキストと絵文字）を返す
5. WHEN ユーザー名が指定された場合, THE MCP_Server SHALL ユーザーのタイムゾーン情報を返す
6. THE MCP_Server SHALL ワークスペースのユーザーグループ一覧を返す機能を提供する
7. WHEN ユーザーグループ名が指定された場合, THE MCP_Server SHALL グループのメンバー一覧を返す

### 要件7: ファイル・共有コンテンツの検索

**ユーザーストーリー:** Slackユーザーとして、共有されたファイルやコンテンツを検索したい。これにより、必要な資料を素早く見つけることができる。

#### 受け入れ基準

1. WHEN チャンネル名が指定された場合, THE MCP_Server SHALL チャンネル内で共有されたファイル一覧を返す
2. WHEN キーワードが指定された場合, THE MCP_Server SHALL ワークスペース全体からファイルを検索して返す
3. WHEN ユーザー名が指定された場合, THE MCP_Server SHALL 指定ユーザーが共有したファイル一覧を返す
4. WHEN ファイルIDが指定された場合, THE MCP_Server SHALL ファイルの詳細情報（名前、サイズ、種類、共有先、ダウンロードURL）を返す
5. WHEN チャンネル名が指定された場合, THE MCP_Server SHALL チャンネル内で共有されたリンク一覧を返す
6. THE MCP_Server SHALL ワークスペースのCanvas一覧を返す機能を提供する
7. WHEN Canvas IDが指定された場合, THE MCP_Server SHALL Canvasの内容を返す

### 要件8: リアクション・エンゲージメント情報

**ユーザーストーリー:** Slackユーザーとして、リアクションの状況を把握したい。これにより、メッセージへの反応やエンゲージメントを理解できる。

#### 受け入れ基準

1. WHEN チャンネル名とメッセージのタイムスタンプが指定された場合, THE MCP_Server SHALL メッセージに付与された全リアクションとリアクションしたユーザーを返す
2. WHEN リアクション名が指定された場合, THE MCP_Server SHALL ワークスペース全体から指定リアクションが付与されたメッセージを検索する
3. WHEN チャンネル名と期間が指定された場合, THE MCP_Server SHALL チャンネル内のリアクション統計（リアクション別の使用回数）を返す
4. WHEN ユーザー名が指定された場合, THE MCP_Server SHALL 指定ユーザーが受け取ったリアクションの統計を返す
5. WHEN チャンネル名が指定された場合, THE MCP_Server SHALL リアクションが一つも付いていないメッセージを検索する

### 要件9: 未読・通知の管理

**ユーザーストーリー:** Slackユーザーとして、未読メッセージや通知の状況を把握したい。これにより、見逃した情報をキャッチアップできる。

#### 受け入れ基準

1. THE MCP_Server SHALL 全チャンネルの未読状態（未読メッセージ数、未読メンション数）を一覧で返す機能を提供する
2. THE MCP_Server SHALL 全チャンネルの未読メッセージを横断的に取得する機能を提供する
3. THE MCP_Server SHALL 未読のメンション一覧を返す機能を提供する
4. WHEN チャンネル名が指定された場合, THE MCP_Server SHALL チャンネルの既読位置（最後に読んだメッセージのタイムスタンプ）を返す
5. THE MCP_Server SHALL ユーザーのDNDスケジュール（おやすみモードの開始・終了時刻）を返す機能を提供する

### 要件10: 保存・ブックマーク

**ユーザーストーリー:** Slackユーザーとして、保存したアイテムを管理・検索したい。これにより、後で参照したい情報に素早くアクセスできる。

#### 受け入れ基準

1. THE MCP_Server SHALL ユーザーの保存済みアイテム一覧を返す機能を提供する
2. WHEN キーワードが指定された場合, THE MCP_Server SHALL 保存済みアイテム内でキーワード検索を実行する
3. WHEN 日付範囲が指定された場合, THE MCP_Server SHALL 指定期間内に保存されたアイテムのみを返す
4. THE MCP_Server SHALL 保存済みアイテムをチャンネル別に分類して返す機能を提供する

### 要件11: 横断的な情報把握

**ユーザーストーリー:** Slackユーザーとして、複数チャンネルにまたがる情報を横断的に把握したい。これにより、プロジェクトや組織の状況を効率的に理解できる。

#### 受け入れ基準

1. THE MCP_Server SHALL 朝のキャッチアップダイジェスト（前日夜以降の未読要約）を生成する機能を提供する
2. WHEN プロジェクト名または関連チャンネル一覧が指定された場合, THE MCP_Server SHALL 複数チャンネルから関連情報を収集して返す
3. WHEN トピックキーワードが指定された場合, THE MCP_Server SHALL 全チャンネルから該当トピックに関するメッセージを検索する
4. WHEN ユーザー名が指定された場合, THE MCP_Server SHALL 指定ユーザーの最近のアクティビティ（投稿、リアクション）をまとめて返す
5. WHEN 会議名または参加者リストが指定された場合, THE MCP_Server SHALL 関連するチャンネルやスレッドから会議前のコンテキスト情報を収集する
6. WHEN プロジェクト名が指定された場合, THE MCP_Server SHALL 引き継ぎに必要な情報（最近の決定事項、未解決課題、担当者）を収集する
7. WHEN チャンネル名と期間が指定された場合, THE MCP_Server SHALL 期間内の決定事項（「決定」「決まった」等のキーワードを含むメッセージ）を追跡する
8. WHEN キーワードが指定された場合, THE MCP_Server SHALL FAQ的な質問と回答のパターンを発見して返す
9. WHEN 質問テキストが指定された場合, THE MCP_Server SHALL 過去に同様の質問がされていないかを検索する

### 要件12: 投稿・アクション系

**ユーザーストーリー:** Slackユーザーとして、メッセージの投稿やチャンネル操作などのアクションを実行したい。これにより、AIアシスタントを通じてSlackを操作できる。

#### 受け入れ基準

1. WHEN チャンネル名とメッセージテキストが指定された場合, THE MCP_Server SHALL 指定チャンネルにメッセージを投稿する
2. WHEN チャンネル名、スレッドのタイムスタンプ、メッセージテキストが指定された場合, THE MCP_Server SHALL 指定スレッドに返信を投稿する
3. WHEN ユーザー名とメッセージテキストが指定された場合, THE MCP_Server SHALL 指定ユーザーにDMを送信する
4. WHEN チャンネル名、メッセージテキスト、送信日時が指定された場合, THE MCP_Server SHALL 予約投稿を設定する
5. WHEN メッセージのタイムスタンプと新しいテキストが指定された場合, THE MCP_Server SHALL 自分の投稿を編集する
6. WHEN メッセージのタイムスタンプが指定された場合, THE MCP_Server SHALL 自分の投稿を削除する
7. WHEN メッセージのタイムスタンプとリアクション名が指定された場合, THE MCP_Server SHALL メッセージにリアクションを追加する
8. WHEN メッセージのタイムスタンプとリアクション名が指定された場合, THE MCP_Server SHALL メッセージからリアクションを削除する
9. WHEN メッセージのタイムスタンプが指定された場合, THE MCP_Server SHALL メッセージを保存済みアイテムに追加する
10. WHEN メッセージのタイムスタンプが指定された場合, THE MCP_Server SHALL メッセージを保存済みアイテムから削除する
11. WHEN リマインダーテキストと日時が指定された場合, THE MCP_Server SHALL リマインダーを設定する
12. THE MCP_Server SHALL リマインダー一覧を返す機能を提供する
13. WHEN リマインダーIDが指定された場合, THE MCP_Server SHALL リマインダーを削除する
14. WHEN チャンネル名が指定された場合, THE MCP_Server SHALL 指定チャンネルに参加する
15. WHEN チャンネル名が指定された場合, THE MCP_Server SHALL 指定チャンネルから退出する
16. WHEN ステータステキストと絵文字が指定された場合, THE MCP_Server SHALL ユーザーのカスタムステータスを設定する
17. THE MCP_Server SHALL ユーザーのカスタムステータスをクリアする機能を提供する
18. WHEN プレゼンス状態（online/away）が指定された場合, THE MCP_Server SHALL ユーザーのプレゼンスを設定する
19. WHEN チャンネル名とファイルパスが指定された場合, THE MCP_Server SHALL 指定チャンネルにファイルをアップロードする
20. WHEN チャンネル名が指定された場合, THE MCP_Server SHALL チャンネルをミュートする
21. WHEN チャンネル名が指定された場合, THE MCP_Server SHALL チャンネルのミュートを解除する
22. WHEN チャンネル名と通知設定が指定された場合, THE MCP_Server SHALL チャンネルの通知設定を変更する
23. WHEN チャンネル名とメッセージのタイムスタンプが指定された場合, THE MCP_Server SHALL メッセージをピン留めする
24. WHEN チャンネル名とメッセージのタイムスタンプが指定された場合, THE MCP_Server SHALL メッセージのピン留めを解除する

### 要件13: ツール実装アーキテクチャ

**ユーザーストーリー:** 開発者として、ツールが統一されたパターンで実装されるようにしたい。これにより、保守性と拡張性が確保される。

#### 受け入れ基準

1. THE MCP_Server SHALL 各ツールを`src/tools/`ディレクトリ内の個別ファイルとして実装する
2. THE MCP_Server SHALL 各ツールファイルに`execute`関数をエクスポートする統一パターンを使用する
3. THE MCP_Server SHALL `src/tools/index.ts`でツール定義とハンドラーを一元管理する
4. THE MCP_Server SHALL 全ツールの戻り値をMCPプロトコルの`content`配列形式（`{type: 'text', text: string}`）で返す
5. IF ツール実行中にエラーが発生した場合, THEN THE MCP_Server SHALL エラーメッセージを含む`{isError: true}`レスポンスを返す
6. THE MCP_Server SHALL Redux_Storeへのアクセスを共通ヘルパー関数として提供し、各ツールから再利用可能にする
7. THE MCP_Server SHALL Slackの検索クエリ構文（`in:channel`、`from:user`、`before:date`、`after:date`等）を組み立てる共通ユーティリティを提供する

### 要件14: データアクセス層

**ユーザーストーリー:** 開発者として、Slack内部データへのアクセスが安全かつ効率的に行われるようにしたい。これにより、ツールが安定して動作する。

#### 受け入れ基準

1. THE CDP_Client SHALL `Runtime.evaluate`を使用してSlack_Desktop内でJavaScript式を実行する
2. THE MCP_Server SHALL `slackDebug.storeInstance.getState()`を介してRedux_Storeからチャンネル、ユーザー、メッセージのメタデータを取得する
3. THE MCP_Server SHALL DOM操作（`document.querySelector`等）を使用してUI要素の状態を取得する
4. THE MCP_Server SHALL `Input`ドメインを使用してキーボード・マウスイベントをシミュレートする
5. IF CDP_Expressionの実行がタイムアウトした場合, THEN THE MCP_Server SHALL 5秒のタイムアウト後にエラーを返す
6. THE MCP_Server SHALL 大量データ取得時にページネーション（件数制限とオフセット）をサポートする
7. IF Redux_Storeへのアクセスが失敗した場合, THEN THE MCP_Server SHALL 「Slack Desktopの開発者モードが有効であることを確認してください」というエラーメッセージを返す
