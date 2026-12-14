import { clipText, compactToolResult, measureText } from "../src/index.mjs";

console.log(measureText("MCP日本語"));
const preview = clipText("検索結果 ".repeat(100), {
  maxChars: 80,
  maxBytes: 120,
  maxEstimatedTokens: 50,
});
console.log(preview);

// Use the result directly as a text-only MCP tool response.
const result = compactToolResult({ rows: ["hello", "こんにちは"] });
console.log(result);

// Oversized JSON produces an error, never a partial JSON document.
const oversized = compactToolResult({ rows: ["日".repeat(2500)] });
console.log(JSON.parse(oversized.content[0].text));
