// aiUsage.js

export function getGeminiTokenUsage(result) {
    const usage =
      result?.response?.usageMetadata ||
      result?.usageMetadata ||
      null;
  
    // These field names are commonly used by Gemini:
    const inputTokens =
      usage?.promptTokenCount ??
      usage?.inputTokenCount ??
      0;
  
    const outputTokens =
      usage?.candidatesTokenCount ??
      usage?.outputTokenCount ??
      0;
  
    const totalTokens =
      usage?.totalTokenCount ??
      (Number(inputTokens) + Number(outputTokens));
  
    // Cached tokens may not be provided. If you don’t have it, keep 0.
    const cachedInputTokens =
      usage?.cachedContentTokenCount ??
      usage?.cachedPromptTokenCount ??
      0;
  
    return {
      inputTokens: Number(inputTokens) || 0,
      outputTokens: Number(outputTokens) || 0,
      cachedInputTokens: Number(cachedInputTokens) || 0,
      totalTokens: Number(totalTokens) || 0,
      raw: usage,
    };
  }