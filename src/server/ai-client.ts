import "server-only";
import OpenAI from "openai";

export function createAiClient() {
  const apiKey = process.env.AI_API_KEY?.trim();
  const baseURL = process.env.AI_BASE_URL?.trim();
  const model = process.env.AI_MODEL?.trim();

  if (!apiKey || !baseURL || !model) {
    throw new Error("Укажите AI_API_KEY, AI_BASE_URL и AI_MODEL в .env.local.");
  }

  if (!URL.canParse(baseURL) || new URL(baseURL).protocol !== "https:") {
    throw new Error("В AI_BASE_URL должен быть указан корректный HTTPS-адрес.");
  }

  const client = new OpenAI({
    apiKey,
    baseURL,
    timeout: 60_000,
    maxRetries: 0,
    logLevel: "off",
  });

  return { client, model };
}
