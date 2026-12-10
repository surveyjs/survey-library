import { describe, test, expect } from "vitest";
import { parseSSE, parseSSEFrame } from "../../src/ai/protocol/sse-parser";
import { AIStreamEvent, AIToolCall } from "../../src/ai/protocol/types";

const enc = new TextEncoder();
function frame(e: any): string {
  const { type, ...rest } = e;
  return "event: " + type + "\ndata: " + JSON.stringify(rest) + "\n\n";
}
function streamOf(chunks: Array<Uint8Array>): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      chunks.forEach(c => controller.enqueue(c));
      controller.close();
    }
  });
}
const assistant = (calls: Array<AIToolCall>, sig = "sig") => ({ type: "assistant", message: { role: "assistant", toolCalls: calls, sig: sig } });
const done = { type: "done", stepsLeft: 5 };
// a value with 2- and 3-byte UTF-8 characters, built from char codes (the linter allows only ASCII literals)
const multiByteValue = "{" + String.fromCharCode(0x432, 0x43e, 0x437, 0x440, 0x430, 0x441, 0x442) + "} >= 18 " + String.fromCharCode(0x2713);

// The SurveyJS AI protocol: a server streams the events of one step as text/event-stream.
describe("AI protocol: SSE parser", () => {
  const events = [
    { type: "status", phase: "thinking" },
    { type: "tool_call", call: { id: "1", name: "set_property", args: { value: multiByteValue } } },
    assistant([{ id: "1", name: "set_property", args: {} }]),
    done,
  ];
  const text = ": comment\n\n" + events.map(frame).join("") + "event: future_event\ndata: {\"x\":1}\n\n";
  test("a stream split at every byte offset yields the same events (UTF-8 included)", async () => {
    const bytes = enc.encode(text);
    const expected: Array<AIStreamEvent> = [];
    await parseSSE(streamOf([bytes]), e => expected.push(e));
    expect(expected.map(e => e.type), "#1").toEqual(["status", "tool_call", "assistant", "done"]);
    expect((<any>expected[1]).call.args.value, "#2").toBe(multiByteValue);
    for (let i = 1; i < bytes.length; i++) {
      const got: Array<AIStreamEvent> = [];
      await parseSSE(streamOf([bytes.slice(0, i), bytes.slice(i)]), e => got.push(e));
      expect(got, "#3 at " + i).toEqual(expected);
    }
  });
  test("CRLF frames, unknown events and fields are ignored safely", () => {
    expect(parseSSEFrame("event: done\r\ndata: {\"stepsLeft\":1,\"extra\":true}"), "#1").toEqual({ type: "done", stepsLeft: 1, extra: true });
    expect(parseSSEFrame("event: unknown\ndata: {}"), "#2").toBeUndefined();
    expect(parseSSEFrame("event: done\ndata: not json"), "#3").toBeUndefined();
  });
});
