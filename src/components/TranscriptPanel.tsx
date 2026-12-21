import { FileText, Info, LoaderCircle, Sparkles, Trash2 } from "lucide-react";
import { useRef, type SubmitEventHandler } from "react";
import { MAX_TRANSCRIPT_LENGTH } from "@/lib/meeting/schemas";

const characterCount = new Intl.NumberFormat("ru-RU");

type TranscriptPanelProps = {
  transcript: string;
  validationMessage: string | null;
  isLoading: boolean;
  canClear: boolean;
  onChange: (value: string) => void;
  onInsertExample: () => void;
  onClear: () => void;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
};

export function TranscriptPanel({
  transcript,
  validationMessage,
  isLoading,
  canClear,
  onChange,
  onInsertExample,
  onClear,
  onSubmit,
}: TranscriptPanelProps) {
  const textarea = useRef<HTMLTextAreaElement>(null);
  const overLimit = transcript.length > MAX_TRANSCRIPT_LENGTH;
  const description = validationMessage
    ? "transcript-error transcript-count transcript-privacy"
    : "transcript-count transcript-privacy";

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
            disabled={isLoading || transcript.length > 0}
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
          <textarea
            ref={textarea}
            id="meeting-transcript"
            name="transcript"
            value={transcript}
            onChange={(event) => onChange(event.target.value)}
            disabled={isLoading}
            aria-invalid={Boolean(validationMessage) || overLimit}
            aria-describedby={description}
            placeholder="Вставьте текст встречи…"
            className="block h-32 min-h-28 w-full resize-y rounded-xl border border-line bg-white px-3 py-2.5 text-base leading-snug placeholder:text-muted focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none disabled:bg-panel-heading aria-[invalid=true]:border-red-600 sm:h-40 sm:px-4 sm:py-3 sm:text-lg lg:h-[clamp(19rem,42vh,26.25rem)]"
          />

          <div className="mb-3 mt-1 flex items-center justify-between gap-2 sm:mb-4">
            <span
              id="transcript-count"
              className={`text-sm tabular-nums sm:text-base ${overLimit ? "font-semibold text-red-700" : "text-muted"}`}
            >
              {characterCount.format(transcript.length)} /{" "}
              {characterCount.format(MAX_TRANSCRIPT_LENGTH)}
            </span>
            <button
              type="button"
              className="panel-action text-muted enabled:hover:bg-panel-heading"
              disabled={isLoading || !canClear}
              onClick={() => {
                onClear();
                textarea.current?.focus();
              }}
            >
              <Trash2 aria-hidden="true" className="size-4" />
              Очистить
            </button>
          </div>

          {validationMessage && (
            <p id="transcript-error" role="alert" className="mb-3 text-sm text-red-700">
              {validationMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent px-3 py-2 text-sm font-bold text-white transition-colors enabled:hover:bg-accent-hover disabled:cursor-wait disabled:opacity-80 sm:min-h-13 sm:text-lg lg:text-xl"
          >
            {isLoading ? (
              <LoaderCircle aria-hidden="true" className="size-5 motion-safe:animate-spin sm:size-6" />
            ) : (
              <Sparkles aria-hidden="true" className="size-5 sm:size-6" />
            )}
            {isLoading ? "Обрабатываем встречу…" : "Обработать встречу"}
          </button>

          <p id="transcript-privacy" className="mt-3 flex items-start gap-2 text-xs leading-snug text-muted sm:text-sm">
            <Info aria-hidden="true" className="mt-px size-4 shrink-0" />
            Не вставляйте конфиденциальные данные.
          </p>
        </div>
      </form>
    </section>
  );
}
