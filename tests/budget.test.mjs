import assert from "node:assert/strict";
import { test } from "node:test";
import { clipText, CONTEXT_BUDGET, fitsTextBudget, measureText, OUTPUT_BUDGET, compactToolResult } from "../src/index.mjs";

test("tool results enforce character, byte, and estimated token budgets without duplication", () => {
  const accepted = compactToolResult({ value: "x".repeat(8000) });
  assert.equal(accepted.isError, false);
  assert.equal(Object.hasOwn(accepted, "structuredContent"), false);
  assert.equal(fitsTextBudget(accepted.content[0].text).fits, true);

  const rejected = compactToolResult({ value: "日".repeat(2500) });
  assert.equal(rejected.isError, true);
  assert.match(JSON.parse(rejected.content[0].text).error, /output budget/u);
  assert.ok(JSON.parse(rejected.content[0].text).original_estimated_tokens > 3000);
});

test("context clipping respects the estimated token budget", () => {
  const result = clipText("日本語".repeat(3000), CONTEXT_BUDGET);
  assert.equal(result.truncated, true);
  assert.equal(fitsTextBudget(result.text, CONTEXT_BUDGET).fits, true);
  assert.match(result.text, /output truncated/u);
});

test("counts code points and UTF-8 bytes separately", () => {
  assert.deepEqual(measureText("a日🙂"), { chars: 3, bytes: 8, estimatedTokens: 4 });
  assert.deepEqual(measureText(""), { chars: 0, bytes: 0, estimatedTokens: 0 });
  assert.equal(measureText("e\u0301").chars, 2);
});

test("every ceiling is inclusive and independently enforced", () => {
  const exact = { maxChars: 3, maxBytes: 8, maxEstimatedTokens: 4 };
  assert.ok(fitsTextBudget("a日🙂", exact).fits);
  for (const key of Object.keys(exact)) {
    assert.equal(fitsTextBudget("a日🙂", { ...exact, [key]: exact[key] - 1 }).fits, false);
  }
  assert.equal(clipText("a日🙂", exact).truncated, false);
});

test("zero limits and a suffix that cannot fit", () => {
  const zero = { maxChars: 0, maxBytes: 0, maxEstimatedTokens: 0 };
  assert.equal(clipText("", zero).truncated, false);
  assert.deepEqual(clipText("日", zero), {
    text: "", truncated: true, chars: 0, bytes: 0, estimatedTokens: 0,
  });
});

test("rejects missing or invalid limits", () => {
  for (const value of [undefined, -1, 0.5, Infinity, NaN, "1"]) {
    assert.throws(() => clipText("hello", { ...OUTPUT_BUDGET, maxChars: value }), RangeError);
  }
});

test("clipping keeps the longest whole-code-point prefix including the suffix", () => {
  const input = "A日🙂".repeat(90);
  const suffix = "\n…output truncated…";
  for (const key of Object.keys(OUTPUT_BUDGET)) {
    for (let n = 0; n <= 120; n++) {
      const b = { ...OUTPUT_BUDGET, [key]: n };
      const out = clipText(input, b);
      assert.ok(out.truncated && fitsTextBudget(out.text, b).fits);
      if (!out.text) {
        assert.ok(!fitsTextBudget(suffix, b).fits);
        continue;
      }
      const prefix = out.text.slice(0, -suffix.length);
      assert.equal(out.text, prefix + suffix);
      assert.ok(prefix.isWellFormed() && input.startsWith(prefix));
      const next = Array.from(input)[Array.from(prefix).length];
      assert.ok(!fitsTextBudget(prefix + next + suffix, b).fits);
    }
  }
});

test("preserves caller errors and wraps scalars, arrays and null", () => {
  for (const value of [false, 0, "abc", ["a"], null]) {
    const result = compactToolResult(value, true);
    assert.equal(result.isError, true);
    assert.deepEqual(JSON.parse(result.content[0].text), { value });
  }
});

test("checks size after JSON escaping and returns a bounded error without raw input", () => {
  const result = compactToolResult({ raw: "DO_NOT_ECHO" + "\n".repeat(6500) });
  const body = result.content[0].text;
  assert.ok(result.isError && fitsTextBudget(body).fits);
  assert.ok(JSON.parse(body).original_chars > OUTPUT_BUDGET.maxChars);
  assert.ok(!body.includes("DO_NOT_ECHO"));
});

test("rejects circular inputs, BigInt and undefined top-level serialization", () => {
  const cycle = {};
  cycle.self = cycle;
  for (const value of [cycle, 1n, { toJSON: () => undefined }]) {
    assert.throws(() => compactToolResult(value), TypeError);
  }
});
