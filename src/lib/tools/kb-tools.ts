import { tool } from "ai";
import { z } from "zod";
import { searchDocs } from "../kb/search-docs";

// 按问句检索四篇制度正文，原样返回命中。hits 为空表示文档里没有，这里不编答案。
export const searchKnowledge = tool({
  description:
    "Search the demo knowledge base and return matching document excerpts. " +
    "Call this before answering a policy or how to question. " +
    "An empty hits array means the knowledge base does not contain that fact.",
  inputSchema: z.object({
    query: z
      .string()
      .describe(
        "Search words from the user question, e.g. quiet hours or copy-review",
      ),
  }),
  execute: async ({ query }) => {
    const hits = searchDocs(query);
    return { query, hits };
  },
});
