import { CalendarDays, UserRound } from "lucide-react";
import type { MeetingSummary } from "@/lib/meeting/schemas";

type TaskCardProps = {
  task: MeetingSummary["tasks"][number];
  taskNumber: number;
};

export function TaskCard({ task, taskNumber }: TaskCardProps) {
  const { description, assignee, deadline } = task;

  return (
    <li className="rounded-xl border border-line bg-panel-heading px-3 py-2.5 sm:px-4 sm:py-3">
      <p className="flex items-baseline gap-1.5 text-sm leading-snug font-semibold sm:text-base lg:text-lg">
        <span aria-hidden="true" className="shrink-0">
          {taskNumber}.
        </span>
        <span className="min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">
          {description}
        </span>
      </p>

      {(assignee !== null || deadline !== null) && (
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted sm:text-sm">
          {assignee !== null && (
            <span className="inline-flex min-w-0 items-start gap-1.5 [overflow-wrap:anywhere]">
              <UserRound aria-hidden="true" className="size-4 shrink-0" />
              <span>
                <span className="sr-only">Ответственный — </span>
                {assignee}
              </span>
            </span>
          )}
          {deadline !== null && (
            <span className="inline-flex min-w-0 items-start gap-1.5 [overflow-wrap:anywhere]">
              <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
              <span>
                <span className="sr-only">Срок — </span>
                {deadline}
              </span>
            </span>
          )}
        </div>
      )}
    </li>
  );
}
