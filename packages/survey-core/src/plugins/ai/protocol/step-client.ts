import { AIErrorBody, AIStepRequest, AIStreamEvent } from "./types";
import { parseSSE } from "./sse-parser";

export type AIFetch = (url: string, init: any) => Promise<any>;

export function isAIAbortError(e: any): boolean {
  return !!e && (e.name === "AbortError" || e.code === 20);
}

// The transport of the agent loop's steps: AIStepClient asks an AI server, AILocalStepClient (service/) runs the
// step in the browser. Both report the events of the server's stream (PROTOCOL.md, section 9).
export interface IAIStepClient {
  send(request: AIStepRequest, options: { signal?: AbortSignal, headers?: { [name: string]: string } },
    onEvent: (e: AIStreamEvent) => void): Promise<void>;
}

// POSTs one step and reports the stream's events. An HTTP error with an error body becomes an "error" event,
// a network failure LLM_UNAVAILABLE. An abort is rethrown, so the loop tells Stop from a failure.
export class AIStepClient implements IAIStepClient {
  constructor(private serviceUrl: string, private fetchFunc?: AIFetch) { }
  private getFetch(): AIFetch {
    if (!!this.fetchFunc) return this.fetchFunc;
    return (url: string, init: any) => fetch(url, init);
  }
  public getStepUrl(): string {
    const url = this.serviceUrl || "";
    return url.replace(/\/+$/, "") + "/step";
  }
  public async send(request: AIStepRequest, options: { signal?: AbortSignal, headers?: { [name: string]: string } },
    onEvent: (e: AIStreamEvent) => void): Promise<void> {
    let response: any;
    try {
      response = await this.getFetch()(this.getStepUrl(), {
        method: "POST",
        headers: Object.assign({ "Content-Type": "application/json", "Accept": "text/event-stream" }, options.headers || {}),
        body: JSON.stringify(request),
        signal: options.signal,
      });
    } catch(e) {
      if (isAIAbortError(e)) throw e;
      onEvent({ type: "error", error: { code: "LLM_UNAVAILABLE", message: "Network error: " + ((e && e.message) || String(e)) } });
      return;
    }
    if (!response.ok) {
      onEvent({ type: "error", error: await readErrorBody(response) });
      return;
    }
    if (!response.body) {
      onEvent({ type: "error", error: { code: "INTERNAL", message: "The AI server returned no stream." } });
      return;
    }
    await parseSSE(response.body, onEvent, options.signal);
  }
}

async function readErrorBody(response: any): Promise<AIErrorBody> {
  let body: any = undefined;
  try { body = await response.json(); } catch{ body = undefined; }
  if (!!body && typeof body.code === "string") return body;
  const status = response.status;
  const code = status === 401 || status === 403 ? "AUTH_FAILED" : status === 429 ? "RATE_LIMITED" : status >= 500 ? "LLM_UNAVAILABLE" : "INVALID_REQUEST";
  return { code: code, message: "HTTP " + status };
}
