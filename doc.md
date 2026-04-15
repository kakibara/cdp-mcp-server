Chrome DevTools Protocolを活用したTradingViewのMCP対応メカニズム分析とエンタープライズアプリケーションへの汎用的適用ガイド
モデル・コンテキスト・プロトコル（Model Context Protocol, 以下MCP）の登場は、人工知能（AI）エージェントが外部環境と相互作用する手法において、歴史的な転換点となった。これまでAIモデルは、学習データという静的な知識の境界内に閉じ込められてきたが、MCPという「AIのためのUSB-C」とも称される標準規格により、ローカルおよびリモートのデータソースや実行ツールとの動的かつシームレスな接続が可能となった1。特に、デスクトップアプリケーションの操作において、Chrome DevTools Protocol（以下CDP）をブリッジとして活用する手法は、APIが公開されていない、あるいは制限が厳しいプロフェッショナル向けソフトウェアをAIが直接操作するための最も強力な手段の一つとして浮上している4。
本報告書では、金融分析プラットフォームであるTradingViewを事例として、いかにしてCDPを用いてアプリケーションをMCP対応させたかを詳細に調査し、その技術的エッセンスをSlackなどの他のエンタープライズアプリケーションへ転用するための高度な実装ガイドラインを提示する。
MCPとCDPの技術的統合：エージェント型ワークフローの基盤
AIエージェントが自律的にタスクを遂行するためには、対象となるアプリケーションの「内部状態」を読み取り、それに基づいた「操作」を実行し、その結果を「検証」するというループが不可欠である5。MCPはこのループを標準化されたJSON-RPC 2.0メッセージを通じて定義し、LLMがツールの名前、説明、引数のスキーマを理解した上で実行を指示することを可能にする7。
N×Mの統合問題の解消
従来の統合手法では、M個のAIフレームワークがN個のツールと接続するために、N×M通りの独自のコードを書く必要があった。しかし、MCPはこの複雑さをN+Mの線形的な関係に変換する9。サーバー側はMCP規格に準拠したインターフェースを一度実装するだけで、Claude Desktop、Cursor、VS Codeなどの多種多様なクライアントから利用可能になるのである10。
Chrome DevTools Protocolによる深層アクセス
CDPは、ChromiumベースのブラウザやElectronアプリケーション（Slack、Discord、VS Code、TradingView等）をプログラムから操作・デバッグするための低レイヤーAPIである5。CDPを活用することで、以下のドメインを介した深層的な操作が可能となる。

CDPドメイン
主な機能と役割
MCPにおける応用
Runtime
JavaScriptの実行とオブジェクトの評価13
アプリケーション内部のReduxや変数の読み取り15
DOM
ドキュメント構造の検査と操作4
特定のUI要素の特定や属性の取得16
Input
マウス、キーボード、タッチイベントのシミュレーション17
テキスト入力、クリック、ドラッグ操作11
Page
ナビゲーション、スクリーンショット、PDF出力11
チャート画像のキャプチャや画面遷移18
Network
HTTPリクエスト/レスポンスの監視と変更11
API通信のデバッグや認証トークンの取得20

TradingView MCPの実装メカニズムに関する詳細調査
TradingViewは、高度な描画機能とリアルタイムデータを備えた複雑なプラットフォームであり、標準的なWebスクレイピングや自動化ツールでは対応が困難である4。現在、コミュニティによって開発されている「tradingview-mcp」やその派生版（LewisWJackson版など）は、TradingView DesktopのElectronデバッグインターフェースを介してこの壁を突破している4。
デバッグポートの開放と接続確立
TradingView DesktopをMCP化するための第一歩は、Chromiumのデバッグフラグを有効にしてアプリケーションを起動することである。具体的には、--remote-debugging-port=9222フラグを使用する4。これにより、localhost:9222でCDPのWebSocketエンドポイントが公開される。
この際、セキュリティと環境の分離を確実にするために、--user-data-dirフラグを併用し、専用のプロファイルディレクトリを指定することが推奨される10。これは、ユーザーの日常的なブラウジングデータとデバッグセッションを分離し、認証情報の意図しない流出を防ぐための重要なプラクティスである10。
内部バッファからのデータ抽出技術
TradingView MCPの最も革新的な点は、画面上のピクセルを解析するのではなく、JavaScriptの実行環境（Runtimeドメイン）を通じて、アプリケーションが保持する生のデータバッファにアクセスしている点である18。
チャート状態の把握 (chart_get_state): Runtime.evaluateコマンドを使用し、現在表示されているシンボル、時間軸、および適用されているインジケーター（「Study」と呼ばれる）の一覧とそれらの内部IDを取得する22。
インジケーター値の取得 (data_get_study_values): 特定されたインジケーターのIDを用いて、内部のデータ配列にアクセスし、最新のRSI値や移動平均線の値を数値として直接抽出する22。
座標ベースの操作と視覚解析: take_screenshotツールにより、特定の領域の画像をAIに提供し、AIのマルチモーダル能力を活用してトレンドラインやパターンの認識を行う1。
高度な自動化ワークフロー：Morning Briefの事例
LewisWJackson版等のフォークでは、複数のMCPツールを組み合わせた「morning_brief」という複合ツールが実装されている23。このツールは、以下のステップを自動的に実行する。
ローカルのrules.jsonから監視リストを読み込む25。
チャートのシンボルを順次切り替え、各画面でのインジケーター値を読み取る25。
定義されたロジック（例：RSI > 70 であれば弱気）に基づき、AIがセッションのバイアスを判定する25。
このプロセスにおいて、ブラウザのポーリングと差分検出のループがバックグラウンドで動作しており、データが安定したタイミングで抽出が行われるよう設計されている4。
他のアプリケーションへの適用：Slackを事例とした汎用化ドキュメント
TradingViewでの成功事例は、同じくElectronを基盤とするSlackなどのエンタープライズツールにも完全に転用可能である5。Slackの公式APIは強力であるが、組織のポリシーによるAPI利用の制限や、UI固有の情報（サイドバーの並び順、特定のモーダルの状態など）へのアクセスには限界がある。CDP経由のMCP対応は、これらの制限を回避し、「ユーザーの目と手」をAIに授ける手法となる。
ステップ1：ターゲットアプリケーションのデバッグ準備
デスクトップ版SlackにおいてCDPを有効化するためには、特定の環境変数を設定した状態でアプリケーションを起動する必要がある。
環境変数の設定: SLACK_DEVELOPER_MENU=trueを設定する27。
起動コマンドの実行:
macOS: SLACK_DEVELOPER_MENU=true /Applications/Slack.app/Contents/MacOS/Slack --remote-debugging-port=9222 27。
Windows: 環境変数に設定後、slack.exe --remote-debugging-port=9222 28。
接続の確認: ブラウザで http://localhost:9222/json にアクセスし、Slackの各ウィンドウ（ワークスペース）のWebSocket URLが表示されることを確認する14。
ステップ2：DOMセレクタと内部状態の特定
Slackの操作をMCPツールとして実装するには、対象となる要素のDOMセレクタ、あるいは内部で保持されているデータオブジェクトを特定しなければならない。

操作対象
2024/2025年現在の主要なDOMセレクタ
内部JavaScriptオブジェクト（例）
メッセージ入力欄
[data-qa="message_input"] 29
TS.model.channels.get(id) 30
チャンネル一覧
.p-channel_sidebar__static_list 31
slackDebug.storeInstance.getState() 15
サイドバーセクション
[data-qa-channel-sidebar-section] 32
localStorage.getItem("localConfig_v2") 28
ワークスペース切替
.p-workspace_switcher 31
-

内部Reduxストアへのアクセス
SlackのフロントエンドはReact/Reduxアーキテクチャを採用しており、slackDebugオブジェクトなどを介して、APIを介さずに全チャンネルの未読状態やメタデータを一括取得できる15。MCPサーバーの実装において、Runtime.evaluateを用いて以下のコードを実行することで、AIに現在のワークスペースの完全なコンテキストを提供できる。

JavaScript


// 参加している全チャンネル情報の取得
(function() {
  const teamId = slackDebug.activeTeamId;
  const state = slackDebug.storeInstance.getStateByTeamId(teamId);
  return Object.values(state.channels).map(c => ({
    id: c.id,
    name: c.name,
    is_private: c.is_private,
    unread_count: c.unread_count_display
  }));
})();


ステップ3：汎用MCPサーバーの構築プロセス
Node.js環境において、@modelcontextprotocol/sdkとchrome-remote-interfaceを使用し、Slackを操作するMCPサーバーを構築する。
基本構造の定義

TypeScript


import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import CDP from 'chrome-remote-interface';

const server = new Server({
  name: "universal-app-mcp",
  version: "1.0.0"
}, {
  capabilities: { tools: {} }
});

// ツールのリスト定義
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools:
      }
    }
  ]
}));


CDPを介したツール実行ロジックの実装
メッセージ送信ツールの場合、キーボード入力イベントをシミュレートすることで、より人間らしい操作を実現する。

TypeScript


server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "slack_send_message") {
    let client;
    try {
      client = await CDP({ port: 9222 });
      const { Runtime, Input } = client;
      
      // 入力欄を特定しフォーカスするスクリプト
      await Runtime.evaluate({
        expression: `document.querySelector('[data-qa="message_input"] div[aria-label="メッセージ送信先:"]').focus()`
      });
      
      // テキストの入力（一文字ずつ送信、あるいは一括挿入）
      const message = request.params.arguments.text;
      for (const char of message) {
        await Input.dispatchKeyEvent({ type: 'char', text: char });
      }
      
      // Enterキーの押下
      await Input.dispatchKeyEvent({ type: 'rawKeyDown', windowsVirtualKeyCode: 13 });
      await Input.dispatchKeyEvent({ type: 'keyUp', windowsVirtualKeyCode: 13 });
      
      return { content: [{ type: "text", text: "メッセージを送信しました" }] };
    } finally {
      if (client) await client.close();
    }
  }
});


パフォーマンスの最適化と運用上の注意点
大規模なエンタープライズ環境でCDP-MCPを運用する場合、単純な実装ではレイテンシや安定性の問題に直面する。TradingView MCPの高度な実装1から学べる最適化手法を以下にまとめる。
ブラウザ・ポーリングとブラウザ・プールの活用
リクエストのたびにCDP接続を確立するのは非効率である。サーバー起動時に一度接続し、セッションを維持（Keep-alive）する設計が望ましい1。また、複数のワークスペースを並行して監視する場合、バックグラウンドで複数のタブを「プール」として管理し、AIの要求に応じて瞬時にターゲットを切り替える技術が有効である1。
視覚情報の効率的な伝達
LLMが画像を解析する際のコスト（トークン消費量）と精度を最適化するために、以下の工夫が必要である8。
クリップボード経由のキャプチャ: Page.captureScreenshotよりも、アプリ独自の「画像としてコピー」ショートカットを利用し、クリップボードバッファからデータを吸い上げる方が高速な場合がある1。
要素のクロッピング: 画面全体ではなく、特定のDOM要素（例：最新のメッセージスレッド）の境界ボックス（Bounding Box）を取得し、その範囲のみをリサイズして送信する11。
セキュリティ・ガバナンスとコンセンサス
アプリケーションを外部（AI）から操作可能にすることは、重大なセキュリティ責任を伴う7。
ポートの保護: デバッグポート（9222）を外部ネットワークに決して公開しないこと。常に localhost または 127.0.0.1 での待受を徹底する14。
ユーザー承認フロー: 破壊的な操作（メッセージの削除、ファイルのアップロード、設定の変更）を実行する前には、MCPクライアント側のUIを通じてユーザーに明示的な承認を求める仕組みを組み込むべきである35。
トークンの分離: 公式APIを利用するツール（Resource）と、CDPを利用するツール（Tool）を同一のMCPサーバー内で適切に使い分け、最小権限の原則（Principle of Least Privilege）を適用する2。
結論と今後の展望
TradingViewをMCP対応させた手法の本質は、CDPという強力なデバッグインターフェースをAIの「感覚器」と「運動器」として再定義したことにある4。このアプローチは、アプリケーションが公式のAPIを提供しているかどうかにかかわらず、あらゆるデジタル資産をAIの制御下に置くことを可能にする9。
Slack、Discord、あるいは自社開発の業務システムであっても、ElectronやChromiumの上で動作している限り、本報告書で提示した「デバッグポートの開放」「内部状態のJavaScript評価」「イベントシミュレーションによる操作」というステップを踏むことで、高度なMCP対応が可能となる5。
今後は、Chrome M144以降で導入される「自動接続（--autoConnect）」機能のように、ブラウザ側が公式にMCPサーバーのリクエストをユーザーダイアログで許可する仕組みが標準化されることで、デバッグフラグを手動で立てる手間も解消されていくと予想される19。開発者は、現在のCDPベースの手法を通じて、将来の完全自律型AIエージェント時代に向けたインフラ構築を今すぐ開始すべきである。
引用文献
Unlocking the TradingView Chart MCP Server: An AI Engineer's Deep Dive - Skywork, 4月 15, 2026にアクセス、 https://skywork.ai/skypage/en/tradingview-chart-mcp-server-ai-engineer/1981654481459277824
MCP 101: Understanding the Model Context Protocol - Itential, 4月 15, 2026にアクセス、 https://www.itential.com/blog/company/itential-mcp/mcp-101-understanding-the-model-context-protocol/
What is the Model Context Protocol (MCP)? A beginner's guide to MCP servers - Ataccama, 4月 15, 2026にアクセス、 https://www.ataccama.com/blog/what-is-mcp
GitHub - tradesdontlie/tradingview-mcp: AI-assisted TradingView chart analysis — connect Claude Code to your TradingView Desktop for personal workflow automation, 4月 15, 2026にアクセス、 https://github.com/tradesdontlie/tradingview-mcp
Electron MCP Server by Halil Ural: An AI Engineer's Guide - Skywork, 4月 15, 2026にアクセス、 https://skywork.ai/skypage/en/electron-mcp-server-ai-engineer-guide/1978380402129498112
Electron MCP Server - LobeHub, 4月 15, 2026にアクセス、 https://lobehub.com/mcp/laststance-electron-mcp-server
What is Model Context Protocol (MCP)? A guide | Google Cloud, 4月 15, 2026にアクセス、 https://cloud.google.com/discover/what-is-model-context-protocol
Model Context Protocol (MCP) Tool Descriptions Are Smelly! Towards Improving AI Agent Efficiency with Augmented MCP Tool Descriptions - arXiv, 4月 15, 2026にアクセス、 https://arxiv.org/html/2602.14878v1
What is the Model Context Protocol (MCP)? - Databricks, 4月 15, 2026にアクセス、 https://www.databricks.com/blog/what-is-model-context-protocol
@daohoangson/chrome-devtools-mcp - NPM, 4月 15, 2026にアクセス、 https://www.npmjs.com/package/@daohoangson/chrome-devtools-mcp
ChromeDevTools/chrome-devtools-mcp - GitHub, 4月 15, 2026にアクセス、 https://github.com/ChromeDevTools/chrome-devtools-mcp
MCP developer guide | Visual Studio Code Extension API, 4月 15, 2026にアクセス、 https://code.visualstudio.com/api/extension-guides/ai/mcp
Chrome DevTools Protocol - GitHub Pages, 4月 15, 2026にアクセス、 https://chromedevtools.github.io/devtools-protocol/
Browser Session and Cookie Extraction Over WebSocket With Chrome DevTools Protocol - shellntel Cybersecurity Blog, 4月 15, 2026にアクセス、 https://blog.shellntel.com/p/into-the-belly-of-the-beast
Slack: Get a list of your channels (excluding DMs, group chats, and ..., 4月 15, 2026にアクセス、 https://gist.github.com/felixrieseberg/fdccbd2d1ab91be42c796564576e5fce
CDP MCP | MCP Servers - LobeHub, 4月 15, 2026にアクセス、 https://lobehub.com/mcp/red-base-cdp-mcp
Web app test automation with `cdt` - Codethink, 4月 15, 2026にアクセス、 https://www.codethink.co.uk/articles/2022/chrome-devtools-tool/
TradingView MCP Bridge | MCP Servers - LobeHub, 4月 15, 2026にアクセス、 https://lobehub.com/zh/mcp/thedailyprofiler-tradingview-mcp
Let your Coding Agent debug your browser session with Chrome DevTools MCP | Blog, 4月 15, 2026にアクセス、 https://developer.chrome.com/blog/chrome-devtools-mcp-debug-your-browser-session
Chrome DevTools MCP, 4月 15, 2026にアクセス、 https://mcpservers.org/servers/benjaminr/chrome-devtools-mcp
Chrome DevTools MCP: Giving AI Agents Real Eyes on Browser Debugging - Addo Zhang, 4月 15, 2026にアクセス、 https://addozhang.medium.com/chrome-devtools-mcp-giving-ai-agents-real-eyes-on-browser-debugging-7f8fe810a55f
LewisWJackson/tradingview-mcp-jackson - GitHub, 4月 15, 2026にアクセス、 https://github.com/LewisWJackson/tradingview-mcp-jackson
TradingView MCP — Enhanced Fork | MC... - LobeHub, 4月 15, 2026にアクセス、 https://lobehub.com/mcp/monkey-dev-vibes-tradingview-mcp
MCP Server for Chrome browser automation via debugging protocol - GitHub, 4月 15, 2026にアクセス、 https://github.com/rainmen-xia/chrome-debug-mcp
tradingview-mcp-jackson/README.md at main · LewisWJackson ..., 4月 15, 2026にアクセス、 https://github.com/LewisWJackson/tradingview-mcp-jackson/blob/main/README.md
tradingview-mcp-jackson/SETUP_GUIDE.md at main - GitHub, 4月 15, 2026にアクセス、 https://github.com/LewisWJackson/tradingview-mcp-jackson/blob/main/SETUP_GUIDE.md
Opening Chrome DevTools Console in Slack - Geoff Storbeck's Blog, 4月 15, 2026にアクセス、 https://www.storbeck.dev/posts/slack-dev-tools
Slack Tweaks - GitHub Gist, 4月 15, 2026にアクセス、 https://gist.github.com/Kenny-MWI/6b1a88ad38b5ffef347527a82becf054?permalink_comment_id=4731104
Select menu element | Slack Developer Docs, 4月 15, 2026にアクセス、 https://docs.slack.dev/reference/block-kit/block-elements/select-menu-element
Slack JavaScript API - GitHub Gist, 4月 15, 2026にアクセス、 https://gist.github.com/Gerst20051/aa8c18e4cf32e42a475c224b0c6d4776
Adjust your sidebar preferences - Slack, 4月 15, 2026にアクセス、 https://slack.com/help/articles/212596808-Adjust-your-sidebar-preferences
Organize your sidebar with custom sections - Slack, 4月 15, 2026にアクセス、 https://slack.com/help/articles/360043207674-Organize-your-sidebar-with-custom-sections
Why CLI Tools Are Beating MCP for AI Agents - Jannik Reinhard, 4月 15, 2026にアクセス、 https://jannikreinhard.com/2026/02/22/why-cli-tools-are-beating-mcp-for-ai-agents/
Security - tradesdontlie/tradingview-mcp - GitHub, 4月 15, 2026にアクセス、 https://github.com/tradesdontlie/tradingview-mcp/security
Security Best Practices - Model Context Protocol, 4月 15, 2026にアクセス、 https://modelcontextprotocol.io/docs/tutorials/security/security_best_practices
GitHub - adolfousier/opencrabs: The self-improving all channels AI agent. Self-healing. Fully autonomous. Single Rust binary., 4月 15, 2026にアクセス、 https://github.com/adolfousier/opencrabs
Your Browser Has a Remote Control — And Nobody Told You - DEV Community, 4月 15, 2026にアクセス、 https://dev.to/timtech4u/your-browser-has-a-remote-control-and-nobody-told-you-5e97
