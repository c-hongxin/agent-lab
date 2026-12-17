import { searchDocs } from "@/lib/kb/search-docs";

// 不调模型。只核对检索函数：命中的文件名，以及故意没写的事实必须是空数组。
function source(query: string): string[] {
  return searchDocs(query).map((hit) => hit.source);
}

function expectSources(query: string, expected: string[]) {
  const actual = source(query);
  const same =
    actual.length === expected.length &&
    actual.every((name, index) => name === expected[index]);
  if (!same) {
    throw new Error(
      `${query}: expected ${JSON.stringify(expected)}, but got ${JSON.stringify(actual)}`,
    );
  }
}

expectSources("静默", ["quiet-hours.md"]);
expectSources("copy-review", ["publish-policy.md"]);
expectSources("短信字数", []);

console.log("kb search checks: 3 passed");
