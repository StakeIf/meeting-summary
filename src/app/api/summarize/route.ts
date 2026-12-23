import { summarizeRequestSchema } from "../../../lib/meeting/schemas.ts";
import {
  summarizeMeeting,
  type SummarizeMeetingError,
} from "../../../server/meeting/summarize.ts";

const errors = {
  INVALID_INPUT: {
    status: 400,
    message: "Проверьте текст встречи.",
  },
  INVALID_AI_RESPONSE: {
    status: 502,
    message: "Сервис вернул некорректный результат. Попробуйте ещё раз.",
  },
  AI_BUDGET_LIMIT: {
    status: 503,
    message:
      "Сервису не хватает доступного бюджета для обработки встречи. Попробуйте позже.",
  },
  AI_UNAVAILABLE: {
    status: 503,
    message: "Не удалось обработать встречу. Попробуйте ещё раз.",
  },
  AI_TIMEOUT: {
    status: 504,
    message: "Сервис не успел обработать встречу. Попробуйте ещё раз.",
  },
  INTERNAL_ERROR: {
    status: 500,
    message: "Произошла ошибка при обработке встречи. Попробуйте ещё раз.",
  },
} satisfies Record<
  SummarizeMeetingError | "INVALID_INPUT",
  { status: number; message: string }
>;

function errorResponse(
  code: keyof typeof errors,
  message = errors[code].message,
) {
  return Response.json(
    { error: { code, message } },
    { status: errors[code].status },
  );
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(
      "INVALID_INPUT",
      "Тело запроса должно содержать корректный JSON.",
    );
  }

  try {
    const input = summarizeRequestSchema.safeParse(body);
    if (!input.success) {
      return errorResponse("INVALID_INPUT", input.error.issues[0]?.message);
    }

    const result = await summarizeMeeting(input.data.transcript);
    return result.ok ? Response.json(result.data) : errorResponse(result.code);
  } catch {
    return errorResponse("INTERNAL_ERROR");
  }
}
