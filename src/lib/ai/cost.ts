// Estimated cost of one model call. This is an ESTIMATE from token counts and list prices,
// not a bill. Prices are US dollars per 1 million tokens and can be changed without a code
// change: AI_PRICE_INPUT_PER_M and AI_PRICE_OUTPUT_PER_M. The defaults are Google's paid-tier
// list prices for Gemini 2.5 Flash-Lite (input $0.10, output $0.40 per 1M tokens); set them to
// the current price of the model you use.
export const DEFAULT_PRICE_INPUT_PER_M = 0.1
export const DEFAULT_PRICE_OUTPUT_PER_M = 0.4

function price(name: string, fallback: number): number {
  const v = Number(process.env[name])
  return Number.isFinite(v) && v >= 0 && process.env[name]?.trim() ? v : fallback
}

export function aiPrices(): { inputPerM: number; outputPerM: number } {
  return {
    inputPerM: price('AI_PRICE_INPUT_PER_M', DEFAULT_PRICE_INPUT_PER_M),
    outputPerM: price('AI_PRICE_OUTPUT_PER_M', DEFAULT_PRICE_OUTPUT_PER_M),
  }
}

export function estimateCostUsd(inputTokens: number, outputTokens: number): number {
  const p = aiPrices()
  return (inputTokens * p.inputPerM + outputTokens * p.outputPerM) / 1_000_000
}
