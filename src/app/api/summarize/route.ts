import { summarizeRequestSchema } from "../../../lib/meeting/schemas.ts";
import {
  summarizeMeeting,
  type SummarizeMeetingError,
} from "../../../server/meeting/summarize.ts";

const MAX_BODY_BYTES = 512 * 1024;

const errors = {
  INVALID_INPUT: {
    status: 400,
    message: "Проверьте текст встречи.",
  },
  PAYLOAD_TOO_LARGE: {
    status: 413,
    message: "Запрос слишком большой. Сократите расшифровку и попробуйте снова",
  },
  UNSUPPORTED_MEDIA_TYPE: {
    status: 415,
    message: "Отправьте запрос с типом содержимого application/json.",
  },
  INVALID_AI_RESPONSE: {
    status: 502,
    message: "Сервис вернул некорректный результат. Попробуйте ещё раз.",
  },
  AI_OUTPUT_LIMIT: {
    status: 502,
    message:
      "Результат получился слишком объёмным. Разбейте расшифровку на части и обработайте каждую отдельно",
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
  SummarizeMeetingError | "INVALID_INPUT" | "PAYLOAD_TOO_LARGE" | "UNSUPPORTED_MEDIA_TYPE",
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
  const mediaType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (mediaType !== "application/json") {
    return errorResponse("UNSUPPORTED_MEDIA_TYPE");
  }

  const reader = request.body?.getReader();
  let body: unknown;
  try {
    const decoder = new TextDecoder();
    let json = "";
    let bytesRead = 0;

    if (reader) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        bytesRead += value.byteLength;
        if (bytesRead > MAX_BODY_BYTES) {
          void reader.cancel().catch(() => undefined);
          return errorResponse("PAYLOAD_TOO_LARGE");
        }

        json += decoder.decode(value, { stream: true });
      }
    }

    body = JSON.parse(json + decoder.decode());
  } catch {
    return errorResponse(
      "INVALID_INPUT",
      "Тело запроса должно содержать корректный JSON.",
    );
  } finally {
    reader?.releaseLock();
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
