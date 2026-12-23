import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "../src/app/api/summarize/route.ts";
import { MAX_TRANSCRIPT_LENGTH } from "../src/lib/meeting/schemas.ts";
import { summarizeMeeting, type SummarizeMeetingError } from "../src/server/meeting/summarize.ts";
import { meetingSummary, transcript } from "./fixtures.ts";

vi.mock("../src/server/meeting/summarize.ts", () => ({ summarizeMeeting: vi.fn() }));

const summarize = vi.mocked(summarizeMeeting);

function post(body?: string) {
  return POST(new Request("http://localhost/api/summarize", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  }));
}

async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(response.headers.get("content-type")).toContain("application/json");
  expect(await response.json()).toEqual({
    error: { code, message: expect.stringMatching(/\S/) },
  });
}

beforeEach(() => {
  summarize.mockReset();
});

describe("POST /api/summarize", () => {
  it.each([
    { label: "a valid transcript", text: `  ${transcript}  `, tasks: meetingSummary.tasks },
    { label: "a transcript at the length limit", text: "🙂".repeat(MAX_TRANSCRIPT_LENGTH / 2), tasks: [] },
  ])("accepts $label", async ({ text, tasks }) => {
    const data = { summary: meetingSummary.summary, tasks };
    summarize.mockResolvedValueOnce({ ok: true, data });

    const response = await post(JSON.stringify({ transcript: text }));

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual(data);
    expect(summarize).toHaveBeenCalledExactlyOnceWith(text);
  });

  it.each([
    { label: "malformed JSON", body: "{broken" },
    { label: "an absent body", body: undefined },
    { label: "a non-object body", body: "[]" },
    { label: "a missing transcript", body: "{}" },
    { label: "an invalid transcript type", body: '{"transcript":42}' },
    { label: "an empty transcript", body: '{"transcript":""}' },
    { label: "whitespace only", body: JSON.stringify({ transcript: " \t\n " }) },
    { label: "an oversized transcript", body: JSON.stringify({ transcript: "а".repeat(MAX_TRANSCRIPT_LENGTH + 1) }) },
  ])("rejects $label without calling the service", async ({ body }) => {
    await expectError(await post(body), 400, "INVALID_INPUT");
    expect(summarize).not.toHaveBeenCalled();
  });

  it.each([
    { status: 500, code: "INTERNAL_ERROR" },
    { status: 502, code: "INVALID_AI_RESPONSE" },
    { status: 503, code: "AI_UNAVAILABLE" },
    { status: 504, code: "AI_TIMEOUT" },
  ] satisfies { status: number; code: SummarizeMeetingError }[])("maps $code to HTTP $status", async ({ status, code }) => {
    summarize.mockResolvedValueOnce({ ok: false, code });

    const response = await post(JSON.stringify({ transcript }));

    await expectError(response, status, code);
    expect(summarize).toHaveBeenCalledExactlyOnceWith(transcript);
  });

  it("returns a budget-specific message when the provider rejects spending", async () => {
    summarize.mockResolvedValueOnce({ ok: false, code: "AI_BUDGET_LIMIT" });

    const response = await post(JSON.stringify({ transcript }));

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: {
        code: "AI_BUDGET_LIMIT",
        message: "Сервису не хватает доступного бюджета для обработки встречи. Попробуйте позже.",
      },
    });
  });

  it("returns a safe error if the service throws unexpectedly", async () => {
    const internalDetail = "Internal exception detail";
    summarize.mockRejectedValueOnce(new Error(internalDetail));

    const response = await post(JSON.stringify({ transcript }));

    expect(await response.clone().text()).not.toContain(internalDetail);
    await expectError(response, 500, "INTERNAL_ERROR");
  });
});
