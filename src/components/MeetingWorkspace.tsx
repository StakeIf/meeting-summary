"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { exampleTranscript } from "@/lib/meeting/example";
import {
  meetingSummarySchema,
  summarizeErrorSchema,
  summarizeRequestSchema,
} from "@/lib/meeting/schemas";
import { SummaryPanel, type SummaryState } from "./SummaryPanel";
import { TranscriptPanel } from "./TranscriptPanel";

export function MeetingWorkspace() {
  const [transcript, setTranscript] = useState("");
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [summary, setSummary] = useState<SummaryState>({ status: "idle" });
  const inFlight = useRef(false);

  function updateTranscript(text: string) {
    if (inFlight.current) return;

    setTranscript(text);
    setValidationMessage(null);
    if (summary.status === "error") setSummary({ status: "idle" });
  }

  function clearWorkspace() {
    if (inFlight.current) return;

    setTranscript("");
    setValidationMessage(null);
    setSummary({ status: "idle" });
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;

    const request = summarizeRequestSchema.safeParse({ transcript });
    if (!request.success) {
      setValidationMessage(
        request.error.issues[0]?.message ?? "Проверьте текст встречи.",
      );
      return;
    }

    inFlight.current = true;
    setValidationMessage(null);
    setSummary({ status: "loading" });

    try {
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request.data),
      });
      const body: unknown = await response.json().catch(() => null);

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
        message:
          "Не удалось связаться с сервером. Проверьте подключение и попробуйте ещё раз.",
      });
    } finally {
      inFlight.current = false;
    }
  }

  const canClear =
    transcript.length > 0 || summary.status !== "idle" || validationMessage !== null;
  const isStale =
    summary.status === "success" && transcript !== summary.submittedTranscript;

  return (
    <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <TranscriptPanel
        transcript={transcript}
        validationMessage={validationMessage}
        isLoading={summary.status === "loading"}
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
