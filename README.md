# MCP Output Budget

[日本語](README.ja.md) · Node.js 22+ · ESM · MIT · Zero dependencies

Keep large search results out of an MCP client's context. Use `clipText` for a preview or `compactToolResult` to return a complete JSON value as text. If that value is too large, the caller gets a small error with size measurements so it can narrow the query.

## Try it locally

No MCP server, model, API key or npm install required. Distributed as source on GitHub.

```sh
git clone https://github.com/poppyshopping-poppy/mcp-output-budget.git
cd mcp-output-budget
node examples/basic.mjs
node --test
```

From a module in the repository root:

```js
import { clipText, compactToolResult, measureText } from "./src/index.mjs";

console.log(measureText("MCP日本語"));
// { chars: 6, bytes: 12, estimatedTokens: 6 }

const preview = clipText("検索結果 ".repeat(100), {
  maxChars: 80, maxBytes: 120, maxEstimatedTokens: 50,
});
console.log(preview.truncated, preview.estimatedTokens); // true 50

const result = compactToolResult({ rows: ["日".repeat(2500)] });
console.log(result.isError); // true
console.log(JSON.parse(result.content[0].text).original_chars); // 2513
```

## API

| Function | Return value |
| --- | --- |
| `measureText(value)` | `{ chars, bytes, estimatedTokens }` for `String(value)`. |
| `fitsTextBudget(value, budget = OUTPUT_BUDGET)` | Measurements plus `fits`. All three limits are inclusive. |
| `clipText(value, budget = CONTEXT_BUDGET)` | Measurements of the returned text plus `text` and `truncated`. Keeps the longest prefix that fits with the truncation notice. Returns an empty string if even the notice cannot fit. |
| `compactToolResult(value, isError = false)` | `{ content: [{ type: "text", text }], isError }`. Checks the serialized JSON text against `OUTPUT_BUDGET`. Arrays, null and primitives are wrapped in `{ value }`. Oversize sets `isError` to true. |

| Export | maxChars | maxBytes | maxEstimatedTokens |
| --- | ---: | ---: | ---: |
| OUTPUT_BUDGET | 12000 | 30000 | 3000 |
| CONTEXT_BUDGET | 8000 | 24000 | 2400 |

Custom budgets must provide all three non-negative safe integers. For example, use `{ ...OUTPUT_BUDGET, maxBytes: 4096 }`. Invalid limits throw `RangeError`.

## Limits and integration

- The estimate is `ceil(ASCII code points / 4 + non-ASCII code points × 1.5)`. Actual token counts vary by tokenizer and content. Use a model-specific tokenizer for strict token limits.
- Characters are Unicode code points. A cut can separate combining marks or emoji sequences. Bytes are measured in UTF-8.
- Use plain JSON data. Normal `JSON.stringify` rules apply, including omitted undefined properties. Circular data and BigInt can throw. This helper is for text-only tools without a required structured output schema. It does not count the JSON-RPC envelope or transport escaping.
- The whole input is processed in memory. Limit input sizes upstream and paginate large queries. The helper does not sanitize secrets or validate untrusted data.

## Maintenance

Bug reports with small synthetic examples are welcome. Please omit credentials and private logs. Individual integration support and feature requests are best effort. See [LICENSE](LICENSE).
