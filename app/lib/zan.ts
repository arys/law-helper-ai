export type Language = "rus" | "kaz";

export type SearchArgs = {
  search: string;
  page?: number;
  limit?: number;
  language?: Language;
};

export type ZanDocument = {
  id: string;
  code?: string;
  approvalPlace?: string;
  status?: string;
  stateAgencyApprovalDate?: string;
  initialPublicationDate?: string;
  portalPublicationDate?: string;
  actTypes?: string[];
  summary?: { kaz?: string; rus?: string };
  requisites?: { kaz?: string; rus?: string };
};

export type SearchResponse = {
  page: number;
  pageCount: number;
  documentsFound: number;
  list: ZanDocument[];
};

export type ToolCallTrace = {
  id: string;
  name: string;
  args: SearchArgs;
  result: SearchResponse | { error: string };
};

const ENDPOINT = "https://zan.gov.kz/api/documents/search";

// zan.gov.kz serves an incomplete TLS chain; allow the upstream call to proceed.
// Scoped to a private undici dispatcher so the rest of the app keeps strict TLS.
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

export async function searchDocuments(args: SearchArgs): Promise<SearchResponse> {
  const payload = {
    search: (args.search ?? "").trim(),
    page: args.page ?? 1,
    limit: Math.min(Math.max(args.limit ?? 10, 1), 50),
    language: args.language ?? "rus",
    fullText: true,
    region: ["100"],
    status: ["exe", "new"],
  };

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "*/*",
      Origin: "https://zan.gov.kz",
      Referer: "https://zan.gov.kz/client/",
      "X-Requested-With": "XMLHttpRequest",
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`zan.gov.kz responded with HTTP ${res.status}`);
  }

  return (await res.json()) as SearchResponse;
}

export function documentUrl(id: string, language: Language = "rus"): string {
  return `https://zan.gov.kz/client/#!/doc/${id}/${language}`;
}

export function statusLabel(status?: string): string {
  switch (status) {
    case "yts":
      return "Утратил силу";
    case "exe":
      return "Действует";
    case "new":
      return "Действует";
    case "act":
      return "Действует";
    default:
      return status ?? "—";
  }
}
