export interface ParserHandlers {
  onToken: (text: string) => void;
  onQuestion: (text: string) => void;
  onResult: (text: string) => void;
}

const QUESTION = "❓QUESTION:";
const DONE = "✅DONE:";
const maxMarkerLen = Math.max(QUESTION.length, DONE.length);

/**
 * Parses an OpenAI-compatible SSE stream and accumulates assistant text,
 * watching for the QUESTION / DONE protocol markers. Markers may be split
 * across chunks, so we scan the running buffer. At end(), if no marker fired,
 * the accumulated text is emitted as the result (fallback so agents never hang).
 */
export class OpenClawStreamParser {
  private lineBuf = ""; // SSE line assembly
  private text = ""; // accumulated assistant content
  private emitted = 0; // how many chars of this.text have been emitted as tokens
  private resolved = false;
  private marker?: string;

  constructor(private h: ParserHandlers) {}

  push(chunk: string): void {
    this.lineBuf += chunk;
    const lines = this.lineBuf.split("\n");
    this.lineBuf = lines.pop() ?? "";
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (data === "[DONE]" || data === "") continue;
      let delta = "";
      try {
        delta = JSON.parse(data)?.choices?.[0]?.delta?.content ?? "";
      } catch {
        continue; // skip malformed line
      }
      if (typeof delta === "string" && delta) this.consume(delta);
    }
  }

  /** Returns the length of the longest suffix of this.text that is a prefix of either marker. */
  private holdbackLen(): number {
    const t = this.text;
    const max = Math.min(maxMarkerLen, t.length);
    for (let L = max; L >= 1; L--) {
      const suf = t.slice(t.length - L);
      if (QUESTION.startsWith(suf) || DONE.startsWith(suf)) return L;
    }
    return 0;
  }

  private consume(delta: string): void {
    if (this.resolved) return;
    this.text += delta;
    // A marker may arrive before its payload. Hold the payload until end()
    // while continuing to stream every character preceding the marker.
    if (this.marker) return;
    const rest = this.text.slice(this.emitted);
    const marker = rest.match(/❓QUESTION:|✅DONE:/);
    this.marker = marker?.[0];
    const safeEnd = marker ? this.emitted + marker.index! : this.text.length - this.holdbackLen();
    if (safeEnd > this.emitted) this.h.onToken(this.text.slice(this.emitted, safeEnd));
    this.emitted = safeEnd;
  }

  end(): void {
    if (this.resolved) return;
    if (this.lineBuf) this.push("\n");
    this.resolved = true;
    if (this.marker) {
      const payload = this.text
        .slice(this.emitted + this.marker.length)
        .split("\n")[0]
        .trim();
      if (this.marker === QUESTION) this.h.onQuestion(payload || "Could you clarify the task?");
      else this.h.onResult(payload);
    } else {
      if (this.text.length > this.emitted) this.h.onToken(this.text.slice(this.emitted));
      this.h.onResult(this.text.trim());
    }
  }
}
