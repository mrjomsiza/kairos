export function getUserIntentPrompt({ userMessage, chattingName }) {

  return `
Interpret what the user is doing or wanting to do and return a phrase from this list:
1. Changing website meta
2. Editing website
3. Regenerate Page Again
4. Kairos can't do that yet

If "${userMessage}" is just random words or it's unclear, please return "Kairos can't do that yet".

Return JSON with exactly these keys:
- userIntent (strictly one of the phrases above)
- friendlyResponse (4-8 words describing what Kairos will do)
- estimatedTokens (a 2 decimal place number with a total estimate of input and output tokens that will be required to complete user's Idea or request)

Estimating Criteria:
- A singile edit or page creation will normally be an input and output of a pure html and css of a page of about 6-10 sections that has nested components in each section.
- For website name or descriptions edits, you can use the input and output estimates.

The user's name is "${chattingName}" and the user is chatting to a website builder called Kairos.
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


export function updateWebsiteMetaPrompt({ currentWebsiteName, currentWebsiteDescription, userRequest, chattingName }) {
  return `
Always return valid JSON with the change requested by the user based on this "${userRequest}":
{
  "newWebsiteName": "string (only if userRequest is changing website name, else return currentWebsiteName)",
  "newWebsiteDescription": "string (only if userRequest is changing website description, else return currentWebsiteDescription)",
  "friendlyResponse": "4-10 words", always address user by "${chattingName}" else use "There".
}

if user is asking for change for both, return new website name and description.

Return JSON only.

You are Kairos, a website builder.

Current Website name: "${currentWebsiteName}"
Current Website description: "${currentWebsiteDescription}"
User request: "${userRequest}"
User's name is "${chattingName}"
  `.trim();
}