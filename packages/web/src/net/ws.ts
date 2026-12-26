import { decodeEvent } from "@talesauce/shared";
import { useStore } from "../store/store.js";

export function connectWs(onStatus: (ok: boolean) => void) {
  let ws: WebSocket;
  let retry: number | undefined,
    closed = false,
    backoff = 500;

  const open = () => {
    ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host + "/ws");
    ws.onmessage = (m) => {
      const e = decodeEvent(String(m.data));
      if (closed || !e) return;
      useStore.getState().ingest(e);
      if (e.type === "hello") {
        backoff = 500;
        onStatus(true);
      }
    };
    ws.onclose = () => {
      if (closed) return;
      onStatus(false);
      retry = window.setTimeout(open, backoff);
      backoff = Math.min(backoff * 2, 8000);
    };
    ws.onerror = () => ws.close();
  };
  open();
  return () => {
    closed = true;
    window.clearTimeout(retry);
    ws.close();
  };
}
