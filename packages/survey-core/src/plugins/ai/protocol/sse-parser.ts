import { AIStreamEvent } from "./types";

const knownEvents = ["status", "tool_call", "ask_user", "reply", "assistant", "error", "done"];

// One SSE frame ("event: x\ndata: {...}"). Unknown event names and comments are ignored: a newer server may
// send events this client does not know.
export function parseSSEFrame(frame: string): AIStreamEvent {
  let eventName = "message";
  const data: Array<string> = [];
  frame.split(/\r?\n/).forEach(line => {
    if (!line || line[0] === ":") return;
    const colon = line.indexOf(":");
    const field = colon < 0 ? line : line.substring(0, colon);
    let value = colon < 0 ? "" : line.substring(colon + 1);
    if (value[0] === " ") value = value.substring(1);
    if (field === "event") eventName = value;
    if (field === "data") data.push(value);
  });
  if (knownEvents.indexOf(eventName) < 0 || data.length === 0) return undefined;
  try {
    const payload = JSON.parse(data.join("\n"));
    if (!payload || typeof payload !== "object") return undefined;
    payload.type = eventName;
    return payload;
  } catch{
    return undefined;
  }
}

// Reads text/event-stream from a fetch body. Frames may be split anywhere, inside a UTF-8 character too:
// TextDecoder in stream mode keeps the partial bytes.
export async function parseSSE(stream: ReadableStream<Uint8Array>, onEvent: (e: AIStreamEvent) => void, signal?: AbortSignal): Promise<void> {
  const reader = stream.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  const flush = (final: boolean) => {
    for (;;) {
      const match = /\r?\n\r?\n/.exec(buffer);
      if (!match) break;
      const frame = buffer.substring(0, match.index);
      buffer = buffer.substring(match.index + match[0].length);
      const event = parseSSEFrame(frame);
      if (!!event) onEvent(event);
    }
    if (final && buffer.trim()) {
      const event = parseSSEFrame(buffer);
      buffer = "";
      if (!!event) onEvent(event);
    }
  };
  try {
    for (;;) {
      if (!!signal && signal.aborted) throw new DOMException("Aborted", "AbortError");
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      flush(false);
    }
    buffer += decoder.decode();
    flush(true);
  } finally {
    try { reader.releaseLock(); } catch{ /* the stream is gone */ }
  }
}
