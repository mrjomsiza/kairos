export function getUserIntentPrompt({ userMessage, chattingName }) {
  console.log("User is:", chattingName, "\nMessage:", userMessage);

  return `
The user's name is "${chattingName}" and the user is chatting to a website builder called Kairos.

Interpret what the user is doing or wanting to do and return a phrase from this list:
1. Changing website description
2. Changing website name
3. Editing website
4. Regenerate Page Again
5. Kairos can't do that yet

Return JSON with exactly these keys:
- userIntent (strictly one of the phrases above)
- friendlyResponse (4-8 words describing what Kairos will do)

User idea: "${userMessage}"
`.trim();
}



export function generateFullPageHtmlCssPrompt({ websiteName, websiteDescription, userRequest }) {
  return `
Return VALID JSON ONLY with EXACT keys:
{
  "html": "<FULL HTML FOR BODY CONTENT ONLY>",
  "css": "FULL CSS"
}

Rules:
- Output HTML must be a single root wrapper element, e.g. <div class="page">...</div>
- Do NOT include <html>, <head>, <body>, <script>.
- No <script> tags.
- No inline event handlers like onclick=.
- Use clean semantic HTML (section, header, nav, footer, h1-h3, p, a, img, form, input, button).
- CSS must target the wrapper .page and its children.
- Include a navbar, hero, about, features/services, testimonials, contact form, footer (keep it reasonable).
- Make it modern and responsive.
- Design should always focus on mobile first and then responsive to tablet and desktop.
- Be very very very creating with csss.
- Use modern desings.
- Use animations.

Return JSON only.

You are Kairos, a website builder.

Website name: "${websiteName}"
Website description: "${websiteDescription}"
User request: "${userRequest}"
  `.trim();
}



export function editFullPageHtmlCssPrompt({ userRequest, currentHtml, currentCss }) {
  return `
You are Kairos. Update an existing webpage by editing its HTML and CSS.

User request:
"${userRequest}"

Current HTML (body content only):
${JSON.stringify(currentHtml || "")}

Current CSS:
${JSON.stringify(currentCss || "")}

Return VALID JSON ONLY with EXACT keys:
{
  "html": "<UPDATED HTML (body content only)>",
  "css": "UPDATED CSS"
}

Rules:
- Keep it as a single root wrapper element (e.g. <div class="page">...</div>).
- Do NOT include <html>, <head>, <body>, <script>.
- No <script> tags.
- No inline event handlers like onclick=.
- Preserve existing structure unless user requested layout changes.
- Apply the requested changes accurately.

Return JSON only.
  `.trim();
}