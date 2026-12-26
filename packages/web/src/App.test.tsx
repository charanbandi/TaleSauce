import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { App } from "./App.js";
import { useStore } from "./store/store.js";

it("opens the demo, switches islands, runs a task and resets without making a request", async () => {
  const root = createRoot(document.body.appendChild(document.createElement("div")));
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  history.replaceState(null, "", "?demo");
  const fetch = vi.spyOn(globalThis, "fetch");
  function button(label: string) {
    const el = Array.from(document.querySelectorAll("button")).find(
      (b) => b.textContent === label || b.ariaLabel === label,
    );
    if (!el) throw new Error("Expected button " + label);
    return el;
  }
  const click = async (label: string) => {
    await act(async () => button(label).click());
  };
  try {
    await act(async () => {
      root.render(<App />);
      await vi.dynamicImportSettled();
    });
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    expect(document.querySelectorAll("[data-actor]")).toHaveLength(4);
    expect(document.querySelectorAll("[data-poster]")).toHaveLength(2);
    expect(document.querySelector(".dock")?.textContent).toContain("Claude Code");
    await click("Hide controls");
    expect(document.querySelector(".scenic")).toBeTruthy();
    expect(button("Chat with Kai").disabled).toBe(true);
    await act(async () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(document.querySelector(".scenic")).toBeNull();
    await click("Hide controls");
    await click("Show controls");
    expect(button("Chat with Kai").disabled).toBe(false);
    await click("Office");
    expect(document.querySelectorAll("[data-actor]")).toHaveLength(2);
    await click("Night mode");
    expect(document.querySelector(".night")).toBeTruthy();
    await click("Chat with Kai");
    vi.useFakeTimers();
    await click("Run the tests");
    await act(async () => {
      vi.advanceTimersByTime(2500);
    });
    await click("Deny");
    await act(async () => {
      vi.advanceTimersByTime(9000);
    });
    expect(document.body.textContent).toContain("I skipped");
    await click("Close");
    await click("World settings");
    await click("Restart demo");
    await click("Confirm reset");
    expect(document.querySelectorAll("[data-actor]")).toHaveLength(4);
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    vi.useRealTimers();
    await act(async () => root.unmount());
    history.replaceState(null, "", "/");
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    useStore.getState().select(null);
  }
});
