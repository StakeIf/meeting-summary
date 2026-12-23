import { FileText, Info, LoaderCircle, Sparkles, Trash2 } from "lucide-react";
import { useRef, type SubmitEventHandler } from "react";
import { MAX_TRANSCRIPT_LENGTH } from "@/lib/meeting/schemas";

const characterCount = new Intl.NumberFormat("ru-RU");

type TranscriptPanelProps = {
  transcript: string;
  hasValidationError: boolean;
  overLimit: boolean;
  isLoading: boolean;
  canSubmit: boolean;
  canClear: boolean;
  onChange: (value: string) => void;
  onInsertExample: () => void;
  onClear: () => void;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
};

export function TranscriptPanel({
  transcript,
  hasValidationError,
  overLimit,
  isLoading,
  canSubmit,
  canClear,
  onChange,
  onInsertExample,
  onClear,
  onSubmit,
}: TranscriptPanelProps) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const isEmpty = transcript.length === 0;
  const showFeedback = isEmpty || hasValidationError;
  const feedbackId = hasValidationError ? "transcript-error" : "transcript-hint";
  const feedbackColor = hasValidationError ? "text-red-700" : "text-muted";
  const description = [
    showFeedback && feedbackId,
    "transcript-count",
    "transcript-privacy",
  ].filter(Boolean).join(" ");

  return (
    <section className="workspace-panel" aria-labelledby="transcript-heading">
      <form onSubmit={onSubmit}>
        <div className="panel-header">
          <h2 id="transcript-heading" className="panel-heading">
            <label htmlFor="meeting-transcript">Расшифровка встречи</label>
          </h2>
          <button
            type="button"
            className="panel-action text-accent enabled:hover:bg-accent-soft"
            disabled={isLoading || !isEmpty}
            onClick={() => {
              onInsertExample();
              textarea.current?.focus();
            }}
          >
            <FileText aria-hidden="true" className="size-5" />
            <span className="sr-only sm:not-sr-only">Вставить пример</span>
          </button>
        </div>

        <div className="panel-body">
          <div className="transcript-field">
            <textarea
              ref={textarea}
              id="meeting-transcript"
              name="transcript"
              value={transcript}
              onChange={(event) => onChange(event.target.value)}
              disabled={isLoading}
              aria-invalid={hasValidationError}
              aria-describedby={description}
              placeholder="Вставьте текст встречи…"
              className="transcript-input"
            />
          </div>

          <div className="transcript-controls">
            <span
              id="transcript-count"
              className={`col-start-1 row-start-1 text-sm tabular-nums sm:text-base ${overLimit ? "font-semibold text-red-700" : "text-muted"}`}
            >
              {characterCount.format(transcript.length)} /{" "}
              {characterCount.format(MAX_TRANSCRIPT_LENGTH)}
            </span>
            <button
              type="button"
              className="panel-action col-start-3 row-start-1 text-muted enabled:hover:bg-panel-heading"
              disabled={isLoading || !canClear}
              onClick={() => {
                onClear();
                textarea.current?.focus();
              }}
            >
              <Trash2 aria-hidden="true" className="size-4" />
              Очистить
            </button>

            <button
              type="submit"
              disabled={!canSubmit}
              aria-busy={isLoading}
              className="process-button col-span-full row-start-2"
            >
              {isLoading ? (
                <LoaderCircle aria-hidden="true" className="size-5 motion-safe:animate-spin sm:size-6" />
              ) : (
                <Sparkles aria-hidden="true" className="size-5 sm:size-6" />
              )}
              {isLoading ? "Обрабатываем встречу…" : "Обработать встречу"}
            </button>

            {showFeedback && (
              <p
                key={feedbackId}
                id={feedbackId}
                role={hasValidationError ? "alert" : undefined}
                className={overLimit ? "transcript-validation" : `col-span-full row-start-3 text-sm ${feedbackColor}`}
              >
                {overLimit ? "Лимит превышен" : "Введите текст встречи, чтобы начать"}
              </p>
            )}
          </div>

          <p id="transcript-privacy" className="mt-3 flex items-start gap-2 text-xs leading-snug text-muted sm:text-sm">
            <Info aria-hidden="true" className="mt-px size-4 shrink-0" />
            Не вставляйте конфиденциальные данные.
          </p>
        </div>
      </form>
    </section>
  );
}
