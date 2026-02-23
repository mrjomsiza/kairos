import { getGenerativeModel, Schema } from "firebase/ai";
import { ai } from "./firebase";
import { buildComponentTreePrompt } from "./kairosFunctions";


// Schema for structured output
const detectUserIntentShema = Schema.object({
  properties: {
    userIntent: Schema.string(),
    friendlyResponse: Schema.string(),
  },
});


// Schema for structured output
const websiteSchema = Schema.object({
  properties: {
    websiteName: Schema.string(),
    websiteDescription: Schema.string(),
    friendlyResponse: Schema.string(),
    userAction: Schema.string(),
    kairosAction: Schema.string(),
  },
});

// JSON schema for a simple 1-page website
export const onePageSchema = {
  type: "object",
  properties: {
    pageTitle: { type: "string" },
    css: { type: "string" },
    html: { type: "string" },
  },
  required: ["pageTitle", "css", "html"],
};

export const editPageSchema = {
  type: "object",
  properties: {
    css: { type: "string" },
    html: { type: "string" },
    friendlyResponse: { type: "string" },
  },
  required: ["css", "html", "friendlyResponse"],
};

const generatePagePrompt = buildComponentTreePrompt;


// Tell what the user wants to do.
export const userIntentModel = getGenerativeModel(ai, {
  model: "gemini-2.5-flash-lite",
  generationConfig: {
    responseMimeType: "application/json",
    responseSchema: detectUserIntentShema,
  },
});

// Export the model
export const websiteMetaModel = getGenerativeModel(ai, {
  model: "gemini-2.5-flash-lite",
  generationConfig: {
    responseMimeType: "application/json",
    responseSchema: websiteSchema,
  },
});


export const onePageModel = getGenerativeModel(ai, {
  model: "gemini-2.5-flash",
  generationConfig: {
    responseMimeType: "application/json",
    responseSchema: onePageSchema,
    temperature: 0.7,
  },
});

export const editPageModel = getGenerativeModel(ai, {
  model: "gemini-2.5-flash",
  generationConfig: {
    responseMimeType: "application/json",
    responseSchema: editPageSchema,
    temperature: 0.6,
  },
});


export const generateWebsitePage = getGenerativeModel(ai, {
  model: "gemini-2.5-flash",
  generationConfig: {
    responseMimeType: "application/json",
    responseSchema: generatePagePrompt,
    temperature: 0.7,
  },
});