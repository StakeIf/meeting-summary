import { describe, expect, it } from "vitest";
import {
  MAX_TRANSCRIPT_LENGTH,
  meetingSummarySchema,
  meetingTaskSchema,
  summarizeErrorSchema,
  summarizeRequestSchema,
} from "../src/lib/meeting/schemas.ts";
import { meetingSummary, transcript } from "./fixtures.ts";

describe("summarizeRequestSchema", () => {
  it("preserves the original transcript", () => {
    const body = { transcript: `  ${transcript}\n` };
    expect(summarizeRequestSchema.parse(body)).toEqual(body);
  });

  it.each([
    { label: "a missing field", body: {} },
    { label: "a numeric transcript", body: { transcript: 1 } },
    { label: "a null transcript", body: { transcript: null } },
    { label: "an empty transcript", body: { transcript: "" } },
    { label: "whitespace only", body: { transcript: " \n\t " } },
    { label: "a non-object body", body: null },
  ])("rejects $label", ({ body }) => {
    expect(summarizeRequestSchema.safeParse(body).success).toBe(false);
  });

  it.each([
    { label: "plain text", text: "а".repeat(MAX_TRANSCRIPT_LENGTH) },
    { label: "emoji", text: "🙂".repeat(MAX_TRANSCRIPT_LENGTH / 2) },
  ])("uses the length of the original string for $label", ({ text }) => {
    expect(text).toHaveLength(MAX_TRANSCRIPT_LENGTH);
    expect(summarizeRequestSchema.parse({ transcript: text }).transcript).toBe(text);
    expect(summarizeRequestSchema.safeParse({ transcript: `${text} ` }).success).toBe(false);
  });
});

describe("meetingSummarySchema", () => {
  it("accepts a summary and tasks", () => {
    expect(meetingSummarySchema.parse(meetingSummary)).toEqual(meetingSummary);
  });

  it("accepts meetings without tasks", () => {
    const result = { summary: "Команда обсудила итоги пилота.", tasks: [] };
    expect(meetingSummarySchema.parse(result)).toEqual(result);
  });

  it.each([
    { ...meetingSummary, summary: "" },
    { ...meetingSummary, summary: " \n" },
    { ...meetingSummary, tasks: null },
    { ...meetingSummary, tasks: "Нет задач" },
    { summary: meetingSummary.summary },
  ])("rejects an invalid summary or task list", (result) => {
    expect(meetingSummarySchema.safeParse(result).success).toBe(false);
  });
});

describe("meetingTaskSchema", () => {
  it("accepts explicit nulls for unknown assignees and deadlines", () => {
    const task = { description: "Обновить памятку", assignee: null, deadline: null };
    expect(meetingTaskSchema.parse(task)).toEqual(task);
  });

  it.each([
    { description: "Обновить памятку", deadline: null },
    { description: "Обновить памятку", assignee: null },
    { description: " ", assignee: null, deadline: null },
    { description: "Обновить памятку", assignee: " ", deadline: null },
    { description: "Обновить памятку", assignee: null, deadline: "" },
  ])("rejects missing or blank fields", (task) => {
    expect(meetingTaskSchema.safeParse(task).success).toBe(false);
  });
});

describe("summarizeErrorSchema", () => {
  it("accepts a public API error", () => {
    const error = { error: { code: "AI_UNAVAILABLE", message: "Попробуйте ещё раз." } };
    expect(summarizeErrorSchema.parse(error)).toEqual(error);
  });

  it("requires a readable message", () => {
    const error = { error: { code: "AI_UNAVAILABLE", message: " " } };
    expect(summarizeErrorSchema.safeParse(error).success).toBe(false);
  });
});
