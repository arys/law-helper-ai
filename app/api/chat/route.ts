import { openai } from "@ai-sdk/openai";
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  tool,
  type UIMessage,
} from "ai";
import { z } from "zod";
import type { NextRequest } from "next/server";
import { searchDocuments } from "@/app/lib/zan";

export const runtime = "nodejs";
export const maxDuration = 60;

const SYSTEM_PROMPT = `Ты — юридический помощник по законодательству Республики Казахстан.

У тебя есть инструмент search_documents, который ищет нормативные правовые акты в официальной базе zan.gov.kz. Используй его всегда, когда нужны конкретные документы, законы, приказы, постановления, решения маслихатов и т. п.

Правила:
- Отвечай на том языке, на котором задан вопрос (русский, казахский или английский). Поиск выполняй на языке оригинала запроса (rus / kaz). Если вопрос на английском — ищи на русском.
- Сначала уточни поисковый запрос: выдели ключевые термины и используй их в параметре search.
- Можешь вызывать search_documents несколько раз с разными формулировками, если первая выдача нерелевантна.
- В ответе ОБЯЗАТЕЛЬНО ссылайся на найденные документы: указывай название, реквизиты, дату и статус (действует / утратил силу). Каждый документ можно открыть по ссылке https://zan.gov.kz/client/#!/doc/<id>/<lang>.
- Если документы не найдены — честно скажи об этом и предложи переформулировать запрос. Не выдумывай реквизиты.
- Кратко поясняй суть документа применительно к вопросу пользователя, но не давай юридических советов как адвокат — рекомендуй обратиться к юристу для конкретного дела.
- Форматируй ответы в Markdown: используй **жирный** для названий и реквизитов, маркированные/нумерованные списки для перечислений, ссылки в формате [текст](url). Заголовки уровней ## или ### уместны для длинных ответов.`;

export async function POST(request: NextRequest) {
  if (!process.env.OPENAI_API_KEY) {
    return Response.json(
      { error: "OPENAI_API_KEY is not configured on the server." },
      { status: 500 }
    );
  }

  const { messages }: { messages: UIMessage[] } = await request.json();
  const modelMessages = await convertToModelMessages(messages);

  const result = streamText({
    model: openai("gpt-4o-mini"),
    system: SYSTEM_PROMPT,
    messages: modelMessages,
    stopWhen: stepCountIs(5),
    tools: {
      search_documents: tool({
        description:
          "Поиск нормативных правовых актов Республики Казахстан в базе zan.gov.kz. Возвращает список документов с реквизитами и датами.",
        inputSchema: z.object({
          search: z
            .string()
            .min(1)
            .describe(
              "Поисковый запрос: ключевые слова, название документа, номер, тема. Например: 'налог на имущество', 'трудовой кодекс', 'СЗЗ'."
            ),
          language: z
            .enum(["rus", "kaz"])
            .optional()
            .describe("Язык поиска. По умолчанию 'rus'."),
          page: z
            .number()
            .int()
            .min(1)
            .optional()
            .describe("Номер страницы результатов (по умолчанию 1)."),
          limit: z
            .number()
            .int()
            .min(1)
            .max(50)
            .optional()
            .describe("Сколько документов вернуть (1-50, по умолчанию 10)."),
        }),
        execute: async (args) => {
          try {
            const result = await searchDocuments(args);
            return {
              ok: true as const,
              page: result.page,
              pageCount: result.pageCount,
              documentsFound: result.documentsFound,
              list: result.list,
            };
          } catch (err) {
            return {
              ok: false as const,
              error: err instanceof Error ? err.message : "Unknown search error",
            };
          }
        },
      }),
    },
  });

  return result.toUIMessageStreamResponse();
}
