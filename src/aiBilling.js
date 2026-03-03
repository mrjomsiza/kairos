// aiBilling.js

/**
 * You control this table. Keep it in ONE place.
 * Units: USD per 1,000 tokens.
 *
 * Example fields:
 * - inputPer1K: uncached input tokens
 * - outputPer1K: output tokens
 * - cachedInputPer1K: optional (if your provider bills cached input differently)
 */
export const MODEL_PRICING_USD_PER_1K = {
    // Fill with your real prices:
    "gemini-2.5-flash": {
      inputPer1K: 0.0,        // <-- set
      outputPer1K: 0.0,       // <-- set
      cachedInputPer1K: 0.0,  // <-- optional, set or omit
    },
    // Add more models here...
  };
  
  /**
   * creditUsdValue: how much 1 credit is worth in USD.
   * If $1 buys 5 credits => 1 credit = $0.20
   */
  export function calculateAiCharge({
    model,
    inputTokens = 0,
    outputTokens = 0,
    cachedInputTokens = 0,
    creditUsdValue = 0.2, // default: 1 credit = $0.20
  }) {
    const pricing = MODEL_PRICING_USD_PER_1K[model];
    if (!pricing) {
      throw new Error(`No pricing configured for model: ${model}`);
    }
  
    const inTok = Number(inputTokens) || 0;
    const outTok = Number(outputTokens) || 0;
    const cachedTok = Number(cachedInputTokens) || 0;
  
    const uncachedInTok = Math.max(0, inTok - cachedTok);
  
    const costInputUsd = (uncachedInTok / 1000) * (pricing.inputPer1K ?? 0);
    const costCachedInputUsd = (cachedTok / 1000) * (pricing.cachedInputPer1K ?? 0);
    const costOutputUsd = (outTok / 1000) * (pricing.outputPer1K ?? 0);
  
    const costUsd = costInputUsd + costCachedInputUsd + costOutputUsd;
  
    // Credits: choose your rule
    // Option A (recommended): charge proportional, rounded UP to avoid free tiny calls
    const creditsToDeduct = creditUsdValue > 0 ? Math.max(1, Math.ceil(costUsd / creditUsdValue)) : 0;
  
    return {
      model,
      inputTokens: inTok,
      outputTokens: outTok,
      cachedInputTokens: cachedTok,
      totalTokens: inTok + outTok,
      costUsd,
      breakdown: {
        costInputUsd,
        costCachedInputUsd,
        costOutputUsd,
      },
      creditsToDeduct,
    };
  }