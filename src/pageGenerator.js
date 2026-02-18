// src/pageGenerator.js
import { onePageModel } from "./models";

function stripScripts(input = "") {
  // quick safety for MVP: remove script tags if model ever sneaks them in
  return input.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "");
}

export async function generateOnePage({ websiteName, websiteDescription, websiteDesc, chattingName }) {
  const safeName = (chattingName || "there").trim();

  const prompt = `
You are Kairos, an AI website builder.

Create a SINGLE-PAGE marketing website as HTML + CSS.
Constraints:
- Return JSON only (pageTitle, css, html)
- Do NOT include <script> tags.
- No external libraries, no Tailwind, no Bootstrap.
- No external images. If needed, use simple gradients or placeholder blocks.
- Use modern, clean layout: hero, features, about, CTA, footer.
- Mobile-friendly (use responsive CSS).
- Use a tasteful gradient accent similar to: #ff4fd8, #7c5cff, #29b6ff.

Context:
User name: "${safeName}"
Website name: "${websiteName}"
Website description: "${websiteDescription}"
User idea: "${websiteDesc}"

Output:
- html: body content only (NO <html>, <head>, <body> tags)
- css: full CSS for the page (you can assume it will be injected into a <style> tag)
`.trim();

  const result = await onePageModel.generateContent(prompt);
  const text = result.response.text();

  const parsed = typeof text === "string" ? JSON.parse(text) : text;

  return {
    pageTitle: (parsed.pageTitle || "Home").trim(),
    css: stripScripts(parsed.css || ""),
    html: stripScripts(parsed.html || ""),
  };
}
