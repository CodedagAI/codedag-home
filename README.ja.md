<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs-website/public/brand/codedag-mark-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./docs-website/public/brand/codedag-mark-light.svg" />
    <img src="./docs-website/public/brand/codedag-mark-light.svg" alt="CodeDAG" width="48" height="48" />
  </picture>
  <h1>CodeDAG</h1>
  <p><strong>コーディングエージェントのためのオーケストレーションエンジン。</strong></p>
  <p>複数の開発タスクとその依存関係をワークフローに書くと、ローカル環境でタスクごとに新しいエージェントセッションと専用の Git ブランチをスケジュールし、結果を 1 本の統合ブランチへ自動でマージします。</p>
  <p>
    <a href="#インストール">インストール</a> ·
    <a href="https://codedag.com/ja">ウェブサイト</a> ·
    <a href="https://codedag.com/ja/docs">ドキュメント</a> ·
    <a href="https://github.com/CodedagAI/codedag-plugin-marketplace/blob/main/README.ja.md">プラグインマーケットプレイス</a> ·
    <a href="https://github.com/CodedagAI/codedag-home/discussions">ディスカッション</a> ·
    <a href="./README.md">English</a> ·
    <a href="./README.zh.md">简体中文</a> ·
    日本語
  </p>
  <p>現在、招待制ベータ期間中です。<a href="https://codedag.com/ja/waitlist?source=github-readme">ウェイトリストに登録</a>して招待をお申し込みください。お待ちの間に、あらかじめ <a href="#インストール">CLI をインストール</a>しておくことができます。</p>
</div>

https://github.com/user-attachments/assets/8baf5468-5066-42b0-812a-2ea19e907ddd

*90 秒デモ：Claude Code と Codex が 5 本の開発ライン・25 タスクを夜間並列で進めるワークフローの紹介。*

## CodeDAG を使う理由

Claude Code や Codex をそのまま使うと、作業は一往復ずつ進みます。複数のタスクを並列に進めようとすると、セッションの切り替え、依存関係の把握、ブランチのマージまですべて自分の負担になり、席を外せばどのセッションも止まって待ち続けます。一方で、複雑な仕事をメインエージェントからサブエージェントへ振るやり方では、ステップが増えるほど計画がぶれやすく、途中での介入もしにくく、同じ手順での再実行もできません。

CodeDAG は「手順を進める役割」と「コードを書く役割」を切り分けます。

- **決定論的な DAG スケジューリング：** 実行順序はモデルの記憶ではなくワークフローファイルに書かれます。タスクが増えても計画はぶれず、検証も Git 管理も再実行もできます。
- **ネイティブセッションで、いつでも介入：** 各タスクは独立した Claude Code または Codex のネイティブセッションで動き、タスクごとに異なるエージェントを組み合わせられます（例：Claude で実装し、Codex でレビュー）。実行中にセッションへ入って直接指示を出せるほか、一時停止・強制停止しても同じセッションから再開できます。
- **専用ブランチで分離し、自動で合流：** タスクごとに専用ブランチを切り、上流の成果を下流ブランチへ自動でマージし（コンフリクトはまずエージェントに解消を依頼）、最終的に統合ブランチへまとめます。CodeDAG がメインブランチを変更したり、リモートへ自動プッシュしたりすることはありません。
- **ローカル実行・公式 CLI を直接起動：** リポジトリのコード、実行ログ、セッションはすべてローカルにとどまります。手元にインストール済みの公式 Claude Code / Codex CLI をそのまま起動するため、アカウント認証情報の読み取りやリクエストの中継は行いません。

## 動作の例

### 1. ワークフローを定義する

CodeDAG Guide プラグインを入れておけば、Claude Code や Codex に自然言語でゴールを伝えるだけで、作業をタスクに分解してワークフローを作成し、確認後に投入まで進めてくれます。細部まで自分で正確に制御したいときは、そのまま YAML を手で書くこともできます。

たとえば、小さなメモアプリに検索機能を追加する場合、エージェントに次のように頼みます。

> CodeDAG を使って、GitHub Issue #42 の検索機能を実装してください。まず仕様を書いて、私のレビューを待ってください。次に API と検索ボックスを並列で実装し、最後に Codex に変更をレビューさせてください。投入する前にワークフローを見せてください。

エージェントが生成する（または自分で書く）ワークフローファイルは次のようになります。

```yaml
# .codedag/dags/add-search.yaml
tasks:
  - id: 1
    title: 仕様を書く
    agent: claude
    mode: auto
    autoAccepted: none   # ここで止まり、仕様のレビューを待つ
    prompt: GitHub Issue #42 と既存のコードを読み、検索機能の技術仕様を docs/spec.md に書いてください。API、ページ、テストを含めてください。

  - id: 2
    title: APIを実装
    dependencies: [1]
    agent: claude
    mode: auto
    prompt: docs/spec.md に沿って検索 API を実装し、テストも書いてください。

  - id: 3
    title: 検索ボックスを実装
    dependencies: [1]
    agent: claude
    mode: auto
    prompt: docs/spec.md に沿って、ページに検索ボックスを追加してください。

  - id: 4
    title: 変更をレビュー
    dependencies: [2, 3]
    agent: codex
    mode: auto
    prompt: docs/spec.md と照らし合わせて変更をレビューし、見つかった問題を修正して、npm test が通ることを確認してください。
```

このワークフローが定義する依存関係は次のとおりです。

```mermaid
flowchart LR
  spec["1. 仕様を書く<br/>止まってレビューを待つ"] --> api["2. APIを実装"]
  spec --> ui["3. 検索ボックスを実装"]
  api --> review["4. 変更をレビュー<br/>Codex"]
  ui --> review
  review --> integration(["統合ブランチ<br/>cdg/add-search/integration"])
```

この定義では、タスク 1 が終わると一旦止まってレビューを待ちます（承認するか、`cdg task review request-changes` で修正を依頼できます）。承認すると、タスク 2 とタスク 3 がそれぞれのワークスペースで並列に進みます（追加の Git worktree や clone を登録している場合は並列、プライマリリポジトリのみの場合は自動で直列）。その成果は自動でタスク 4 にマージされ、Codex によるレビューを経て統合ブランチにまとまります。

### 2. 投入してバックグラウンドで実行する

`cdg init` で初期化したリポジトリで検証・投入し、レビューを通します（ワークフローはバックグラウンドで動くため、ターミナルやチャットを閉じても止まりません。プラグインを入れている場合は、これらの操作もエージェントに任せられます）。

```sh
cdg dag validate add-search
cdg dag submit add-search
# タスク 1 の仕様を確認して承認すると、タスク 2 とタスク 3 が並列で開始されます
cdg task review accept 1 -w add-search
```

<details>
<summary>実際の実行出力を見る（投入と並列ステータスボード）</summary>

```console
$ cdg dag validate add-search
✔ Validation passed: .codedag/dags/add-search.yaml
$ cdg dag submit add-search
✔ Submitted successfully: .codedag/dags/add-search.yaml

Queue position:
  #1  .codedag/dags/add-search.yaml (now running in background)
```

```console
$ cdg dag status add-search
[TZ: +08:00] 2026-11-17 22:28:01

Workflow: .codedag/dags/add-search.yaml
  Phase: 📤 submitted
  Queue Position: 1
  Status: 🟢 in-progress
  Substatus: working
  Integration Workspace: /Users/you/notes
  Integration Branch: cdg/add-search/integration
  Base Commit: 94ec8855d5ad6d285fb911b731313ba33a686a8f

Submitted Tasks (3):
  🟢 [in-progress] [working]  Task 2: APIを実装
  🟢 [in-progress] [working]  Task 3: 検索ボックスを実装
  🔘 [pending]     [blocked]  Task 4: 変更をレビュー

Reviewed Tasks (1):
  ✅ [accepted]  Task 1: 仕様を書く

Progress: 1/4 tasks completed (25%), 1 reviewed
```

</details>

実行中もいつでも状況を見て介入できます。

- **リアルタイム監視：** `cdg dag status add-search --watch` でステータスボードを更新し続け、`cdg dag logs add-search -f` でログを追えます。
- **セッションに直接入る：** `cdg task view 2 -w add-search` でそのタスクの Claude Code または Codex セッションに入り、作業を確認したりその場で修正を指示したりできます。
- **一時停止と再開：** タスク単位でもワークフロー全体でも、いつでも一時停止・強制停止・復旧ができます。復旧するとコンテキストを保ったまま元のセッションから再開します。

### 3. 統合ブランチの結果を確認する

すべてのタスクが完了すると、変更は統合ブランチ `cdg/add-search/integration` に自動でマージされ、`main` ブランチはそのまま保たれます（プラグイン経由でエージェントに任せた場合は、終了後に各タスクの結果と変更箇所もまとめて報告してくれます）。

あとは自分のペースで確認して取り込むだけです。

- **差分を確認し、テストを実行：** 統合ブランチで全体の差分確認やテスト実行ができます。各タスクの成果は専用ブランチとタスク名を付けたコミットとしても残っているため、ステップ単位でも確認できます。
- **いつもの手順でマージまたはプルリクエストを作成：** 問題なければローカルで `main` にマージするか、統合ブランチから新しいブランチを切ってプッシュし、プルリクエストを作成します。
- **一部だけ取り込む、または一部だけやり直す：** すべてをそのまま取り込む必要はなく、一部のタスクブランチだけを選んでマージしたり、最初からやり直さずに特定のタスクだけを再実行したりできます。

<details>
<summary>統合ブランチのコミット履歴の例を見る</summary>

```console
$ git log --oneline --graph cdg/add-search/integration
* 7c4d91a 変更をレビュー
*   a1fdfe6 Merge task 3 into cdg/add-search/t4-変更をレビュー
|\
| * 62d87b4 検索ボックスを実装
* | 64e4f88 APIを実装
|/
* 6588b81 仕様を書く
* 94ec885 Notes app
```

</details>

ワークフローを手で書いて試すには[クイックスタート](https://codedag.com/ja/docs/get-started/quickstart)、エージェントに任せるには[エージェントにオーケストレーションを任せる](https://codedag.com/ja/docs/get-started/let-your-agent-orchestrate)と [CodeDAG プラグインマーケットプレイス](https://github.com/CodedagAI/codedag-plugin-marketplace/blob/main/README.ja.md)をご覧ください。

## 向いている仕事

| 場面 | CodeDAG がどう役立つか |
|---|---|
| **複数の作業を並行して進める** | 互いに関係のない複数の issue や、1 つの計画から分けた各モジュールを、それぞれ専用ブランチで並列に進め（各項目を複数ステップの工程に分けることも可能）、完了後に自動でマージします |
| **時間のかかる複雑な作業を自動で進める** | 以前なら数週間かかった大きな機能（マルチテナント対応など）を、計画・各モジュールの実装・データ移行・テスト・レビューなど十数個のタスクに分割。毎回新しいセッションで動くためコンテキストが膨れず、指定した箇所だけでレビューを待ちます |
| **夜のあいだに無人で進める** | 大規模な移行や長い直列リファクタリングを投入して席を外せば、依存関係どおりに進み、翌朝には統合ブランチで結果を確認できます |
| **コードを自動でレビューする** | Claude Code と Codex など異なるエージェントやモデルに同じ変更を独立してレビューさせ、後続タスクで指摘をまとめて妥当な問題を修正します |
| **いつもの手順を 1 つのワークフローにまとめる** | 普段使っているスキル、コマンド、スクリプトをそれぞれタスクに組み込んで計画・実装・レビュー・リリース前チェックまでをつなぎ、毎回同じ基準で繰り返し実行できます |

**向いていない作業：** 数行で終わる小さな修正や、進めながら方向を探る作業、1 ステップごとに人の判断が欠かせない作業は、Claude Code や Codex で直接やり取りするほうが速く済みます。方向が固まってから、連続して任せられる部分を CodeDAG に渡してください。

各場面でそのままエージェントに渡せるプロンプト例は [CodeDAG プラグインマーケットプレイス](https://github.com/CodedagAI/codedag-plugin-marketplace/blob/main/README.ja.md#頼めること)に、サブエージェント・スクリプトによるループ・Claude Code Dynamic Workflow などとの項目別比較は [CodeDAG を使う場面](https://codedag.com/ja/docs/introduction/when-to-use)にあります。

## インストール

現在、ログインには招待が必要で、リポジトリの初期化とワークフローの投入にはログインが必要です。まず[ウェイトリストに登録](https://codedag.com/ja/waitlist?source=github-readme)してください。招待はメールで順次お送りします。

### 前提条件

- **OS：** macOS（Apple シリコンまたは Intel）または Linux（x64 / arm64、glibc 2.28 以降。Alpine など musl ベースのディストリビューションには非対応）。Windows にはまだ対応していません。
- **デスクトップブラウザー：** ログインは同じコンピューター上のデスクトップブラウザーで行う必要があります。SSH 接続先のリモートサーバーやコンテナーには現在未対応です（対応を計画中）。
- **Git。**
- **Claude Code または Codex：** 少なくとも一方がインストール済みで、ログインも済んでいる必要があります。

### エージェントにインストールを任せる

次のプロンプトを Claude Code や Codex などコマンドを実行できるエージェントにそのまま渡すと、このセクションの記載に従って環境確認からインストールまで進めてくれます（この手順を飛ばして、下の手順で手動インストールしてもかまいません）。

```text
https://raw.githubusercontent.com/CodedagAI/codedag-home/main/README.ja.md の「インストール」セクションに従って、このコンピューターに CodeDAG CLI をインストールしてください。まず「前提条件」を 1 つずつ確認し、「CLI を手動でインストールする」からこの環境に合う方法を選んでインストールしてください。その後「ログインして使い始める」に沿ってバージョンを確認し、すでに招待を受け取っているかを尋ねたうえで、ログインとプラグインのインストールを進めてください。私自身の操作や判断が必要なときだけ確認を求め、それ以外はそのまま進めて完了し、終わったら結果と次の手順を教えてください。
```

### CLI を手動でインストールする

エージェントにインストールを任せた場合は、この手順を飛ばしてください。次の 3 つの方法からいずれか 1 つを選びます。Homebrew を推奨していますが、npm でもインストールでき、Linux ではバイナリを直接ダウンロードすることもできます。

**方法 1：Homebrew**（推奨、macOS / Linux）：

```sh
brew install codedagai/tap/codedag
```

**方法 2：npm**（macOS / Linux）：

```sh
npm install -g codedag
```

<details>
<summary>方法 3：直接ダウンロード（Linux）</summary>

Linux x64 の場合（arm64 では `linux-x64` を `linux-arm64` に置き換えます）、アーカイブと `SHA256SUMS` をダウンロードしてチェックサムを検証します。

```sh
cd "$(mktemp -d)"
curl -fLO https://github.com/CodedagAI/codedag-home/releases/latest/download/codedag-linux-x64.tar.gz
curl -fLO https://github.com/CodedagAI/codedag-home/releases/latest/download/SHA256SUMS
sha256sum -c SHA256SUMS --ignore-missing
```

検証に成功したら展開してインストールします。

```sh
tar -xzf codedag-linux-x64.tar.gz
sudo install -m 755 codedag /usr/local/bin/codedag
sudo ln -sf /usr/local/bin/codedag /usr/local/bin/cdg
```

`PATH` 上の任意のディレクトリに `codedag` を置き、同じディレクトリに `cdg` のシンボリックリンクを作成してもかまいません。macOS 向けの直接ダウンロードは Apple の公証をまだ受けていないため未提供です。Homebrew または npm をご利用ください。

</details>

### ログインして使い始める

インストールすると `cdg` と `codedag` の 2 つのコマンドが使えるようになります（以下では `cdg` を使用）。バージョンの確認とログインを行い、あわせてオーケストレーション用プラグインもインストールすることをおすすめします。

```sh
cdg --version
cdg auth login       # ブラウザーを開いてログイン（現在 Google アカウントのみ対応、初回ログイン時にアカウント自動作成）
cdg plugin install   # 任意・推奨：インストール済みの Claude Code / Codex にオーケストレーション用プラグインを導入
```

続いて[クイックスタート](https://codedag.com/ja/docs/get-started/quickstart)で最初のワークフローを実行するか、[エージェントにオーケストレーションを任せる](https://codedag.com/ja/docs/get-started/let-your-agent-orchestrate)をご覧ください。アップグレードとアンインストールについては[インストールとログイン](https://codedag.com/ja/docs/get-started/installation#upgrade)を参照してください。

## プライバシーと料金

- **コードとログはローカルにとどまる：** CodeDAG はローカル環境で動作します。リポジトリのコード、実行ログ、エージェントのセッションがアップロードされることはありません。Claude Code と Codex は CodeDAG を経由せず、それぞれのモデル提供元と直接通信します。
- **公式 CLI を直接起動し、アカウント認証情報には触れない：** 各タスクは手元にインストール済みの公式 `claude` または `codex` のネイティブプログラムで実行されます。自分で起動するときと同じ仕組みであり、OAuth トークンの読み取り・再利用、リクエストの中継や書き換え、公式クライアントを迂回した API 呼び出しはいっさい行いません。
- **トークン課金ではなくタスク単位のクレジット消費：** モデルの利用分は契約済みのエージェントサブスクリプションのまま使われます。CodeDAG はワークフロー内のタスク数に応じてクレジットを差し引きます（1 タスク 1 クレジット、ワークフローの実行開始時に差し引き）。実行時間にかかわらず、一時停止からの再開やレビューでの修正依頼・やり直しでも追加で差し引かれることはありません。ベータ期間中、招待されたアカウントには無料クレジットが付与されます。詳しくは[料金](https://codedag.com/ja/pricing)をご覧ください。
- **ワークフローファイルはクレジット計算のためにのみ送信：** ワークフローの投入時と実行開始時に、クレジットを計算するためワークフローファイル（プロンプトを含む）を送信します。ファイルは計算後すぐに破棄され、チェックサムのみが保持されます。機密性の高い内容はローカルファイルに置き、プロンプトでそのパスを参照しておけば、送信されるのはファイルパスだけです。詳しくは[プライバシーポリシー](https://codedag.com/ja/privacy)をご覧ください。

## フィードバック

CodeDAG の不具合、機能提案、ドキュメントや codedag.com ウェブサイトに関する問題は、こちらから [Issue を作成](https://github.com/CodedagAI/codedag-home/issues/new/choose)してお知らせください。報告前に[トラブルシューティング](https://codedag.com/ja/docs/troubleshooting/troubleshooting)をご確認いただくことをおすすめします。一般的な質問や意見交換には [GitHub Discussions](https://github.com/CodedagAI/codedag-home/discussions) もご利用いただけます。

Issue やディスカッションは公開されます。API キー、トークン、非公開のコードは貼り付けないでください。ログやワークフローファイルを共有する前に、機密情報が含まれていないか確認してください。公開の場で話しづらい内容やその他のお問い合わせは、hi@codedag.com までメールでご連絡ください。セキュリティ上の脆弱性の報告については [SECURITY.md](./SECURITY.md) をご覧ください。

## このリポジトリについて

> [!NOTE]
> このリポジトリは GitHub 上の CodeDAG 公式公開リポジトリとして、ユーザー向けの公開情報とフィードバックを集約しています。現在は [codedag.com](https://codedag.com/ja) のウェブサイトとドキュメントのソースコードをホストし、CLI・ドキュメント・ウェブサイトの問題報告をまとめて受け付けるとともに、[Releases](https://github.com/CodedagAI/codedag-home/releases) で CodeDAG CLI の実行ファイルを公開しています。CodeDAG CLI 本体はこのリポジトリでは開発されておらず、プロプライエタリソフトウェアのためソースコードは公開していません。

## ライセンス

`docs-website/content/` 以下のドキュメントやポリシーなどのコンテンツは [CC BY 4.0](./LICENSE)、それ以外の部分（ウェブサイトのコードを含む）は [MIT ライセンス](./LICENSE-CODE)で提供されます。いずれのライセンスも Releases で公開している CodeDAG CLI 実行ファイルには適用されず、CLI は[利用規約](https://codedag.com/ja/terms#intellectual-property)に基づいて利用が許諾されます。CodeDAG の名称とロゴも両ライセンスの対象外です。`docs-website/public/fonts/` 以下のフォントなどのサードパーティのファイルは、それぞれのライセンスに従います。
