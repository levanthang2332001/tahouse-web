import type { Agent } from "undici";
import { getBackendUrl } from "@/lib/backend/config";

type ApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
};

/**
 * Bug root cause (Node runtime only):
 * Next.js/Node `fetch` uses undici with a default **connect** timeout of 10s.
 * Opening BE in the browser works (longer timeout / already warm), but the
 * server-side BFF call fails with ConnectTimeoutError → FE returns 502.
 * AbortController alone does NOT raise undici's connect timeout.
 * On Cloudflare Workers the platform `fetch` is used instead (no socket-level agent there).
 */
const BACKEND_TIMEOUT_MS = 60_000;
const BACKEND_RETRIES = 1;

export type BackendHttpInit = {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
};

/** True inside the Cloudflare Workers runtime (workerd). */
function isWorkersRuntime(): boolean {
  return typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
}

let nodeAgent: Agent | undefined;

/**
 * Raw HTTP call to the backend, bypassing the Next fetch cache.
 * Node (next dev / next start): undici with long timeouts. Workers: the platform fetch.
 */
export async function backendHttp(url: string, init: BackendHttpInit = {}): Promise<Response> {
  if (isWorkersRuntime()) {
    // Same semantics as undici on Node: a raw request Next does not see. Through Next's patched fetch, a
    // backend call inside an ISR page (e.g. store settings in the root layout) would mark it dynamic and
    // fail with "Page changed from static to dynamic at runtime". Caching is done explicitly (unstable_cache).
    const rawFetch = (fetch as typeof fetch & { _nextOriginalFetch?: typeof fetch })._nextOriginalFetch ?? fetch;
    return rawFetch(url, init);
  }
  const undici = await import("undici");
  nodeAgent ??= new undici.Agent({
    connectTimeout: BACKEND_TIMEOUT_MS,
    headersTimeout: BACKEND_TIMEOUT_MS,
    bodyTimeout: BACKEND_TIMEOUT_MS,
  });
  const res = await undici.fetch(url, { ...init, dispatcher: nodeAgent });
  return res as unknown as Response;
}

export function isRetryableFetchError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const message = `${error.name} ${error.message}`.toLowerCase();
  const cause =
    error.cause instanceof Error
      ? `${error.cause.name} ${error.cause.message}`.toLowerCase()
      : "";
  const haystack = `${message} ${cause}`;
  return (
    haystack.includes("timeout") ||
    haystack.includes("connect") ||
    haystack.includes("fetch failed") ||
    haystack.includes("econnreset") ||
    haystack.includes("enotfound") ||
    haystack.includes("abort")
  );
}

export async function backendFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const base = getBackendUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${base}${normalizedPath}`;

  let lastError: unknown;

  for (let attempt = 0; attempt <= BACKEND_RETRIES; attempt += 1) {
    try {
      const res = await backendHttp(url, {
        method: init?.method,
        headers: init?.headers as Record<string, string> | undefined,
        body: init?.body as string | undefined,
      });

      if (!res.ok) {
        throw new Error(
          `Backend request failed (${res.status}): ${normalizedPath}`,
        );
      }

      const json = (await res.json()) as ApiEnvelope<T>;
      return json.data;
    } catch (error) {
      lastError = error;
      if (attempt >= BACKEND_RETRIES || !isRetryableFetchError(error)) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 800));
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error(`Backend request failed: ${normalizedPath}`);
}
