import { websiteMetaModel } from "./models";

export async function generateWebsiteInfo(websiteDesc, chattingName = "") {
  const safeName = (chattingName || "There").trim();

  const prompt = `
The user's name is "${safeName}" and the user is chatting to a website builder called Kairos.

Return JSON with exactly these keys:
- websiteName (short, brandable)
- websiteDescription (one sentence)
- friendlyResponse (1 sentence, friendly tone, what you have will do.)
- userAction (a short phrased summarizing what the user's action or request was, please use phrases like "You asked for or requested a...")
- kairosAction (a short phrase with details of what AI promp returned from the api call, and plese include a summarized version of what was returned, please use a simple phrase of 4-5 words, please don't use phrases like AI create..., use Kairos did ...)

User idea: "${websiteDesc}"
`.trim();

  const result = await websiteMetaModel.generateContent(prompt);

  const text = result.response.text();
  const parsed = JSON.parse(text);

  return {
    websiteName: (parsed.websiteName || "").trim(),
    websiteDescription: (parsed.websiteDescription || "").trim(),
    friendlyResponse: (parsed.friendlyResponse || "").trim(),
    userAction: (parsed.userAction || "").trim(),
    kairosAction: (parsed.kairosAction || "").trim(),
  };
}
