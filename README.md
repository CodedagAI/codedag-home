<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs-website/public/brand/codedag-mark-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./docs-website/public/brand/codedag-mark-light.svg" />
    <img src="./docs-website/public/brand/codedag-mark-light.svg" alt="CodeDAG" width="48" height="48" />
  </picture>
  <h1>CodeDAG</h1>
  <p><strong>The orchestration engine for coding agents.</strong></p>
  <p>Declare a batch of development tasks and their dependencies in a workflow. CodeDAG schedules a fresh agent session and an isolated Git branch locally for each task, then merges the results automatically into an integration branch.</p>
  <p>
    <a href="#install">Install</a> ·
    <a href="https://codedag.com">Website</a> ·
    <a href="https://codedag.com/docs">Docs</a> ·
    <a href="https://github.com/CodedagAI/codedag-plugin-marketplace">Plugin marketplace</a> ·
    <a href="https://github.com/CodedagAI/codedag-home/discussions">Discussions</a> ·
    English ·
    <a href="./README.zh.md">简体中文</a> ·
    <a href="./README.ja.md">日本語</a>
  </p>
  <p>CodeDAG is currently in invite-only beta. <a href="https://codedag.com/waitlist?source=github-readme">Join the waitlist</a> to request an invite—you can <a href="#install">install the CLI</a> while you wait.</p>
</div>

https://github.com/user-attachments/assets/8baf5468-5066-42b0-812a-2ea19e907ddd

*90-second demo: Claude Code and Codex running 25 tasks across 5 parallel workstreams overnight.*

## Why CodeDAG

Used directly, Claude Code and Codex move one turn at a time. Run several tasks in parallel, and switching sessions, tracking dependencies, and merging branches all fall on you—step away, and every session stops and waits. Hand complex work to a main agent dispatching subagents, and as steps add up the plan drifts, the run is hard to steer mid-flight, and you can't rerun it the same way.

CodeDAG separates driving the workflow from writing the code:

- **Deterministic DAG scheduling:** Execution order lives in the workflow file, not in a model's memory. No matter how many tasks you have, the plan stays on track—you can validate the workflow, version it in Git, and run it again.
- **Native sessions, steerable anytime:** Every task runs in its own native Claude Code or Codex session, and you can mix agents across tasks (such as Claude building and Codex reviewing). Attach to any session mid-run to course-correct, or pause, kill, and recover a task—it resumes in the same session.
- **Isolated branches, automatic merging:** Each task works on its own branch, upstream results merge into downstream branches automatically (with conflicts handed to an agent first), and everything lands on an integration branch. CodeDAG doesn't modify your main branch or push to your remote.
- **Local execution via official CLIs:** Your repository code, run logs, and sessions stay on your machine. CodeDAG launches the official Claude Code and Codex CLIs you already have installed—without reading account credentials or proxying requests.

## See it in action

### 1. Define a workflow

With the CodeDAG Guide plugin installed, describe what you want in plain language to Claude Code or Codex, and the agent splits the work into tasks, drafts the workflow for your review, and submits it once you confirm. When you want tighter control, you can write the YAML by hand.

For example, to add search to a small notes app, tell your agent:

> Use CodeDAG to implement the search feature from GitHub Issue #42. Write the spec first and let me review it. Then build the API and the search box in parallel, and finally have Codex review the changes. Show me the workflow before you submit it.

The agent generates (or you write) a workflow file like this:

```yaml
# .codedag/dags/add-search.yaml
tasks:
  - id: 1
    title: Write the spec
    agent: claude
    mode: auto
    autoAccepted: none   # stop here so you can review the spec
    prompt: Read GitHub Issue #42 and the existing code, then write a technical spec for search to docs/spec.md, covering the API, the page, and the tests.

  - id: 2
    title: Build the API
    dependencies: [1]
    agent: claude
    mode: auto
    prompt: Implement the search API described in docs/spec.md, with tests.

  - id: 3
    title: Build the search box
    dependencies: [1]
    agent: claude
    mode: auto
    prompt: Add the search box described in docs/spec.md to the page.

  - id: 4
    title: Review the changes
    dependencies: [2, 3]
    agent: codex
    mode: auto
    prompt: Review the changes against docs/spec.md, fix any problems you find, and make sure npm test passes.
```

That workflow defines the following dependency graph:

```mermaid
flowchart LR
  spec["1. Write the spec<br/>stops for your review"] --> api["2. Build the API"]
  spec --> ui["3. Build the search box"]
  api --> review["4. Review the changes<br/>Codex"]
  ui --> review
  review --> integration(["Integration branch<br/>cdg/add-search/integration"])
```

Under this definition, task 1 stops when it finishes so you can review it (accept it, or send it back with `cdg task review request-changes`). Once accepted, tasks 2 and 3 run in separate workspaces (in parallel when extra Git worktrees or clones are configured; sequentially if only the primary repository is registered). Their results merge automatically into task 4 for Codex to review, and the final changes land on the integration branch.

### 2. Submit and run in the background

In a repository initialized with `cdg init`, validate and submit the workflow, then accept task 1 at the review gate (workflows run in the background, so closing your terminal or chat session won't interrupt them; with the plugin installed, your agent can run these steps for you too):

```sh
cdg dag validate add-search
cdg dag submit add-search
# After reviewing task 1's spec, accept it to start tasks 2 and 3 in parallel
cdg task review accept 1 -w add-search
```

<details>
<summary>See sample run output (submission and parallel status board)</summary>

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
[TZ: +08:00] 2026-11-17 22:12:47

Workflow: .codedag/dags/add-search.yaml
  Phase: 📤 submitted
  Queue Position: 1
  Status: 🟢 in-progress
  Substatus: working
  Integration Workspace: /Users/you/notes
  Integration Branch: cdg/add-search/integration
  Base Commit: 94ec8855d5ad6d285fb911b731313ba33a686a8f

Submitted Tasks (3):
  🟢 [in-progress] [working]  Task 2: Build the API
  🟢 [in-progress] [working]  Task 3: Build the search box
  🔘 [pending]     [blocked]  Task 4: Review the changes

Reviewed Tasks (1):
  ✅ [accepted]  Task 1: Write the spec

Progress: 1/4 tasks completed (25%), 1 reviewed
```

</details>

You can step in at any point while the workflow runs:

- **Watch live:** `cdg dag status add-search --watch` refreshes the status board live, and `cdg dag logs add-search -f` streams logs across tasks.
- **Attach to a session:** `cdg task view 2 -w add-search` drops you into that task's native Claude Code or Codex session to watch progress or redirect the agent directly.
- **Pause and resume:** Pause, kill, and recover a single task or the entire workflow at any time—recovered tasks resume in the same session with context intact.

### 3. Review and land the results

When all tasks finish, their changes merge automatically into `cdg/add-search/integration`, leaving your `main` branch unchanged. If your agent orchestrated the run via the plugin, it also summarizes what each task did and where the results live.

From there, verify and land the work on your own terms:

- **Inspect diffs and run tests:** Check the combined diff and run tests on the integration branch, or inspect each task's own branch and commit (titled after the task) individually.
- **Merge or open a pull request your way:** Merge locally into `main`, or cut a new branch from the integration branch, push it, and open a pull request.
- **Keep part of the run, or redo selected tasks:** If you don't want everything as is, merge only specific task branches, or rerun just a few tasks without starting over.

<details>
<summary>See sample commit graph on the integration branch</summary>

```console
$ git log --oneline --graph cdg/add-search/integration
* 7c4d91a Review the changes
*   e4b118a Merge task 3 into cdg/add-search/t4-review-the-changes
|\
| * 8cc9a7e Build the search box
* | df98eec Build the API
|/
* 6e986be Write the spec
* 94ec885 Notes app
```

</details>

To write and run a workflow by hand, follow the [quickstart](https://codedag.com/docs/get-started/quickstart). To have your agent orchestrate for you, see [Let Your Agent Orchestrate](https://codedag.com/docs/get-started/let-your-agent-orchestrate) and the [CodeDAG plugin marketplace](https://github.com/CodedagAI/codedag-plugin-marketplace).

## What it's good for

| Scenario | How CodeDAG helps |
|---|---|
| **Several pieces of work at once** | Multiple unrelated issues—or modules split from one plan—run in parallel on isolated branches (each with as many steps as needed) and merge automatically when done |
| **Long-running, complex work** | Break a multi-week feature (such as multi-tenancy) into a dozen or more tasks across planning, module implementation, migrations, tests, and review—each in a fresh session without context bloat, pausing only at your review gates |
| **Unattended overnight runs** | Large migrations or sequential refactors keep advancing by dependency after you walk away, ready to inspect on the integration branch the next morning |
| **Automated code review** | Different agents or models (such as Claude Code and Codex) review the same changes independently, then a downstream task synthesizes their findings and fixes what holds up |
| **Your existing process, end to end** | Turn the skills, commands, and scripts you already rely on into chained tasks—from planning and implementation to review and pre-release checks—and rerun the same pipeline every time |

**When not to use it:** For a few-line fix, or exploratory work where every step depends on a human call, working directly in Claude Code or Codex is faster. Sort out the direction interactively, then hand the part that can run straight through to CodeDAG.

See the [CodeDAG plugin marketplace](https://github.com/CodedagAI/codedag-plugin-marketplace#what-you-can-ask-for) for copy-paste prompts for each scenario, and [When to Use CodeDAG](https://codedag.com/docs/introduction/when-to-use) for a point-by-point comparison with subagents, scripted loops, and Claude Code Dynamic Workflow.

## Install

Signing in currently requires an invite, and you need to be signed in before initializing a repository or submitting workflows. [Join the waitlist](https://codedag.com/waitlist?source=github-readme) first—invites go out by email in batches.

### Prerequisites

- **Operating system:** macOS (Apple silicon or Intel) or Linux (x64 or arm64, glibc 2.28 or later; musl-based distributions such as Alpine aren't supported). Windows isn't supported yet.
- **Desktop browser:** Sign-in must be completed in a desktop browser on the same machine; remote SSH servers and containers aren't supported yet (support is planned).
- **Git.**
- **Claude Code or Codex:** At least one installed and signed in.

### Let your agent install it

Paste this prompt into Claude Code, Codex, or any agent that can run shell commands, and let it check your environment and handle installation for you (or skip ahead and install manually below):

```text
Follow the "Install" section of https://raw.githubusercontent.com/CodedagAI/codedag-home/main/README.md to install the CodeDAG CLI on this machine: verify each item under "Prerequisites", pick the right option under "Manual CLI installation" for this environment, then follow "Sign in and get started" to check the version and ask whether I already have an invite before continuing with sign-in and plugin installation. Stop only when you need my input or a decision; handle everything else on your own, and report the outcome and next steps when done.
```

### Manual CLI installation

Skip this step if you had your agent install it. Choose one of the three methods below: Homebrew is recommended, npm also works, and Linux users can download the binary directly.

**Option 1: Homebrew** (recommended, macOS / Linux):

```sh
brew install codedagai/tap/codedag
```

**Option 2: npm** (macOS / Linux):

```sh
npm install -g codedag
```

<details>
<summary>Option 3: Direct download (Linux)</summary>

For Linux x64 (for arm64, replace `linux-x64` with `linux-arm64`), download the archive and `SHA256SUMS`, then verify the checksum:

```sh
cd "$(mktemp -d)"
curl -fLO https://github.com/CodedagAI/codedag-home/releases/latest/download/codedag-linux-x64.tar.gz
curl -fLO https://github.com/CodedagAI/codedag-home/releases/latest/download/SHA256SUMS
sha256sum -c SHA256SUMS --ignore-missing
```

Once verified, extract and install:

```sh
tar -xzf codedag-linux-x64.tar.gz
sudo install -m 755 codedag /usr/local/bin/codedag
sudo ln -sf /usr/local/bin/codedag /usr/local/bin/cdg
```

You can also place `codedag` in any directory on your `PATH` with a `cdg` symlink alongside it. Direct downloads aren't available for macOS yet (not yet notarized by Apple); use Homebrew or npm instead.

</details>

### Sign in and get started

Installation provides both `cdg` and `codedag` (using `cdg` below). Verify the version, sign in, and install the orchestration plugin (recommended):

```sh
cdg --version
cdg auth login       # Opens your browser to sign in (Google accounts only for now; creates an account on first sign-in)
cdg plugin install   # Optional, recommended: sets up the orchestration plugin for your installed Claude Code / Codex CLIs
```

Next, follow the [quickstart](https://codedag.com/docs/get-started/quickstart) to run your first workflow, or read [Let Your Agent Orchestrate](https://codedag.com/docs/get-started/let-your-agent-orchestrate). For upgrading and uninstalling, see [Installation and Sign-In](https://codedag.com/docs/get-started/installation#upgrade).

## Privacy and pricing

- **Code and logs stay local:** CodeDAG runs on your machine. Your repository code, run logs, and agent sessions aren't uploaded; Claude Code and Codex talk directly to their respective model providers, with no traffic passing through CodeDAG.
- **Runs official CLIs directly, without touching credentials:** Every task runs through the official `claude` or `codex` binary installed on your machine, just as when you launch them yourself—CodeDAG doesn't read or reuse OAuth tokens, proxy or rewrite requests, or bypass official clients.
- **Credits per task, not per token:** Model usage stays on your existing agent subscriptions. CodeDAG deducts 1 credit per task when a workflow starts running; however long a task takes, whether you pause and resume it, or request changes or a rework during review, no extra credits are deducted. Invited accounts receive free credits during the beta—see [pricing](https://codedag.com/pricing).
- **Workflow files uploaded only to calculate credits:** When you submit a workflow and when it starts running, the CLI uploads the workflow file (including its prompts) to calculate credits; CodeDAG discards it right afterward and keeps only a checksum. Keep sensitive material in a local file and reference its path in the prompt so only the path is sent. See the [privacy policy](https://codedag.com/privacy).

## Feedback

[Open an issue](https://github.com/CodedagAI/codedag-home/issues/new/choose) to report a bug, suggest a feature, or flag a problem with the documentation or codedag.com. Before opening one, check [Troubleshooting](https://codedag.com/docs/troubleshooting/troubleshooting). For general usage questions and open-ended discussions, visit [GitHub Discussions](https://github.com/CodedagAI/codedag-home/discussions).

Issues and discussions are public. Don't paste API keys, tokens, or private code, and review logs or workflow files before sharing them. For matters you can't discuss publicly or other inquiries, email hi@codedag.com. To report a security vulnerability, see [SECURITY.md](./SECURITY.md).

## About this repository

> [!NOTE]
> This is CodeDAG's official public repository on GitHub, bringing together user-facing public resources and feedback. It currently hosts the source code for the [codedag.com](https://codedag.com) website and documentation, serves as the single issue tracker for the CLI, docs, and website, and publishes CodeDAG CLI executables under [Releases](https://github.com/CodedagAI/codedag-home/releases). The CodeDAG CLI itself isn't developed in this repository; it is proprietary software, and its source code isn't public.

## License

The documentation, policies, and other content under `docs-website/content/` are licensed under [CC BY 4.0](./LICENSE); the rest of this repository, including the website's code, is licensed under the [MIT License](./LICENSE-CODE). Neither license covers the CodeDAG CLI executables in Releases, which are licensed under the [Terms of Service](https://codedag.com/terms#intellectual-property). The CodeDAG name and logo are also excluded from both licenses. Third-party files, such as the fonts under `docs-website/public/fonts/`, keep their own licenses.
