import type { MeetingSummary } from "../src/lib/meeting/schemas.ts";

export const transcript = "Релиз в пятницу. Анна подготовит макет, Сергей проверит форму до среды.";

export const meetingSummary: MeetingSummary = {
  summary: "Команда запланировала релиз на пятницу.",
  tasks: [
    { description: "Подготовить макет", assignee: "Анна", deadline: null },
    { description: "Проверить форму", assignee: "Сергей", deadline: "до среды" },
  ],
};
