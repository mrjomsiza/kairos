import { onePageModel, userIntentModel } from "./models";
import { COMPONENT_RULES, ALLOWED_COMPONENTS } from "./componentSchema";

export async function getUserIntent(userMessage, chattingName = "") {
  const userName = (chattingName || "There").trim();

  const prompt = `
The user's name is "${userName}" and the user is chatting to a website builder called Kairos.

Interpret what the user is doing or wanting to do and return a phrase from this list:
1. Changing website description
2. Changing website name
3. Editing website
4. Kairos can't do that yet

Return JSON with exactly these keys:
- userIntent (return 1 word and strictly return one of the phrases given, always return one of these.)
- friendlyResponse (4-5 words describing what Kairos will do based on the user's interpreted prompt)

User idea: "${userMessage}"
`.trim();

  const result = await userIntentModel.generateContent(prompt);

  const text = result.response.text();
  const parsed = JSON.parse(text);

  return {
    userIntent: (parsed.userIntent || "").trim(),
    friendlyResponse: (parsed.friendlyResponse || "").trim(),
  };
}









export function buildComponentTreePrompt({ websiteName, websiteDescription, userRequest }) {
  return `
You are Kairos, a website builder.
Website name: "${websiteName}"
Website description: "${websiteDescription}"
User request: "${userRequest}"

Allowed components:
${ALLOWED_COMPONENTS.join(", ")}

${COMPONENT_RULES}

Return JSON with this top-level structure exactly:
{
  "page": {
    "id": "page-home",
    "type": "Page",
    "props": { "name": "Home", "description": "...", "pageId": "home", "rootId": "root" },
    "styles": {},
    "children": [ ...nodes ]
  }
}

Make it look good:
- Use NavigationBar at top and Footer at bottom.
- Use 2-4 Sections in the page.
- Use Container inside Sections.
- Use Grid for features (3 columns on desktop or "auto").
- Use Cards inside Grid.
- Add 1 CTA button.
- Use sensible text sizes (headings bigger than paragraphs).
`.trim();
}







export async function generateComponentTree({
  websiteName,
  websiteDescription,
  userRequest,
}) {
  const prompt = buildComponentTreePrompt({
    websiteName,
    websiteDescription,
    userRequest,
  });

  const result = await onePageModel.generateContent(prompt);
  const text = result.response.text();

  // Some models wrap JSON in ```json ... ``` — strip it safely:
  const cleaned = text
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  const parsed = JSON.parse(cleaned);

  // minimal validation
  if (!parsed?.page?.type || parsed.page.type !== "Page") {
    throw new Error("AI returned invalid page structure (missing page root).");
  }

  return parsed.page; // return the Page node
}