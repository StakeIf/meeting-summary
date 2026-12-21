import { CalendarDays, Check, CircleAlert, Copy, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import type { MeetingSummary } from "@/lib/meeting/schemas";

export type SummaryState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; data: MeetingSummary; submittedTranscript: string }
  | { status: "error"; message: string };

const noTasksMessage = "На встрече не было согласованных задач.";

const copyButtonStates = {
  ready: { icon: Copy, label: "Копировать всё", announcement: "" },
  copied: { icon: Check, label: "Скопировано", announcement: "Результат скопирован." },
  error: {
    icon: CircleAlert,
    label: "Не скопировано",
    announcement: "Не удалось скопировать",
  },
};

function formatForClipboard(meeting: MeetingSummary): string {
  const tasks = meeting.tasks.map((task, index) => {
    const lines = [`${index + 1}. ${task.description}`];
    if (task.assignee) lines.push(`   Ответственный — ${task.assignee}`);
    if (task.deadline) lines.push(`   Срок — ${task.deadline}`);
    return lines.join("\n");
  });

  return [
    `Резюме встречи\n${meeting.summary}`,
    `Задачи\n${tasks.length > 0 ? tasks.join("\n\n") : noTasksMessage}`,
  ].join("\n\n");
}

function CopyResultButton({ meeting }: { meeting: MeetingSummary | null }) {
  const [feedback, setFeedback] = useState<keyof typeof copyButtonStates>("ready");
  const { icon: Icon, label, announcement } = copyButtonStates[feedback];

  useEffect(() => {
    if (feedback === "ready") return;

    const timer = window.setTimeout(
      () => setFeedback("ready"),
      feedback === "copied" ? 2000 : 4000,
    );
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function copyResult() {
    if (!meeting) return;

    try {
      await navigator.clipboard.writeText(formatForClipboard(meeting));
      setFeedback("copied");
    } catch {
      setFeedback("error");
    }
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        disabled={!meeting}
        onClick={copyResult}
        aria-label={feedback === "ready" ? label : `${label}. Копировать всё`}
        className="panel-action min-w-10 border border-line bg-white whitespace-nowrap enabled:hover:bg-canvas sm:w-44 sm:justify-start"
      >
        <Icon aria-hidden="true" className="size-4 shrink-0 sm:size-5" />
        <span aria-hidden="true" className="hidden sm:inline">{label}</span>
      </button>
      <p
        role="status"
        className={feedback === "error"
          ? "pointer-events-none absolute top-full right-0 z-10 mt-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs whitespace-nowrap text-red-800 shadow-sm sm:sr-only"
          : "sr-only"}
      >
        {announcement}
      </p>
    </div>
  );
}

export function SummaryPanel({
  state,
  isStale,
}: {
  state: SummaryState;
  isStale: boolean;
}) {
  const meeting = state.status === "success" ? state.data : null;

  return (
    <section className="workspace-panel" aria-labelledby="summary-heading">
      <div className="panel-header">
        <h2 id="summary-heading" className="panel-heading">
          Резюме встречи
        </h2>
        <CopyResultButton
          key={meeting ? "available" : "unavailable"}
          meeting={meeting}
        />
      </div>

      <div className="panel-body">
        <p role="status" className="sr-only">
          {state.status === "loading" && "Обрабатываем встречу."}
          {state.status === "success" && "Результат готов."}
        </p>

        {state.status === "idle" && (
          <p className="py-6 text-center text-sm text-muted sm:py-10 sm:text-base">
            Здесь появятся резюме и задачи после обработки встречи.
          </p>
        )}

        {state.status === "loading" && (
          <p className="py-6 text-center text-sm text-muted sm:py-10 sm:text-base">
            Готовим резюме и выделяем задачи…
          </p>
        )}

        {state.status === "error" && (
          <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-800 [overflow-wrap:anywhere]">
            <CircleAlert aria-hidden="true" className="mt-px size-4 shrink-0" />
            <span className="min-w-0">{state.message}</span>
          </p>
        )}

        {meeting && (
          <>
            {isStale && (
              <p role="status" className="mb-3 rounded-lg bg-accent-soft px-3 py-2 text-sm text-accent-hover">
                Результат относится к предыдущей версии расшифровки.
              </p>
            )}

            <p className="text-sm leading-snug whitespace-pre-wrap [overflow-wrap:anywhere] sm:text-base lg:text-[1.2rem]">
              {meeting.summary}
            </p>

            <div className="mt-4 border-t border-line pt-3 sm:mt-6 sm:pt-4">
              <div className="mb-3 flex items-center gap-2">
                <h3 className="text-base leading-tight font-bold tracking-tight sm:text-[1.35rem] lg:text-2xl">
                  Задачи
                </h3>
                {meeting.tasks.length > 0 && (
                  <span className="rounded-full bg-canvas px-2.5 py-0.5 text-sm leading-tight font-semibold text-muted">
                    {meeting.tasks.length}
                  </span>
                )}
              </div>

              {meeting.tasks.length === 0 ? (
                <p className="text-sm text-muted sm:text-base">{noTasksMessage}</p>
              ) : (
                <ol className="space-y-2 sm:space-y-3">
                  {meeting.tasks.map((task, index) => (
                    <li key={index} className="rounded-xl border border-line bg-panel-heading px-3 py-2.5 sm:px-4 sm:py-3">
                      <p className="flex items-baseline gap-1.5 text-sm leading-snug font-semibold sm:text-base lg:text-lg">
                        <span aria-hidden="true" className="shrink-0">{index + 1}.</span>
                        <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">{task.description}</span>
                      </p>
                      {(task.assignee !== null || task.deadline !== null) && (
                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted sm:text-sm">
                          {task.assignee !== null && (
                            <span className="inline-flex min-w-0 items-start gap-1.5 [overflow-wrap:anywhere]">
                              <UserRound aria-hidden="true" className="size-4 shrink-0" />
                              <span><span className="sr-only">Ответственный — </span>{task.assignee}</span>
                            </span>
                          )}
                          {task.deadline !== null && (
                            <span className="inline-flex min-w-0 items-start gap-1.5 [overflow-wrap:anywhere]">
                              <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
                              <span><span className="sr-only">Срок — </span>{task.deadline}</span>
                            </span>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
