import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  type UIMessage,
} from "ai";

import { resolveModel } from "@/lib/ai/resolve-model";
import { searchKnowledge } from "@/lib/tools/kb-tools";

export const maxDuration = 30;

// 检索练习单独走这条路由。工作台的 tools 和提示词留给 pnpm eval。
export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: resolveModel(),
    messages: await convertToModelMessages(messages),
    // 服务端 execute 的 tool 会在这一次请求里多轮跑完：先检索，再回答。
    stopWhen: stepCountIs(5),
    tools: {
      searchKnowledge,
    },
    system:
      "You answer questions about the demo notification knowledge base. " +
      "Before answering, call searchKnowledge with user's question. " +
      "Answer only with facts that appear in the returned excerpts, and name the source file. " +
      "If hits is empty, say the knowledge base does not contain that fact. " +
      "Do not guess a number, owner, or address that was not in the excerpts. " +
      "Answer in English.",
    abortSignal: req.signal,
    // 每一步结束打一行：结束原因、检索问句、命中篇数、这一步的 token。
    onStepFinish({ toolCalls, toolResults, usage, finishReason }) {
      console.log("[kb step]", finishReason, {
        calls: toolCalls.map((call) => call.input),
        hits: toolResults.map((result) => {
          const output = result.output as { hits?: unknown[] };
          return Array.isArray(output?.hits) ? output.hits.length : 0;
        }),
        usage,
      });
    },
    temperature: 0,
  });

  return result.toUIMessageStreamResponse();
}
