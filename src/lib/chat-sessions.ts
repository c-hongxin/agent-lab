import type { UIMessage } from "ai";
import { join } from "path";

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

// 演示用本地文件。浏览器刷新和 next dev 重启后都还在。
const filePath = join(process.cwd(), "temp", "workbench-sessions.json");

type Store = Record<string, UIMessage[]>;

// 读整张会话表。文件还没有，或内容坏了，就当成空表。
function readStore(): Store {
  try {
    return JSON.parse(readFileSync(filePath, "utf-8")) as Store;
  } catch {
    return {};
  }
}

// 把整张表写回 temp。目录不存在时先建出来。
function writeStore(store: Store) {
  mkdirSync(join(process.cwd(), "temp"), { recursive: true });
  writeFileSync(filePath, JSON.stringify(store));
}

// 按地址栏里的 session id 取出消息。没有这条会话时返回空数组。
export function readSession(id: string): UIMessage[] {
  return readStore()[id] ?? [];
}

// 用这次对话覆盖该 id 的消息，并立即落盘。
export function saveSession(id: string, messages: UIMessage[]) {
  const store = readStore();
  store[id] = messages;
  writeStore(store);
}
