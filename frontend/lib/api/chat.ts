import type { ChatMessage } from "@/lib/types/chat";

export async function streamChat(
  message: string,
  history: ChatMessage[],
  onChunk: (content: string) => void,
  options: { sessionId?: string; onSessionId?: (id: string) => void } = {},
): Promise<string> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history, sessionId: options.sessionId }),
  });

  if (!res.ok || !res.body) {
    throw new Error("Không thể kết nối chatbot tư vấn");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      full = appendSseChunk(full, line, onChunk, options.onSessionId);
    }
  }

  if (buffer.trim()) {
    full = appendSseChunk(full, buffer, onChunk, options.onSessionId);
  }

  return full;
}

function appendSseChunk(
  full: string,
  line: string,
  onChunk: (content: string) => void,
  onSessionId?: (id: string) => void,
): string {
  if (!line.startsWith("data: ")) return full;

  const payload = line.slice(6).trim();
  if (!payload || payload === "[DONE]") return full;

  try {
    const parsed = JSON.parse(payload) as { content?: string; sessionId?: string };
    // The backend announces its chat session first, so the next question continues it
    if (typeof parsed.sessionId === "string") onSessionId?.(parsed.sessionId);
    if (parsed.content) {
      const next = full + parsed.content;
      onChunk(next);
      return next;
    }
  } catch {
    // Skip malformed SSE chunks
  }

  return full;
}
