"use client";

import { useChat } from "@ai-sdk/react";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  documentUrl,
  statusLabel,
  type SearchArgs,
  type SearchResponse,
  type ZanDocument,
} from "@/app/lib/zan";

type ToolPart = {
  type: string;
  state?: string;
  toolName?: string;
  input?: unknown;
  output?: unknown;
  errorText?: string;
};

type SearchOutput =
  | ({ ok: true } & SearchResponse)
  | { ok: false; error: string };

const SUGGESTIONS = [
  "Что такое санитарно-защитная зона?",
  "Найди закон о персональных данных",
  "Действующий Налоговый кодекс РК",
  "Қазақстан Республикасының Еңбек кодексі",
];

export default function Home() {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error, stop } = useChat();
  const scrollRef = useRef<HTMLDivElement>(null);

  const isStreaming = status === "submitted" || status === "streaming";

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, status]);

  function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;
    sendMessage({ text: trimmed });
    setInput("");
  }

  return (
    <div className="flex flex-1 flex-col bg-zinc-50 dark:bg-zinc-950">
      <header className="border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/80">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <div>
            <h1 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              Law Helper · zan.gov.kz
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Поиск по нормативно-правовым актам Республики Казахстан
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-medium uppercase tracking-wide text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
            beta
          </span>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
          {messages.length === 0 ? (
            <EmptyState onPick={submit} />
          ) : (
            messages.map((m) => <MessageBubble key={m.id} message={m} />)
          )}

          {isStreaming && messages[messages.length - 1]?.role === "user" && (
            <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
              <Spinner /> Ассистент думает…
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
              Ошибка: {error.message}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <form
          className="mx-auto flex max-w-3xl items-end gap-2 px-4 py-4 sm:px-6"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit(input);
              }
            }}
            rows={1}
            placeholder="Задайте вопрос про законодательство РК…"
            className="min-h-[44px] max-h-40 flex-1 resize-none rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-100 dark:focus:ring-zinc-100/10"
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={stop}
              className="h-11 rounded-xl border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:hover:bg-zinc-800"
            >
              Стоп
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="h-11 rounded-xl bg-zinc-900 px-4 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Отправить
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="flex flex-col items-center gap-6 py-16 text-center">
      <div className="rounded-2xl bg-zinc-900 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-zinc-50 dark:bg-zinc-50 dark:text-zinc-900">
        Law Helper
      </div>
      <div className="max-w-md space-y-2">
        <h2 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          Спросите про законы Казахстана
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Помощник ищет документы в официальной базе{" "}
          <a
            href="https://zan.gov.kz"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2"
          >
            zan.gov.kz
          </a>{" "}
          и ссылается на оригиналы.
        </p>
      </div>
      <div className="grid w-full gap-2 sm:grid-cols-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onPick(s)}
            className="rounded-xl border border-zinc-200 bg-white px-3 py-3 text-left text-sm text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: { role: string; parts: ToolPart[] } }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`flex max-w-[85%] flex-col gap-2 ${
          isUser ? "items-end" : "items-start"
        }`}
      >
        {message.parts.map((part, idx) => {
          if (part.type === "text") {
            const text = (part as ToolPart & { text?: string }).text ?? "";
            return (
              <div
                key={idx}
                className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  isUser
                    ? "whitespace-pre-wrap bg-zinc-900 text-zinc-50 dark:bg-zinc-50 dark:text-zinc-900"
                    : "bg-white text-zinc-900 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-50 dark:ring-zinc-800"
                }`}
              >
                {isUser ? text : <Markdown>{text}</Markdown>}
              </div>
            );
          }
          if (part.type === "tool-search_documents") {
            return <SearchToolCall key={idx} part={part} />;
          }
          return null;
        })}
      </div>
    </div>
  );
}

function SearchToolCall({ part }: { part: ToolPart }) {
  const args = (part.input ?? {}) as Partial<SearchArgs>;
  const isLoading =
    part.state === "input-streaming" ||
    part.state === "input-available" ||
    part.state === "executing";

  return (
    <div className="w-full rounded-xl border border-zinc-200 bg-white p-3 text-xs text-zinc-700 ring-1 ring-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800/60">
      <div className="mb-2 flex items-center gap-2">
        {isLoading ? <Spinner /> : <SearchIcon />}
        <span className="font-medium text-zinc-900 dark:text-zinc-100">
          Поиск в zan.gov.kz
        </span>
        {args.search ? (
          <span className="truncate rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
            {args.search}
          </span>
        ) : null}
        {args.language ? (
          <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] uppercase text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            {args.language}
          </span>
        ) : null}
      </div>

      {part.state === "output-error" && (
        <div className="text-red-700 dark:text-red-300">
          Ошибка инструмента: {part.errorText}
        </div>
      )}

      {part.state === "output-available" && part.output ? (
        <SearchResults output={part.output as SearchOutput} language={args.language ?? "rus"} />
      ) : null}
    </div>
  );
}

function SearchResults({
  output,
  language,
}: {
  output: SearchOutput;
  language: "rus" | "kaz";
}) {
  if (!output.ok) {
    return (
      <div className="text-red-700 dark:text-red-300">Ошибка: {output.error}</div>
    );
  }

  if (output.list.length === 0) {
    return (
      <div className="text-zinc-500 dark:text-zinc-400">Документы не найдены.</div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="text-zinc-500 dark:text-zinc-400">
        Найдено: {output.documentsFound.toLocaleString("ru-RU")}. Показаны первые{" "}
        {output.list.length}.
      </div>
      <ol className="flex flex-col gap-2">
        {output.list.map((doc) => (
          <DocumentCard key={doc.id} doc={doc} language={language} />
        ))}
      </ol>
    </div>
  );
}

function DocumentCard({
  doc,
  language,
}: {
  doc: ZanDocument;
  language: "rus" | "kaz";
}) {
  const title = doc.summary?.[language] ?? doc.summary?.rus ?? doc.summary?.kaz ?? "—";
  const requisites =
    doc.requisites?.[language] ?? doc.requisites?.rus ?? doc.requisites?.kaz ?? "";
  const status = statusLabel(doc.status);
  const isExpired = doc.status === "yts";

  return (
    <li className="rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 dark:border-zinc-800 dark:bg-zinc-950/40">
      <a
        href={documentUrl(doc.id, language)}
        target="_blank"
        rel="noreferrer"
        className="block font-medium text-zinc-900 hover:underline dark:text-zinc-50"
      >
        {title}
      </a>
      {requisites && (
        <div className="mt-1 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
          {requisites}
        </div>
      )}
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px]">
        <span
          className={`rounded px-1.5 py-0.5 font-medium ${
            isExpired
              ? "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
              : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
          }`}
        >
          {status}
        </span>
        {doc.actTypes?.map((t) => (
          <span
            key={t}
            className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
          >
            {t}
          </span>
        ))}
        {doc.stateAgencyApprovalDate && (
          <span className="text-zinc-500 dark:text-zinc-500">
            {doc.stateAgencyApprovalDate}
          </span>
        )}
      </div>
    </li>
  );
}

function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-chat">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children: c }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-zinc-900 underline underline-offset-2 hover:text-zinc-700 dark:text-zinc-50 dark:hover:text-zinc-300"
            >
              {c}
            </a>
          ),
          code: ({ className, children: c, ...rest }) => {
            const isBlock = /\n/.test(String(c ?? ""));
            if (isBlock) {
              return (
                <pre className="my-2 overflow-x-auto rounded-lg bg-zinc-100 p-3 text-xs text-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
                  <code className={className} {...rest}>
                    {c}
                  </code>
                </pre>
              );
            }
            return (
              <code
                className="rounded bg-zinc-100 px-1 py-0.5 font-mono text-[0.85em] text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100"
                {...rest}
              >
                {c}
              </code>
            );
          },
          table: ({ children: c }) => (
            <div className="my-2 overflow-x-auto">
              <table className="w-full border-collapse text-xs">{c}</table>
            </div>
          ),
          th: ({ children: c }) => (
            <th className="border border-zinc-200 bg-zinc-50 px-2 py-1 text-left font-medium dark:border-zinc-800 dark:bg-zinc-900">
              {c}
            </th>
          ),
          td: ({ children: c }) => (
            <td className="border border-zinc-200 px-2 py-1 align-top dark:border-zinc-800">
              {c}
            </td>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

function Spinner() {
  return (
    <span
      className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900 dark:border-zinc-700 dark:border-t-zinc-100"
      aria-hidden
    />
  );
}

function SearchIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}
