# agent-lab

前端 Agent 工程练习仓库（与 `web-community-platform` 分离）。

完整学习路线见 **[工程师学习.md](./工程师学习.md)**（按 Demo 拆在 [`docs/learning/`](./docs/learning/)）。

## 当前进度

| 阶段 | 状态 | 说明 |
| --- | --- | --- |
| 0 | 笔记已建 | `notes/phase-0-concepts.md` |
| 1 | **Demo A 完成** | 流式 Chat + Stop + 双 tool + `parts` / ToolCallCard |
| 2 | **Demo B 完成** | HITL + 预览卡 + Retry；主 Chat 已合并；[`/hitl`](http://localhost:3000/hitl) |
| 3 | **Demo C 完成** | `/workbench`、fixtures、copy-schema |
| 4 | **阶段 4 完成** | `pnpm eval`、MCP 实验 [`/mcp-lab`](http://localhost:3000/mcp-lab)、安全小节 |
| 检索 | **已接上** | `/kb`，只根据 `docs/kb` 的假文档回答 |

## 如何启动

```powershell
cd C:\Users\HP\Desktop\agent-lab
copy .env.example .env.local
# 编辑 .env.local，填入 DEEPSEEK_API_KEY（https://platform.deepseek.com）

pnpm install
pnpm dev
```

浏览器打开 <http://localhost:3000>。

环境变量（见 `.env.example`）：

| 变量 | 说明 |
| --- | --- |
| `DEEPSEEK_API_KEY` | 必填；只放在 `.env.local`，勿提交 |
| `DEEPSEEK_MODEL` | 可选，默认 `deepseek-v4-flash` |

Key 只在服务端 Route Handler 使用；浏览器 Network 里不应出现 API Key。

### 试两句

- 「北京天气怎么样？」→ 服务端 `getWeather` + tool 卡片
- 「我屏幕多宽？」→ 客户端 `getViewportSize` + 宽高
- 长回复时点「停止」→ 流中断，并显示已停止提示

### Demo B · HITL / 预览（主 Chat 已合并）

在首页 <http://localhost:3000> 也可直接试：

- 「发布文案：标题是测试，内容是你好」→ `ApprovalCard` 批准 / 拒绝
- 「预览通知：触发类型是 bounty_awarded」→ `NotificationPreviewCard`
- 请求失败时 →「编辑」/「重新生成」

独立练习页仍可用：<http://localhost:3000/hitl>

说明：当前为 AI SDK 5，官方 cookbook 的 `needsApproval` 属 6+；本示例用「tool 无 `execute` + 前端确认后再 `addToolOutput`」做等价 HITL。UI 暂定 Tailwind 自研，不引入 AntD / assistant-ui。

### Demo C · 通知文案工作台

页面：<http://localhost:3000/workbench>

基于 AI SDK 实现通知文案 Agent 工作台：流式对话、Tool Calling、HITL 与 Generative 预览；覆盖「查类型 → 填参数 → 生成文案 → 预览 → 导出」链路。数据均为自造 fixture，Inspired by notification workflows。API Key 仅 `.env.local`。

- 观测：`/api/workbench` 每个 step 在终端打出工具名、`validateFields` 的 `ok` / `missing` 和 token。只给设计名、不给原因时，结果是 `ok=false missing=reject_reason`，下一步 `stop`，没有预览也没有导出。`[workbench request]` 的 `totalUsage` 是各步相加。最后一步的 input 不是整次提问的用量；`cachedInputTokens` 已经包含在 input 里。只给公告标题、不给摘要时，同一步会 `getCopySchema` 并 `validateFields`，第一次 `missing=announcement_title,announcement_summary`；下一步再 `validateFields`，结果是 `ok=false missing=announcement_summary`，然后 `stop`，没有预览也没有导出。

Try: "Write a bounty rejection notice. Design name is Desktop Organizer Box, reason is unclear toolpath. Preview and export locale."

### Phase 4 · MCP 小实验

页面：<http://localhost:3000/mcp-lab>

- stdio MCP server：`mcp/demo-triggers-server.ts`，只读 tool `list_demo_triggers`（读 `fixtures/triggers.jsonc`）
- Route：`/api/mcp-lab`（`createMCPClient` + `mcpClient.tools()` + `streamText`）
- Demo C `/workbench` 仍用仓库内 Chat tools（校验 / 导出 / HITL）；写路径不迁到 MCP
- 对比笔记：[`docs/mcp-notes.md`](./docs/mcp-notes.md)

Try: "What demo trigger types are available?"

### 检索 · 假知识库

页面：<http://localhost:3000/kb>

- 语料：`docs/kb/` 四篇自造制度。`README.md` 不参与检索，因为里面点了故意没写的事实
- 检索：`src/lib/kb/search-docs.ts` 按关键词取全文；没有命中就返回空数组
- Route：`/api/kb` 只挂 `searchKnowledge`。模型只根据取回的段落回答；`hits` 为空就说明知识库里没有
- `/workbench` 的提示词不动，避免带动 `pnpm eval`
- 回归：`pnpm kb-check`。不调模型，只核对三句：静默时段命中 `quiet-hours.md`，`copy-review` 命中 `publish-policy.md`，短信字数为空
- 观测：`/api/kb` 每个 step 会在终端打出检索语句、命中篇数和 token。提示词要求 `searchKnowledge` 只调一次，避免同一步搜两遍

Try: "When can marketing notifications be sent?"

Try: "What is the SMS character limit?"

### 会话是否持久化

工作台 `/workbench` 会把对话写到 `temp/workbench-sessions.json`，刷新后还在（地址栏 `?session=`）。`next dev` 重启也还在。删掉这个文件，或换一个 `?session=`，就是空对话。主聊天和 `/hitl` 仍只活在前端 `useChat` 内存里，刷新即清空。

## 与普通 Chat 的差异

普通「一问一答」聊天往往只渲染一段纯文本。Demo A 不同在：

1. **`parts` 渲染**：同一条 assistant 消息可含文本 part + 多个 tool part，按顺序展示，而不是只读 `content` 字符串。
2. **Tool 有状态**：如 `input-streaming` → `input-available` → `output-available` / `output-error`，UI（`ToolCallCard`）跟着变。
3. **多轮 tool loop**：模型决定调 tool → 服务端 `execute` 或浏览器 `onToolCall` + `addToolOutput` → 结果回灌后再继续生成（可多步，`stopWhen` 限制步数）。
4. **Stop**：流式过程中可 `stop()`，服务端用 `abortSignal` 中止生成。

## 与 B 端列表页的差异

| B 端典型列表页 | Demo A Chat |
| --- | --- |
| 一次 `request` 拿全量 `data.list`，表格一次画完 | UI 由 **消息流** 驱动：SSE / 流式 chunk 陆续到达再更新 |
| 行数据静态、交互是筛选 / 分页 | 交互是发送、Stop、tool 状态变化 |
| 取消请求 ≈ 关掉 loading | Stop 后消息可能半截保留，并有明确「已停止」态 |

一句话：列表页是「请求 → 整包数据 → 渲染」；Chat 是「持续推送的消息 / part 状态机 → 渲染」。

## 目录结构

```text
agent-lab/
  工程师学习.md          # 学习方案索引（按 Demo 拆文件）
  notes/                 # 阶段笔记
  docs/
    learning/            # Demo A / B / C 与阶段 0、4
    architecture.md
    product.md
    mcp-notes.md         # Chat tool vs MCP
  fixtures/              # 自造 trigger（Demo C）
  evals/                 # cases.jsonc + run 脚本（pnpm eval）
  mcp/                   # Phase 4 stdio MCP server
  packages/copy-schema/  # Zod schema（Demo C）
  src/
    app/
      api/chat/          # Demo A/B Route Handler
      api/workbench/     # Demo C
      api/mcp-lab/       # Phase 4 MCP
      workbench/         # Demo C UI
      mcp-lab/           # MCP 实验 UI
    components/
      chat/              # ChatPage / MessageList / ToolCallCard …
      workbench/
      mcp/
    lib/tools/           # 服务端 / 客户端 / workbench tools
```

## 合规

- API Key 仅 `.env.local`，勿提交
- 练习数据均为自造 fixture，Inspired by notification workflows
- 不拷贝公司业务代码与私有文案

## 安全

对照 [OWASP LLM Top 10](https://owasp.org/www-project-top-10-for-large-language-model-applications/)，本仓库用下面几条兜住常见风险：

### 工具白名单

模型只能调用 Route Handler 里显式挂上的 tools，没有任意 HTTP / Shell。

- Demo C `/api/workbench`：`listTriggerTypes`、`getCopySchema`、`validateFields`、`previewNotification`、`exportLocaleSnippet`、`publishCopy`、`sendTestEmail`
- MCP 实验 `/api/mcp-lab`：只暴露只读 `list_demo_triggers`（读 `fixtures/triggers.jsonc`）
- 业务写路径不迁到 MCP；校验 / 导出 / 发布仍走 Chat tools

### 写操作必须 HITL

`publishCopy`、`sendTestEmail` **没有服务端 `execute`**：流停在 `input-available`，前端 `ApprovalCard` 批准后再 `addToolOutput`；拒绝则 `output-error`，且 system prompt 要求勿重试。已有草稿后再发布，批准或拒绝后下一步都是 `stop`，没有第二次 `publishCopy`。演示里也不真发信、不落库。

读操作（列表 / schema / 校验 / 预览 / 导出）可自动执行。

### 密钥不进浏览器

- `DEEPSEEK_API_KEY` 只在 `.env.local`，由服务端 `resolveModel` / Route Handler 使用
- 勿提交 `.env*.local`；陌生人按「如何启动」复制 `.env.example` 即可

### Fixture 脱敏

`fixtures/`、eval cases、示例文案均为自造数据；不放公司 trigger 全文、真实用户、未公开模板。Inspired by notification workflows，不复刻内部项目。

## 参考

- [Demo A 学习清单](./docs/learning/02-demo-a.md)
- [AI SDK 中文](https://ai-sdk.com.cn/)
- [Chatbot Tool Usage](https://ai-sdk.com.cn/docs/ai-sdk-ui/chatbot-tool-usage)

## Eval

Run locally:

```powershell
pnpm eval
```

Latest run (Demo C workbench, 20 cases; English prompts):

| Metric | Result |
| --- | --- |
| Tool choice accuracy | 95.0% (19/20) |
| Validation pass rate | 100% (9/9) |
| Avg steps | 3.1 |
| Failure distribution | tool_miss 1 |

Note: one run after requiring validateFields when any field values are already present. `mf-04` and `mf-05` pass. `tc-06` stays `tool_miss`.
