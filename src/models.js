import { getGenerativeModel, Schema } from "firebase/ai";
import { ai } from "./firebase";


// Schema for structured output
const websiteSchema = Schema.object({
  properties: {
    websiteName: Schema.string(),
    websiteDescription: Schema.string(),
    friendlyResponse: Schema.string(),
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