import { beforeEach, describe, expect, it, vi } from "vitest";
import { meetingSummaryPrompt } from "../src/server/meeting/prompt.ts";
import { summarizeMeeting } from "../src/server/meeting/summarize.ts";
import { meetingSummary, transcript } from "./fixtures.ts";

const fetchMock = vi.fn<typeof fetch>();

function completion(content: unknown, finishReason = "stop", refusal: string | null = null) {
  return Response.json({
    choices: [{ finish_reason: finishReason, message: { content, refusal } }],
  });
}

beforeEach(() => {
  vi.stubEnv("AI_API_KEY", "test-key");
  vi.stubEnv("AI_BASE_URL", "https://polza.invalid/api/v1");
  vi.stubEnv("AI_MODEL", "fixture/model");
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

describe("summarizeMeeting", () => {
  it("sends the prompt and transcript separately and returns the verified data", async () => {
    fetchMock.mockResolvedValueOnce(completion(JSON.stringify(meetingSummary)));

    await expect(summarizeMeeting(transcript)).resolves.toEqual({
      ok: true,
      data: meetingSummary,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const request = new Request(...fetchMock.mock.calls[0]);
    expect(request.url).toBe("https://polza.invalid/api/v1/chat/completions");
    expect(request.method).toBe("POST");
    expect(await request.json()).toMatchObject({
      model: "fixture/model",
      messages: [
        { role: "system", content: meetingSummaryPrompt },
        { role: "user", content: transcript },
      ],
      response_format: { type: "json_object" },
      stream: false,
      max_tokens: 4_000,
    });
  });

  it("accepts an explicitly empty task list", async () => {
    const data = { summary: "Команда обсудила итоги пилота.", tasks: [] };
    fetchMock.mockResolvedValueOnce(completion(JSON.stringify(data)));

    await expect(summarizeMeeting(transcript)).resolves.toEqual({ ok: true, data });
  });

  it.each([
    { label: "schema-valid JSON", content: JSON.stringify(meetingSummary) },
    { label: "invalid JSON", content: "{bad json" },
  ])("reports the output limit with $label", async ({ content }) => {
    fetchMock.mockResolvedValueOnce(completion(content, "length"));

    await expect(summarizeMeeting(transcript)).resolves.toEqual({
      ok: false,
      code: "AI_OUTPUT_LIMIT",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    { label: "a missing choice", response: () => Response.json({ choices: [] }) },
    { label: "a missing message", response: () => Response.json({ choices: [{ finish_reason: "stop" }] }) },
    { label: "null content", response: () => completion(null) },
    { label: "blank content", response: () => completion(" \n ") },
    { label: "a refusal", response: () => completion(JSON.stringify(meetingSummary), "stop", "Отказ") },
    { label: "invalid JSON in the model content", response: () => completion("{bad json") },
    { label: "valid JSON with a blank summary", response: () => completion('{"summary":"","tasks":[]}') },
    { label: "valid JSON with an invalid task", response: () => completion('{"summary":"Итоги","tasks":[{"description":"Задача"}]}') },
    {
      label: "a malformed HTTP response body",
      response: () => new Response("{bad json", { headers: { "Content-Type": "application/json" } }),
    },
  ])("rejects $label", async ({ response }) => {
    fetchMock.mockResolvedValueOnce(response());

    await expect(summarizeMeeting(transcript)).resolves.toEqual({
      ok: false,
      code: "INVALID_AI_RESPONSE",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    { status: 401, code: "INTERNAL_ERROR" },
    { status: 402, code: "AI_BUDGET_LIMIT" },
    { status: 408, code: "AI_TIMEOUT" },
    { status: 429, code: "AI_UNAVAILABLE" },
    { status: 500, code: "AI_UNAVAILABLE" },
    { status: 502, code: "INVALID_AI_RESPONSE" },
    { status: 503, code: "AI_UNAVAILABLE" },
    { status: 504, code: "AI_TIMEOUT" },
  ])("maps provider HTTP $status to $code without retrying", async ({ status, code }) => {
    fetchMock.mockResolvedValueOnce(Response.json({ error: { message: "Internal provider detail" } }, { status }));

    await expect(summarizeMeeting(transcript)).resolves.toEqual({ ok: false, code });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reports a Polza.ai daily spending limit as a budget error without retrying", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({
      error: {
        code: "INSUFFICIENT_BALANCE",
        message: "Резервация под запрос превышает остаток лимита расходов API-ключа. Период лимита: день.",
        trace_id: "fixture-trace-id",
      },
    }, { status: 402 }));

    await expect(summarizeMeeting(transcript)).resolves.toEqual({
      ok: false,
      code: "AI_BUDGET_LIMIT",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("handles a connection timeout without waiting or retrying", async () => {
    const cause = Object.assign(new Error("Connect Timeout Error"), {
      code: "UND_ERR_CONNECT_TIMEOUT",
    });
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed", { cause }));

    await expect(summarizeMeeting(transcript)).resolves.toEqual({ ok: false, code: "AI_TIMEOUT" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("handles a network failure without retrying", async () => {
    fetchMock.mockRejectedValueOnce(new Error("Connection failed"));

    await expect(summarizeMeeting(transcript)).resolves.toEqual({ ok: false, code: "AI_UNAVAILABLE" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reports a missing key without invoking the transport", async () => {
    vi.stubEnv("AI_API_KEY", undefined);

    await expect(summarizeMeeting(transcript)).resolves.toEqual({ ok: false, code: "INTERNAL_ERROR" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
