import { websiteMetaModel } from "./models";

export async function interpretSettingsRequest({
  message,
  currentSettings,
}) {
  const prompt = `
You are a website settings assistant.

The user wants to change website settings.

Current settings:
${JSON.stringify(currentSettings, null, 2)}

User request:
"${message}"

Return ONLY valid JSON with these keys:
{
  "updates": {
    "name": string | null,
    "description": string | null,
  },
  "friendlyResponse": string
}

If a field is not mentioned, return null.
`.trim();

  const result = await websiteMetaModel.generateContent(prompt);
  const text = result.response.text();
  return JSON.parse(text);
}
