import { OpenAIClient } from "@anvia/openai";
import { tavily } from "@tavily/core";
import "dotenv/config";

const DEFAULT_MODEL = "gpt-5-nano";
const baseUrl = "https://openrouter.ai/api/v1";

const openClient = new OpenAIClient({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseUrl,
});

export function getModel(model: string = DEFAULT_MODEL) {
  return openClient.completionModel(model);
}

export const tavilyClient = tavily({
  apiKey: process.env.TAVILY_API_KEY,
});
