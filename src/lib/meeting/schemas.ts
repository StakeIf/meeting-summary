import { z } from "zod";

export const MAX_TRANSCRIPT_LENGTH = 50_000;

const nonBlankText = z.string().refine((text) => text.trim().length > 0);

export const summarizeRequestSchema = z.object(
  {
    transcript: z
      .string({ error: "Введите текст встречи." })
      .refine((text) => text.length <= MAX_TRANSCRIPT_LENGTH, {
        error: "Расшифровка должна содержать не более 50 000 символов.",
      })
      .refine((text) => text.trim().length > 0, {
        error: "Введите текст встречи.",
      }),
  },
  { error: "Передайте JSON-объект с полем transcript." },
);

export const meetingTaskSchema = z.object({
  description: nonBlankText,
  assignee: nonBlankText.nullable(),
  deadline: nonBlankText.nullable(),
});

export const meetingSummarySchema = z.object({
  summary: nonBlankText,
  tasks: z.array(meetingTaskSchema),
});

export const summarizeErrorSchema = z.object({
  error: z.object({
    code: nonBlankText,
    message: nonBlankText,
  }),
});

export type SummarizeRequest = z.infer<typeof summarizeRequestSchema>;
export type MeetingSummary = z.infer<typeof meetingSummarySchema>;
