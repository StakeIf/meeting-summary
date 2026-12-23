import { MeetingWorkspace } from "@/components/MeetingWorkspace";

export default function Home() {
  return (
    <main className="mx-auto max-w-workspace px-3 py-4 sm:px-6 sm:py-7">
      <h1 className="sr-only">Разбор встреч</h1>
      <MeetingWorkspace />
    </main>
  );
}
