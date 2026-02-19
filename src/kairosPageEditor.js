// src/pageEditorAI.js
import { editPageModel } from "./models";

function stripScripts(input = "") {
  return input.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "");
}

export async function editWebsiteCommand({ instruction, currentHtml, currentCss, websiteName }) {
  const prompt = `
You are Kairos, an AI website builder.

Task: Update an existing 1-page website HTML+CSS based on the user's instruction.

Rules:
- Return JSON only with keys: html, css, friendlyResponse
- Do NOT include <script> tags
- Do NOT use external libraries
- Keep the site modern and responsive
- Preserve unchanged sections where possible (only modify what's requested)
- If the request is unclear, make a reasonable assumption and proceed

Website name: "${websiteName}"

CURRENT CSS:
<<<CSS
${currentCss}
CSS>>>

CURRENT HTML (body content only):
<<<HTML
${currentHtml}
HTML>>>

USER INSTRUCTION:
"${instruction}"
`.trim();

  const result = await editPageModel.generateContent(prompt);
  const text = result.response.text();
  const parsed = typeof text === "string" ? JSON.parse(text) : text;

  return {
    html: stripScripts(parsed.html || ""),
    css: stripScripts(parsed.css || ""),
    friendlyResponse: (parsed.friendlyResponse || "Done. I updated your site.").trim(),
  };
}
