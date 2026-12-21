<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs-website/public/brand/codedag-mark-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./docs-website/public/brand/codedag-mark-light.svg" />
    <img src="./docs-website/public/brand/codedag-mark-light.svg" alt="CodeDAG" width="48" height="48" />
  </picture>
  <h1>CodeDAG</h1>
  <p><strong>编程 Agent 的编排引擎。</strong></p>
  <p>把一批开发任务和依赖写进工作流，在本地为每个任务调度全新的 Agent 会话与独立 Git 分支，结果自动合并到一条集成分支。</p>
  <p>
    <a href="#安装">安装</a> ·
    <a href="https://codedag.com/zh">官网</a> ·
    <a href="https://codedag.com/zh/docs">文档</a> ·
    <a href="https://github.com/CodedagAI/codedag-plugin-marketplace/blob/main/README.zh.md">插件市场</a> ·
    <a href="https://github.com/CodedagAI/codedag-home/discussions">讨论区</a> ·
    <a href="./README.md">English</a> ·
    简体中文 ·
    <a href="./README.ja.md">日本語</a>
  </p>
  <p>当前处于邀请制内测阶段，欢迎<a href="https://codedag.com/zh/waitlist?source=github-readme">加入 Waitlist</a> 申请邀请，等待期间即可提前<a href="#安装">安装 CLI</a>。</p>
</div>

https://github.com/user-attachments/assets/03394f2a-3e71-4fb9-8e34-27376820850a

*90 秒演示：CodeDAG 在本地编排 Claude Code 与 Codex 跨夜并行推进 25 项任务并自动合流。*

## 为什么用 CodeDAG

直接用 Claude Code 或 Codex 时，工作是一轮一轮推进的；并行做几个任务，切会话、记依赖、合分支全压在你身上——你一离开，所有会话就都停着等你。而把复杂任务交给主 Agent 派子 Agent，步骤一多又容易偏离计划、过程难以介入，也无法按原样重跑。

CodeDAG 把“推进流程”和“写代码”彻底分开：

- **确定性 DAG 调度：** 先后顺序写在工作流文件里，不由模型凭记忆决定。任务再多也不走样，可校验、可纳入仓库管理、可反复运行。
- **原生会话，随时接手：** 每个任务运行在独立的 Claude Code 或 Codex 原生会话中，支持跨宿主混编（如 Claude 实现、Codex 审查）。运行中随时接入会话直接纠偏，随时暂停、中断并在原会话恢复。
- **独立分支，自动合流：** 每个任务一条独立分支，上游成果自动合并进下游（冲突先交由 Agent 解决），最终汇入集成分支；CodeDAG 不改动你的主分支，也不主动推送到远程。
- **本地运行，直调官方 CLI：** 仓库代码、日志与会话全部留在本地；直接启动本机已安装的官方 Claude Code / Codex 原生程序，不读取账号凭证，也不中转请求。

## 看一个完整例子

### 1. 定义工作流

装上 CodeDAG Guide 插件后，直接用自然语言对 Claude Code 或 Codex 说清目标，它就会替你拆解任务、生成工作流，确认后帮你提交；如果想更精确地控制，也完全可以直接手写 YAML。

例如，给一个小型笔记应用加上搜索功能，直接对 Agent 说：

> 用 CodeDAG 实现 GitHub Issue #42 里的搜索功能。先写规格，写完让我审核；然后并行实现 API 和搜索框，最后让 Codex 审查改动。提交之前先把工作流给我看。

它会生成（或由你手写）下面这份工作流文件：

```yaml
# .codedag/dags/add-search.yaml
tasks:
  - id: 1
    title: 写规格
    agent: claude
    mode: auto
    autoAccepted: none   # 在这里停下，等你审核规格
    prompt: 读 GitHub Issue #42 和现有代码，把搜索功能的技术规格写到 docs/spec.md，包括 API、页面和测试。

  - id: 2
    title: 实现 API
    dependencies: [1]
    agent: claude
    mode: auto
    prompt: 按 docs/spec.md 实现搜索 API，并写好测试。

  - id: 3
    title: 实现搜索框
    dependencies: [1]
    agent: claude
    mode: auto
    prompt: 按 docs/spec.md 在页面上加上搜索框。

  - id: 4
    title: 审查改动
    dependencies: [2, 3]
    agent: codex
    mode: auto
    prompt: 对照 docs/spec.md 审查这些改动，修掉发现的问题，并确认 npm test 通过。
```

这份工作流对应的依赖关系如下：

```mermaid
flowchart LR
  spec["1. 写规格<br/>停下等你审核"] --> api["2. 实现 API"]
  spec --> ui["3. 实现搜索框"]
  api --> review["4. 审查改动<br/>Codex"]
  ui --> review
  review --> integration(["集成分支<br/>cdg/add-search/integration"])
```

按这份定义，任务 1 完成后会停下等你审核（可接受，或用 `cdg task review request-changes` 退回修改）；放行后，任务 2 与任务 3 会在各自工作区并行推进（配置额外的 Git worktree 或 clone 时并行，只有主仓库时自动串行），成果自动合并进任务 4 由 Codex 审查，最后汇入集成分支。

### 2. 提交并在后台运行

在已用 `cdg init` 初始化的仓库中校验、提交并放行审核（工作流在后台运行，关闭终端或对话都不受影响；装有插件时，这些步骤也可以由 Agent 代劳）：

```sh
cdg dag validate add-search
cdg dag submit add-search
# 审阅任务 1 产出的规格后放行，任务 2 和任务 3 随即并行启动
cdg task review accept 1 -w add-search
```

<details>
<summary>查看真实运行输出（提交与并行状态看板）</summary>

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
[TZ: +08:00] 2026-11-17 22:30:03

Workflow: .codedag/dags/add-search.yaml
  Phase: 📤 submitted
  Queue Position: 1
  Status: 🟢 in-progress
  Substatus: working
  Integration Workspace: /Users/you/notes
  Integration Branch: cdg/add-search/integration
  Base Commit: 94ec8855d5ad6d285fb911b731313ba33a686a8f

Submitted Tasks (3):
  🟢 [in-progress] [working]  Task 2: 实现 API
  🟢 [in-progress] [working]  Task 3: 实现搜索框
  🔘 [pending]     [blocked]  Task 4: 审查改动

Reviewed Tasks (1):
  ✅ [accepted]  Task 1: 写规格

Progress: 1/4 tasks completed (25%), 1 reviewed
```

</details>

运行期间随时可以介入掌控：

- **实时监控：** `cdg dag status add-search --watch` 刷新状态看板，`cdg dag logs add-search -f` 实时跟踪日志。
- **接入会话：** `cdg task view 2 -w add-search` 直接进入该任务的 Claude Code 或 Codex 会话，查看过程或当场纠正。
- **暂停与恢复：** 单个任务或整个工作流随时可暂停、中断和恢复；恢复后回到原会话继续执行，上下文保留。

### 3. 验收集成分支上的结果

所有任务完成后，改动会自动合并到集成分支 `cdg/add-search/integration`，你的 `main` 分支保持不变（通过插件让 Agent 编排时，它也会在结束后为你汇总每个任务的完成情况与结果位置）。

接下来你可以按自己的节奏验收和落地：

- **看改动、跑测试：** 在集成分支上查看整体 diff 并运行测试；每个任务的改动也各自保留在独立分支和以任务标题命名的提交中，随时可单独核对。
- **按习惯合入或提 PR：** 确认无误后，在本地直接合入 `main`，或基于集成分支切出新分支推送并开 PR。
- **只取部分，或只补做几步：** 不需要全盘收下时，可以只挑选部分任务分支合并，或只补做其中几个任务，不必推倒重跑。

<details>
<summary>查看集成分支的提交历史示例</summary>

```console
$ git log --oneline --graph cdg/add-search/integration
* 7c4d91a 审查改动
*   b8ecc88 Merge task 3 into cdg/add-search/t4-审查改动
|\
| * b12a2bc 实现搜索框
* | 1ecb73a 实现 API
|/
* 2a03f24 写规格
* 94ec885 Notes app
```

</details>

手写工作流入门见[快速开始](https://codedag.com/zh/docs/get-started/quickstart)；交给 Agent 编排见[让 Agent 帮你编排](https://codedag.com/zh/docs/get-started/let-your-agent-orchestrate)与 [CodeDAG 插件市场](https://github.com/CodedagAI/codedag-plugin-marketplace/blob/main/README.zh.md)。

## 适合做什么

| 场景 | CodeDAG 怎么帮上忙 |
|---|---|
| **同时推进几项开发** | 多个互不相关的 issue，或同一方案拆出的几个模块，各自走独立分支并行推进（每项都可拆成多步流程），完成后自动合并 |
| **长时间自动完成复杂任务** | 过去要花几周的大型功能（如多租户支持），拆成方案、模块实现、数据迁移、测试与审查等十几个任务；每步全新会话避免上下文膨胀，只在指定节点停下等你审核 |
| **夜里无人值守地跑** | 大规模迁移或长链重构提交后即可离开，任务按依赖持续推进，次日直接验收集成分支上的结果 |
| **自动审查代码** | 让 Claude Code 与 Codex 等不同 Agent 或模型分别独立审查同一份改动，再汇总意见并修复确实成立的问题 |
| **把已有做法串成完整工作流** | 把平时常用的技能、命令和脚本分别编入任务，串成从方案、实现、审查到发布检查的端到端流程，每次照同一标准复跑 |

**不适合的场景：** 几行就能改完的小修复，或边做边探索方向、每一步都依赖人工决策的工作，直接用 Claude Code 或 Codex 交互更快；理清后再把能连续推进的部分交给 CodeDAG。

每个场景可直接发给 Agent 的提示词示例见 [CodeDAG 插件市场](https://github.com/CodedagAI/codedag-plugin-marketplace/blob/main/README.zh.md#可以让它做什么)；与主 Agent 派子 Agent、脚本循环、Claude Code Dynamic Workflow 等做法的逐项对比见[何时用 CodeDAG](https://codedag.com/zh/docs/introduction/when-to-use)。

## 安装

目前登录需要邀请，初始化仓库和提交工作流均需先登录。请先[加入 Waitlist](https://codedag.com/zh/waitlist?source=github-readme)，邀请将分批通过邮件发出。

### 前置条件

- **操作系统：** macOS（Apple 芯片或 Intel 芯片）或 Linux（x64 / arm64，glibc 2.28 及以上，不支持 Alpine 等 musl 发行版）。暂不支持 Windows。
- **桌面浏览器：** 登录须在同一台电脑的桌面浏览器中完成，SSH 远程服务器和容器暂不支持（已在规划中）。
- **Git。**
- **Claude Code 或 Codex：** 至少安装并登录其一。

### 交给 Agent 安装

把下面这段提示词直接发给 Claude Code、Codex 或其他能运行命令的 Agent，由它按本节说明替你检查环境并安装（也可以跳过这一步，按下方说明手动安装）：

```text
按 https://raw.githubusercontent.com/CodedagAI/codedag-home/main/README.zh.md 的“安装”一节，帮我在这台电脑上安装 CodeDAG CLI：先按“前置条件”逐条确认；再从“手动安装 CLI”中选择适合本机环境的方式安装；最后按“登录并开始使用”检查版本，并询问我是否已收到邀请以继续完成登录及插件安装。只在需要我动手或做决定时停下来问我，其余直接完成，结束后告诉我结果和下一步做法。
```

### 手动安装 CLI

如已交给 Agent 安装，可跳过此步。以下三种方式任选其一：推荐使用 Homebrew，也可用 npm 安装，Linux 下还可直接下载。

**方式一：Homebrew**（推荐，macOS / Linux）：

```sh
brew install codedagai/tap/codedag
```

**方式二：npm**（macOS / Linux）：

```sh
npm install -g codedag
```

<details>
<summary>方式三：直接下载（Linux）</summary>

以 Linux x64 为例（arm64 将 `linux-x64` 替换为 `linux-arm64`），下载压缩包与 `SHA256SUMS` 并校验：

```sh
cd "$(mktemp -d)"
curl -fLO https://github.com/CodedagAI/codedag-home/releases/latest/download/codedag-linux-x64.tar.gz
curl -fLO https://github.com/CodedagAI/codedag-home/releases/latest/download/SHA256SUMS
sha256sum -c SHA256SUMS --ignore-missing
```

校验通过后解压并安装：

```sh
tar -xzf codedag-linux-x64.tar.gz
sudo install -m 755 codedag /usr/local/bin/codedag
sudo ln -sf /usr/local/bin/codedag /usr/local/bin/cdg
```

也可将 `codedag` 放入任意 `PATH` 目录，并创建同目录下的 `cdg` 软链。macOS 暂不提供直接下载（未经过 Apple 公证），请改用 Homebrew 或 npm。

</details>

### 登录并开始使用

安装后提供 `cdg` 和 `codedag` 两个命令（以下使用 `cdg`）。检查版本、登录账号，推荐一并安装编排插件：

```sh
cdg --version
cdg auth login       # 打开浏览器登录（目前仅支持 Google 账号，首次登录自动建号）
cdg plugin install   # 可选，推荐：为已安装的 Claude Code / Codex 安装编排插件
```

接下来可按[快速开始](https://codedag.com/zh/docs/get-started/quickstart)跑通第一个工作流，或阅读[让 Agent 帮你编排](https://codedag.com/zh/docs/get-started/let-your-agent-orchestrate)。升级与卸载见[安装与登录](https://codedag.com/zh/docs/get-started/installation#upgrade)。

## 隐私与费用

- **代码与日志留在本地：** CodeDAG 在本地运行，仓库代码、运行日志和 Agent 会话都不会上传；Claude Code 与 Codex 直接与各自的模型服务商通信，流量不经过 CodeDAG。
- **直接启动官方 CLI，不碰账号凭证：** 每个任务都通过本机已安装的官方 `claude` 或 `codex` 原生程序运行，就像你自己打开它们一样——不读取或复用 OAuth 令牌，不中转或改写请求，也不绕过官方客户端调用接口。
- **按任务计点，不按 token 计费：** 模型用量继续走你已有的 Agent 订阅。CodeDAG 按工作流中的任务数扣点（每个任务 1 点，开始执行时扣除）；无论任务跑多久、暂停后恢复，还是审核时退回修改或重做，都不再额外扣点。内测期间获邀账号享有免费额度，详见[定价](https://codedag.com/zh/pricing)。
- **仅上传工作流文件用于计点：** 提交和开始执行工作流时，CLI 会上传工作流文件（含其中的 prompt）以计算额度，算完即丢弃，仅保留校验值。如有敏感内容，放进本地文件并在 prompt 中写明路径即可，上传的就只是文件路径。详见[隐私政策](https://codedag.com/zh/privacy)。

## 反馈

使用 CodeDAG 遇到问题、有功能建议，或发现文档与 codedag.com 网站的问题，都可以在这里[提交 Issue](https://github.com/CodedagAI/codedag-home/issues/new/choose)。提交前，建议先查阅[故障排除](https://codedag.com/zh/docs/troubleshooting/troubleshooting)。一般使用问答与开放讨论，也可前往 [GitHub Discussions](https://github.com/CodedagAI/codedag-home/discussions)。

Issue 和讨论区都是公开的。请勿粘贴 API 密钥、令牌或私有代码；分享日志与工作流文件前，先检查是否包含敏感信息。不便公开讨论的问题或其他事务，请发送邮件至 hi@codedag.com。安全漏洞请按 [SECURITY.md](./SECURITY.md) 报告。

## 关于本仓库

> [!NOTE]
> 本仓库是 CodeDAG 在 GitHub 上的官方公开仓库，集中承载面向用户的公开内容与反馈：目前托管 [codedag.com](https://codedag.com/zh) 官网与文档源码，统一承接 CLI、文档与网站的问题反馈，并通过 [Releases](https://github.com/CodedagAI/codedag-home/releases) 发布 CodeDAG CLI 可执行文件。CodeDAG CLI 本身不在此仓库开发，为专有软件，源码不公开。

## 许可

`docs-website/content/` 下的文档、政策等内容采用 [CC BY 4.0](./LICENSE) 许可；本仓库其余部分（包括网站代码）采用 [MIT 许可](./LICENSE-CODE)。上述许可均不覆盖 Releases 中的 CodeDAG CLI，它按[服务条款](https://codedag.com/zh/terms#intellectual-property)授权使用；CodeDAG 的名称与标志也不在许可范围内。第三方文件保留各自许可，例如 `docs-website/public/fonts/` 下的字体。
