import { generateWebsitePage, componentPatchModel, editPlanModel, structurePatchModel } from "./models";
import { buildComponentTreePrompt, getEditPlanFromAIPrompt, getComponentPatchFromAIPrompt, getStructurePatchFromAIPrompt } from "./prompts";

function extractJsonFromModelText(text) {
  // 1) Remove markdown fences
  const stripped = text
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  // 2) Try direct parse
  try {
    return JSON.parse(stripped);
  } catch (e) {
    // 3) Try to locate first JSON object in the string
    const first = stripped.indexOf("{");
    const last = stripped.lastIndexOf("}");
    if (first !== -1 && last !== -1 && last > first) {
      const candidate = stripped.slice(first, last + 1);
      return JSON.parse(candidate);
    }
    throw e;
  }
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

  console.log("Component Tree Prompt Done.", prompt);

  const result = await generateWebsitePage.generateContent(prompt);

  // Gemini-style responses often need .text() call
  const text = result?.response?.text?.() ?? "";
  console.log("AI raw text:", text);

  const parsed = extractJsonFromModelText(text);

  console.log("AI parsed keys:", parsed && typeof parsed === "object" ? Object.keys(parsed) : parsed);
  console.log("AI page type:", parsed?.page?.type);

  // ✅ Validate bundle shape for your normalizer
  if (!parsed?.page || parsed.page.type !== "Page") {
    throw new Error("AI returned invalid structure: missing page or page.type !== 'Page'.");
  }

  if (!Array.isArray(parsed?.components)) {
    throw new Error("AI returned invalid structure: missing components array.");
  }

  console.log("Component Tree Created ✅", parsed);

  // ✅ Return the bundle, not only page
  return parsed; // { page, components }
}


export async function getEditPlanFromAI({ userRequest, pageContext }) {
  
  const prompt = getEditPlanFromAIPrompt({ userRequest, pageContext })

  const result = await editPlanModel.generateContent(prompt);
  const text = result.response.text();
  return extractJsonFromModelText(text);
}


export async function getComponentPatchFromAI({
  userRequest,
  treeSummary,
  targetComponents,
}) {

  const prompt = getComponentPatchFromAIPrompt({
    userRequest,
    treeSummary,
    targetComponents,
  })

  const result = await componentPatchModel.generateContent(prompt);
  const text = result.response.text();
  return extractJsonFromModelText(text);
}

export async function getStructurePatchFromAI({
  userRequest,
  pageTree,
  treeSummary,
}) {
  const prompt = getStructurePatchFromAIPrompt({
    userRequest,
    pageTree,
    treeSummary,
  });

  const result = await structurePatchModel.generateContent(prompt);
  const text = result.response.text();
  return extractJsonFromModelText(text);
}