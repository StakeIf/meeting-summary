import OpenAI from "openai";
import { createAiClient } from "../src/server/ai-client.ts";

function fail(message: string) {
  console.error(message);
  return 1;
}

function hasExpectedFields(content: string): boolean {
  try {
    const result: unknown = JSON.parse(content);
    return (
      typeof result === "object" &&
      result !== null &&
      "summary" in result &&
      typeof result.summary === "string" &&
      result.summary.trim().length > 0 &&
      "tasks" in result &&
      Array.isArray(result.tasks)
    );
  } catch {
    return false;
  }
}

async function checkAi() {
  const [mode, ...rest] = process.argv.slice(2);
  if (rest.length > 0 || (mode !== undefined && mode !== "--live")) {
    return fail(
      "Допустим только флаг --live. Он запускает один платный запрос.",
    );
  }

  let connection: ReturnType<typeof createAiClient>;
  try {
    connection = createAiClient();
  } catch {
    return fail(
      "Проверьте AI_API_KEY, AI_MODEL и HTTPS-адрес AI_BASE_URL в .env.local.",
    );
  }

  if (mode === undefined) {
    console.log(
      "Локальная конфигурация клиента корректна. Запрос к модели не отправлен.",
    );
    return 0;
  }

  const { client, model } = connection;
  const request = {
    model,
    messages: [
      {
        role: "system",
        content:
          'Кратко подведи итоги встречи. Верни только JSON с полями "summary" (строка) и "tasks" (массив задач). Указывай только озвученные факты.',
      },
      {
        role: "user",
        content: "Аня подготовит макет к среде. Релиз запланирован на пятницу.",
      },
    ],
    response_format: { type: "json_object" },
    stream: false,
    max_tokens: 512,
    temperature: 0.2,
    reasoning: { effort: "none" },
  } satisfies OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming & {
    reasoning: { effort: "none" };
  };

  const startedAt = performance.now();

  try {
    const completion = await client.chat.completions.create(request);
    const { usage } = completion;
    const cost = usage && "cost_rub" in usage ? usage.cost_rub : undefined;
    console.log({
      durationMs: Math.round(performance.now() - startedAt),
      inputTokens: usage?.prompt_tokens ?? null,
      outputTokens: usage?.completion_tokens ?? null,
      reasoningTokens:
        usage?.completion_tokens_details?.reasoning_tokens ?? null,
      costRub: typeof cost === "number" ? cost : null,
    });

    const choice = completion.choices[0];
    if (choice?.finish_reason === "length") {
      return fail("Модель достигла лимита токенов до завершения ответа.");
    }
    if (choice?.finish_reason !== "stop" || !choice.message.content) {
      return fail("Модель не вернула завершённый текстовый ответ.");
    }
    if (!hasExpectedFields(choice.message.content)) {
      return fail(
        "В ответе нет ожидаемого JSON с непустым summary и массивом tasks.",
      );
    }

    console.log("Polza.ai вернула ожидаемый JSON.");
    return 0;
  } catch (error) {
    if (error instanceof OpenAI.APIConnectionTimeoutError) {
      return fail("Истекло время ожидания ответа Polza.ai.");
    }
    if (error instanceof OpenAI.APIError && typeof error.status === "number") {
      return fail(`Polza.ai вернула HTTP ${error.status}.`);
    }
    return fail("Не удалось получить ответ от Polza.ai.");
  }
}

process.exitCode = await checkAi();
