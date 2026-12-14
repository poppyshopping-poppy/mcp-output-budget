export const OUTPUT_BUDGET = Object.freeze({
  maxChars: 12000,
  maxBytes: 30000,
  maxEstimatedTokens: 3000,
});

export const CONTEXT_BUDGET = Object.freeze({
  maxChars: 8000,
  maxBytes: 24000,
  maxEstimatedTokens: 2400,
});

export function measureText(value) {
  const text = String(value);
  let chars = 0;
  let asciiChars = 0;
  let nonAsciiChars = 0;
  for (const character of text) {
    chars += 1;
    if (character.codePointAt(0) <= 0x7f) asciiChars += 1;
    else nonAsciiChars += 1;
  }
  return {
    chars,
    bytes: Buffer.byteLength(text, "utf8"),
    estimatedTokens: Math.ceil((asciiChars / 4) + (nonAsciiChars * 1.5)),
  };
}

export function fitsTextBudget(value, budget = OUTPUT_BUDGET) {
  for (const key of ["maxChars", "maxBytes", "maxEstimatedTokens"]) {
    if (!Number.isSafeInteger(budget?.[key]) || budget[key] < 0) {
      throw new RangeError(key + " must be a non-negative safe integer");
    }
  }
  const measured = measureText(value);
  return {
    fits:
      measured.chars <= budget.maxChars &&
      measured.bytes <= budget.maxBytes &&
      measured.estimatedTokens <= budget.maxEstimatedTokens,
    ...measured,
  };
}

export function clipText(value, budget = CONTEXT_BUDGET) {
  const text = String(value);
  const measured = fitsTextBudget(text, budget);
  if (measured.fits) return { text, truncated: false, ...measured };

  const suffix = "\n…output truncated…";
  if (!fitsTextBudget(suffix, budget).fits) {
    return { text: "", truncated: true, ...measureText("") };
  }
  const characters = Array.from(text);
  let low = 0;
  let high = characters.length;
  let clipped = suffix;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const candidate = `${characters.slice(0, middle).join("")}${suffix}`;
    if (fitsTextBudget(candidate, budget).fits) {
      clipped = candidate;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return { text: clipped, truncated: true, ...measureText(clipped) };
}
