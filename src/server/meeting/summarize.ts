import "server-only";
import OpenAI from "openai";
import {
  meetingSummarySchema,
  type MeetingSummary,
} from "../../lib/meeting/schemas.ts";
import { createAiClient } from "../ai-client.ts";
import { meetingSummaryPrompt } from "./prompt.ts";

export type SummarizeMeetingError =
  | "INVALID_AI_RESPONSE"
  | "AI_OUTPUT_LIMIT"
  | "AI_TIMEOUT"
  | "AI_BUDGET_LIMIT"
  | "AI_UNAVAILABLE"
  | "INTERNAL_ERROR";

type SummarizeMeetingResult =
  | { ok: true; data: MeetingSummary }
  | { ok: false; code: SummarizeMeetingError };

function classifyAiError(error: unknown): SummarizeMeetingError {
  const status = error instanceof OpenAI.APIError ? error.status : undefined;

  if (
    error instanceof OpenAI.APIConnectionTimeoutError ||
    status === 408 ||
    status === 504
  ) {
    return "AI_TIMEOUT";
  }

  if (error instanceof SyntaxError || status === 502) {
    return "INVALID_AI_RESPONSE";
  }

  if (status === 402) {
    return "AI_BUDGET_LIMIT";
  }

  if (
    error instanceof OpenAI.APIConnectionError ||
    status === 429 ||
    (status !== undefined && status >= 500)
  ) {
    return "AI_UNAVAILABLE";
  }

  return "INTERNAL_ERROR";
}

export async function summarizeMeeting(
  transcript: string,
): Promise<SummarizeMeetingResult> {
  let connection: ReturnType<typeof createAiClient>;
  try {
    connection = createAiClient();
  } catch {
    return { ok: false, code: "INTERNAL_ERROR" };
  }

  const { client, model } = connection;
  const request = {
    model,
    messages: [
      { role: "system", content: meetingSummaryPrompt },
      { role: "user", content: transcript },
    ],
    response_format: { type: "json_object" },
    stream: false,
    max_tokens: 4_000,
    temperature: 0.2,
    reasoning: { effort: "none" },
  } satisfies OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming & {
    reasoning: { effort: "none" };
  };

  let completion: OpenAI.Chat.Completions.ChatCompletion;
  try {
    completion = await client.chat.completions.create(request);
  } catch (error) {
    return { ok: false, code: classifyAiError(error) };
  }

  const choice = completion?.choices?.[0];
  if (choice?.finish_reason === "length") {
    return { ok: false, code: "AI_OUTPUT_LIMIT" };
  }

  const content = choice?.message?.content;
  if (
    choice?.finish_reason !== "stop" ||
    choice.message?.refusal ||
    typeof content !== "string" ||
    !content.trim()
  ) {
    return { ok: false, code: "INVALID_AI_RESPONSE" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return { ok: false, code: "INVALID_AI_RESPONSE" };
  }

  const result = meetingSummarySchema.safeParse(parsed);
  if (!result.success) {
    return { ok: false, code: "INVALID_AI_RESPONSE" };
  }

  return { ok: true, data: result.data };
}
