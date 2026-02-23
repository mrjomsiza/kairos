import { generateWebsitePage, userIntentModel } from "./models";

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
  console.log("Component Tree Building Prompt Started.");
  return `
  You are Kairos, a website builder.

Website name: "${websiteName}"
Website description: "${websiteDescription}"
User request: "${userRequest}"

Allowed components:
Page, Column, Row, Section, Container, Grid, Stack, Text, Image, Button, Card, NavigationBar, Footer

You MUST output VALID JSON ONLY.

Goal:
Generate a one-page website using the allowed components.

IMPORTANT OUTPUT RULES:
1) The page tree ("page.children") MUST contain ONLY layout nodes with:
   - id (string)
   - type (string from allowed list)
   - children (optional array of layout nodes)
   Do NOT include props/styles in the tree nodes.

2) Return a second field "components" which is a flat list of ALL components used anywhere in the tree.
   Each entry MUST include:
   - id
   - type
   - props (object)
   - styles (object)
   - stack (object, OPTIONAL; only if needed for Stack positioning)

3) Every id must be unique across the entire response.

4) Leaf components (Text, Image, Button) must appear in the tree with NO children
   and must have their props/styles in the components list.

5) The root node MUST exist:
   - page.props.rootId MUST be "root"
   - and the tree MUST include a node with id "root"

Return JSON exactly with this top-level structure:
{
  "page": {
    "id": "home",
    "type": "Page",
    "props": { "name": "Home", "description": "...", "pageId": "home", "rootId": "root" },
    "styles": {"..."},
    "children": [
      { "id": "...", "type": "...", "children": [ ... ] }, {...}
    ]
  },
  "components": [
    { "id": "...", "type": "...", "props": {...}, "styles": {...} }
  ]
}

Design guidance:
- Use NavigationBar at top and Footer at bottom.
- Use 2-4 Sections.
- Use Container inside Sections.
- Use Grid for services/features.
- Use Stack once (optional) where children are layered (stack positioning goes in "stack" field of those components).
`.trim();
}







export async function generateComponentTree({websiteName, websiteDescription, userRequest,}) {
  
  const prompt = buildComponentTreePrompt({websiteName: websiteName, websiteDescription: websiteDescription, userRequest: userRequest,});
  console.log("Componenet Tree Prompt Done.", prompt);
  const result = await generateWebsitePage.generateContent(prompt);
  const text = result.response.text();

  console.log(text);

  // Some models wrap JSON in ```json ... ``` — strip it safely:
  const cleaned = text
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  const parsed = JSON.parse(cleaned);

  console.log(parsed?.page?.type);

  // minimal validation
  if (!parsed?.page?.type || parsed.page.type !== "Page") {
    throw new Error("AI returned invalid page structure (missing page root).");
  } else {
    console.log("Component Tree Created", parsed);
  }

  return parsed.page; // return the Page node
}