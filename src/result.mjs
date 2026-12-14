import { fitsTextBudget, OUTPUT_BUDGET } from "./budget.mjs";

export function compactToolResult(value, isError = false) {
  let payload =
    value && typeof value === "object" && !Array.isArray(value) ? value : { value };
  let text = JSON.stringify(payload);
  if (text === undefined) throw new TypeError("Expected a JSON-serializable value");
  const measured = fitsTextBudget(text);
  if (!measured.fits) {
    payload = {
      error: "Result exceeds the MCP output budget. Narrow the query or request fewer items.",
      original_chars: measured.chars,
      original_bytes: measured.bytes,
      original_estimated_tokens: measured.estimatedTokens,
      budget: OUTPUT_BUDGET,
    };
    text = JSON.stringify(payload);
    isError = true;
  }
  return {
    content: [{ type: "text", text }],
    isError,
  };
}
