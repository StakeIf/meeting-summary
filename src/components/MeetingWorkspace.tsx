"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { exampleTranscript } from "@/lib/meeting/example";
import {
  MAX_TRANSCRIPT_LENGTH,
  meetingSummarySchema,
  summarizeErrorSchema,
  summarizeRequestSchema,
} from "@/lib/meeting/schemas";
import { SummaryPanel, type SummaryState } from "./SummaryPanel";
import { TranscriptPanel } from "./TranscriptPanel";

const REQUEST_TIMEOUT_MS = 70_000;

export function MeetingWorkspace() {
  const [transcript, setTranscript] = useState("");
  const [summary, setSummary] = useState<SummaryState>({ status: "idle" });
  const inFlight = useRef(false);
  const request = summarizeRequestSchema.safeParse({ transcript });
  const overLimit = transcript.length > MAX_TRANSCRIPT_LENGTH;
  const isLoading = summary.status === "loading";
  const hasValidationError = transcript.length > 0 && !request.success;

  function updateTranscript(text: string) {
    if (inFlight.current) return;

    setTranscript(text);
    if (summary.status === "error") setSummary({ status: "idle" });
  }

  function clearWorkspace() {
    if (inFlight.current) return;

    setTranscript("");
    setSummary({ status: "idle" });
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || !request.success) return;

    inFlight.current = true;
    setSummary({ status: "loading" });

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request.data),
        signal: controller.signal,
      });

      if (response.status === 429 || response.status === 413) {
        setSummary({
          status: "error",
          message: response.status === 429
            ? "Слишком много запросов. Подождите немного и попробуйте снова"
            : "Запрос слишком большой. Сократите расшифровку и попробуйте снова",
        });
        return;
      }

      const body: unknown = await response.json().catch(() => null);
      controller.signal.throwIfAborted();

      if (!response.ok) {
        const error = summarizeErrorSchema.safeParse(body);
        setSummary({
          status: "error",
          message: error.success
            ? error.data.error.message
            : "Не удалось обработать встречу. Попробуйте ещё раз.",
        });
        return;
      }

      const result = meetingSummarySchema.safeParse(body);
      if (!result.success) {
        setSummary({
          status: "error",
          message: "Сервер вернул некорректный результат. Попробуйте ещё раз.",
        });
        return;
      }

      setSummary({
        status: "success",
        data: result.data,
        submittedTranscript: request.data.transcript,
      });
    } catch {
      setSummary({
        status: "error",
        message: controller.signal.aborted
          ? "Сервер не успел ответить. Попробуйте ещё раз"
          : "Не удалось связаться с сервером. Проверьте подключение и попробуйте ещё раз.",
      });
    } finally {
      window.clearTimeout(timeout);
      inFlight.current = false;
    }
  }

  const canClear = transcript.length > 0 || summary.status !== "idle";
  const isStale =
    summary.status === "success" && transcript !== summary.submittedTranscript;

  return (
    <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
      <TranscriptPanel
        transcript={transcript}
        hasValidationError={hasValidationError}
        overLimit={overLimit}
        isLoading={isLoading}
        canSubmit={request.success && !isLoading}
        canClear={canClear}
        onChange={updateTranscript}
        onInsertExample={() => updateTranscript(exampleTranscript)}
        onClear={clearWorkspace}
        onSubmit={handleSubmit}
      />
      <SummaryPanel state={summary} isStale={isStale} />
    </div>
  );
}
