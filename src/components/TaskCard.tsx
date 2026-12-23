import { CalendarDays, UserRound } from "lucide-react";
import type { MeetingSummary } from "@/lib/meeting/schemas";

type TaskCardProps = {
  task: MeetingSummary["tasks"][number];
  taskNumber: number;
};

export function TaskCard({ task, taskNumber }: TaskCardProps) {
  const { description, assignee, deadline } = task;

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-1.5 rounded-xl border border-line bg-panel-heading px-3 py-2.5 text-sm sm:px-4 sm:py-3 sm:text-base lg:text-lg">
      <span aria-hidden="true" className="leading-snug font-semibold">
        {taskNumber}.
      </span>
      <p className="leading-snug font-semibold wrap-anywhere whitespace-pre-wrap">
        {description}
      </p>

      {(assignee !== null || deadline !== null) && (
        <div className="col-start-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted sm:text-sm">
          {assignee !== null && (
            <span className="task-detail">
              <UserRound aria-hidden="true" />
              <span>
                <span className="sr-only">Ответственный — </span>
                {assignee}
              </span>
            </span>
          )}
          {deadline !== null && (
            <span className="task-detail">
              <CalendarDays aria-hidden="true" />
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
