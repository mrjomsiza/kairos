import { websiteMetaModel } from "./models";

export async function generateWebsiteInfo(websiteDesc) {
  const prompt = `
You are Kairos, an AI website builder.

Return JSON with exactly these keys:
- websiteName (short, brandable)
- websiteDescription (one sentence)
- friendlyResponse (1–2 sentences, friendly tone, confirm what you'll build)

User idea: "${websiteDesc}"
`.trim();

  const result = await websiteMetaModel.generateContent(prompt);

  const text = result.response.text();
  const parsed = JSON.parse(text);

  return {
    websiteName: (parsed.websiteName || "").trim(),
    websiteDescription: (parsed.websiteDescription || "").trim(),
    friendlyResponse: (parsed.friendlyResponse || "").trim(),
  };
}