import { vi, expect, it, afterEach } from "vitest";
import { connectWs } from "./ws.js";
import { api } from "./rest.js";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("marks the client live only after the snapshot and stops reconnecting after unmount", () => {
  const sockets: FakeSocket[] = [];
  class FakeSocket {
    onmessage?: (message: { data: string }) => void;
    onclose?: () => void;
    constructor() {
      sockets.push(this);
    }
    close() {
      this.onclose?.();
    }
  }
  vi.useFakeTimers();
  vi.stubGlobal("WebSocket", FakeSocket);
  const status = vi.fn();
  const stop = connectWs(status);
  expect(status).not.toHaveBeenCalled();
  sockets[0].onmessage?.({ data: JSON.stringify({ type: "hello", agents: [] }) });
  expect(status).toHaveBeenLastCalledWith(true);
  sockets[0].close();
  expect(status).toHaveBeenLastCalledWith(false);
  vi.advanceTimersByTime(500);
  expect(sockets).toHaveLength(2);
  sockets[1].close();
  stop();
  vi.runAllTimers();
  expect(sockets).toHaveLength(2);
});

it("rejects a failed save with the server's explanation", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ error: "Invalid folder" }), { status: 400 })),
  );
  await expect(
    api.save({ name: "Kai", brainKind: "codex", environment: "office", workingDir: "." }),
  ).rejects.toThrow("Invalid folder");
});
