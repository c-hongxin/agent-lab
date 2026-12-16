# （自拟标题）

> 个人技术笔记。用自己的话写；禁止公司真实文案、用户数据、内部 URL、密钥。  
> 对照提纲：附录 Week 7～10「技术笔记」；相关概念见理解自测 10 题。

## 1. 背景（3～5 句）

- 为什么做 agent-lab：中后台和工程化已熟，要补 Agent 协议、流式 UI, Tool Calling, HITL；选题用通知 / locale 域的脱敏训练，不接业务仓。
- 交付物一句话（Demo A→B→C + 阶段 4）：流式 Chat + tool → HITL / 预览卡 → 通知文案工作台 → eval + MCP 小实验 + 文档收尾。
- 本文边界（只谈通用方法 / 本仓）：只写 agent-lab 里验证过的做法，不写内部 trigger / 真文案。

## 2. 消息流 ≠ 列表页（Demo A）

- `parts` / tool 状态机，我怎么理解：一条 assistant 消息里可以有文本 part 和多个 tool part；tool 会经历 input-streaming → input-available → output-available / output-error。
- 半截 tool args 怎么渲染：流式到达就更新 UI（一边返回一边渲染），按 part 状态画 ToolCallCard，不等整段 content 齐了再画。
- Stop：`stop()` 与 `abortSignal` 分别干什么；UI「已停止」本仓靠什么：stop() 是前端中止这次请求；abortSignal: req.signal 让服务端 streamText 跟着停。本仓用本地 stopped 为 true 时显示 Generation stopped，发新消息再清掉。

**收获句：** Agent UI 是 part / tool 状态机，不是一次请求拿全量 list 再渲染。

## 3. 写操作必须 HITL（Demo B / C）

- 本仓 HITL 怎么做（无 `execute` → …）：写 tool 不挂服务端 execute，停在 input-available，确认卡批准后走 addToolOutput，拒绝走 output-error，且 prompt 要求勿重试。已有草稿后再发布，无论批准还是拒绝 `publishCopy`，下一步都是 `stop`，没有第二次调用。
- 哪些可读自动、哪些必须人批：自动——listTriggerTypes/getCopySchema/validateFields/previewNotification/exportLocaleSnippet；人批——publishCopy/sendTestEmail
- HITL 和权限的区别：HITL 是人确认这一下；权限是服务端按角色决定能不能调、能不能发到某环境。人批了后端仍要鉴权。密钥只放 .env.local + Route Handler，不进浏览器。

**收获句：** 有副作用的写路径必须人审；人审不能代替鉴权

## 4. Chat tool vs MCP（阶段 4）

- Chat tool 适合：贴本应用的业务链路（校验、导出、发布），挂在 Route Handler。
- MCP 适合（本仓例子）：跨应用复用的只读能力包；本仓 /mcp-lab 的 list_demo_triggers 只读 fixtures。
- 写路径放哪、为什么：仍放 Chat tools + HITL；不把发布迁到 MCP，避免可复用通道上直接写业务。

**收获句：** MCP 先挂只读；业务写路径留在应用内 tool。

## 5. Eval 与回归（可选）

- 本仓怎么跑（cases / 命令 / 看哪些数）：evals/cases.jsonc（20+）+ pnpm eval；看工具选对率、校验通过率、平均步数、失败分布。
- 改 prompt 或 schema 后怎么回归：用同一批 case 再跑一遍，对比数字，不靠手测两句。
- 我读数字时注意到的局限：改【没有草稿就不发布】之后，连续两遍 `pnpm eval` 都是工具选择 18/20、校验 8/9。`tc-06` 稳定为 `tool_miss`，模型不调工具，并说还没有草稿。另一道失败在 `mf-04` 和 `mf-05` 之间互换，都是只调用 `getCopySchema`，因此同时记 `tool_miss`、`validate_mismatch`、`missing_mismatch`。加上「已给字段必须校验、查完 schema 不能停」之后，这一遍是工具选择 19/20、校验 9/9、平均步数 3.1，失败只剩 `tc-06` 的 `tool_miss`。`mf-04` 和 `mf-05` 都过了。
- 检索观测：`/kb` 用 `onStepFinish` 看每一步的问句、hits 和 token。同一步搜两遍时，提示词改成 exactly once 后再问同样两句，hits 仍是 1 和 0，第一步输出 token 会少一截。
- 工作台观测：`/workbench` 用 `onStepFinish` 看工具名、校验的 `ok` / `missing` 和 token。缺 `reject_reason` 时校验返回 `ok=false`，下一步直接 `stop`，不会预览或导出。`[workbench request]` 是各步 token 相加，最后一步的 input 不能当成整次用量。只给公告标题时，同一步调用 `getCopySchema` 和 `validateFields`，第一次 `missing` 是 `announcement_title,announcement_summary`。下一步再校验，`ok=false`，`missing` 只剩 `announcement_summary`，然后 `stop`，不会预览或导出。

**收获句：** 评测是固定考题 + 可对比数字；该配置必须回归。

## 6. 若接真实运营后台会改的 3 处（必写）

1.正式发布不直连生产：Agent 只做查类型 → 校验 → 起草 → 预览 → 导出；上线走原审核，或 HITL 后只建待审工单。2.试发加严：sendTestEmail 收件人限本人或白名单；批准卡展示 trigger、文案摘要、环境（测 / 预发 / 生产）。
3.tool 白名单 + 鉴权：不挂批量改生产 locale、未隔离真邮件网关、任意 HTTP/Shell；确定性校验走本地 Zod，创作才交给模型。

## 7. 未做 / 下次加深（2～3 条）

- 工作台会话：刷新还在（地址栏 `?session=`）。消息写在 `temp/workbench-sessions.json`，`next dev` 重启也还在；删掉文件或换 `?session=` 就是空对话。主聊天和 `/hitl` 仍不持久化。
- 有多步审批需求时再看 LangGraph
- tc-06：先留着。没有上文时模型不调用 `publishCopy`，并说明还没有草稿。确认卡不会出现，考卷仍记 `tool_miss`。
- Generative UI：模型只交结构化数据，版式由组件决定。previewNotification 的 execute 返回 trigger_type_code, title, content, cta_text, locale。MessageItem 看到 tool-previewNotification 且状态是 output-available 时，把 part.output 交给 NotificationPreviewCard。Markdown 做不到固定的标题、正文、按钮三格，模型一改措辞，版式就散。协议的版本就是这份字段清单：要加字段，同时改 tool 的返回值和 NotificationPreviewCardProps。旧消息里没有新字段时，卡片用默认值，例如 cta_text 缺了就显示 View details。
- Eval：考卷固定，提示词和 schema 变了就再跑同一批题。pnpm eval 读 evals/cases.jsonc，用 evals/run.ts 打分。系统提示词只在 workbench-system.ts，页面和评测一起变。改 Zod 字段名也要再跑：mf-04 仍要求 missing 里有 announcement_summary，字段改名而考卷没改，这题会变成 missing_mismatch。对比的是同一份卷子上的四项数字，不是重新手测两句。
- MCP：工作台的 tool 写在本仓库里，由 Route Handler 直接调用。MCP 是另一个进程里的工具包，本仓用 stdio 拉起 mcp/demo-triggers-server.ts，只暴露只读的 list_demo_triggers。/api/mcp-lab 用 createMCPClient 拿到工具再交给 streamText。/workbench 不走这套路。发布和试发仍是 Chat tool 加 HITL，不放进 MCP，避免一条可复用通道写业务。

## 8. 备忘（可选，对照自测）

- 中后台经验 → tool 设计的映射（权限 / 枚举 / 二次确认 / 错误态）：权限 → 可调 tool 白名单；状态枚举 → Zod 固定入参；二次确认 → HITL；错误提示 → output-error / missing-errors / UI 错误态。
- 表单·审核流 vs Agent 怎么分工：稳定枚举、固定校验与正式发布走表单 / 审核流；灵活起草、解释、填草稿走 Agent。
