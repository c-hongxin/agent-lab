import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type KbHit = {
  source: string;
  title: string;
  excerpt: string;
};

// README 点了故意缺失的事实，不能当成正文检索。
const SKIP = new Set(["README.md"]);

// 读 docs/kb 里四篇制度正文，返回文件名、标题和全文。README 跳过。
function loadDocs(): { source: string; title: string; body: string }[] {
  const dir = join(process.cwd(), "docs", "kb");
  return readdirSync(dir)
    .filter((name) => name.endsWith(".md") && !SKIP.has(name))
    .sort()
    .map((name) => {
      const body = readFileSync(join(dir, name), "utf8");
      const titleLine = body
        .split(/\r?\n/)
        .find((line) => line.startsWith("# "));
      const title = titleLine ? titleLine.replace(/^#\s+/, "").trim() : name;
      return { source: name, title, body };
    });
}

// 把问句切成词：中文连续成词，英文按非字母切开。单字太容易误命中，丢掉。
function tokens(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9_\u4e00-\u9fff]+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1);
}

// 在四篇正文里找包含任一关键词的文档。命中就返回整篇；一个都没有就返回空数组。
export function searchDocs(query: string): KbHit[] {
  const words = tokens(query);
  if (words.length === 0) return [];

  const hits: KbHit[] = [];
  for (const doc of loadDocs()) {
    const haystack = doc.body.toLowerCase();
    const matched = words.some((word) => haystack.includes(word));
    if (!matched) continue;
    hits.push({
      source: doc.source,
      title: doc.title,
      excerpt: doc.body.trim(),
    });
  }
  return hits;
}
