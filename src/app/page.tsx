import { MessageSquareText } from "lucide-react";
import { MeetingWorkspace } from "@/components/MeetingWorkspace";

export default function Home() {
  return (
    <div className="px-3 py-4 sm:px-6 sm:py-7">
      <div className="mx-auto max-w-workspace overflow-hidden rounded-2xl border border-line bg-workspace sm:rounded-[1.25rem]">
        <header className="flex items-center gap-2.5 border-b border-line bg-panel-heading px-4 py-3 sm:gap-4 sm:px-8 sm:py-5">
          <MessageSquareText aria-hidden="true" className="size-6 sm:size-9" />
          <h1 className="text-lg leading-tight font-bold tracking-tight sm:text-[1.6rem]">
            Разбор встреч
          </h1>
        </header>

        <main className="p-3 sm:p-5">
          <p className="px-1 pb-4 pt-1.5 text-sm text-muted sm:px-3 sm:pb-6 sm:pt-1 sm:text-lg">
            Вставьте расшифровку и получите резюме и список задач.
          </p>

          <MeetingWorkspace />
        </main>
      </div>
    </div>
  );
}
