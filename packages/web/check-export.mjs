// Run only the just-built demo in a DOM with no GPU, external resources, or backend.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { JSDOM, VirtualConsole } from "jsdom";

const output = new URL("../../TaleSauce.html", import.meta.url);
const html = await readFile(output, "utf8");
const staticView = new JSDOM(html);
const intro = staticView.window.document;
assert.equal(intro.querySelector("h1")?.textContent.trim(), "TaleSauce");
assert.match(intro.querySelector(".islands").src, /^data:image\/webp;base64,/);
assert(!intro.querySelector("script[src], link[rel=stylesheet], #local-launch"));
for (const sheet of intro.querySelectorAll("style")) {
  assert(!/url\((?!["']?data:)/.test(sheet.textContent), "Found an external CSS dependency");
}
staticView.window.close();

const errors = [];
const consoleCapture = new VirtualConsole();
for (const event of ["jsdomError", "error"]) {
  consoleCapture.on(event, (error) => errors.push(String(error).slice(0, 250)));
}
const dom = new JSDOM(html, {
  url: output.href,
  pretendToBeVisual: true,
  runScripts: "dangerously",
  virtualConsole: consoleCapture,
  beforeParse(window) {
    window.fetch = window.WebSocket = function () {
      errors.push("Attempted to contact a server");
      throw new Error(errors.at(-1));
    };
    window.matchMedia = () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
    window.ResizeObserver = class {
      constructor(callback) {
        this.callback = callback;
      }
      observe() {
        this.callback([{ contentRect: { width: 390, height: 510 } }]);
      }
      disconnect() {}
    };
    window.HTMLCanvasElement.prototype.getContext = () => null;
    window.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    window.HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  },
});
const doc = dom.window.document;
async function waitFor(selector) {
  for (let i = 0; i < 150; i++) {
    assert.deepEqual(errors, []);
    const element = doc.querySelector(selector);
    if (element) return element;
    await delay(20);
  }
  assert.fail("Missing from the exported demo: " + selector);
}
try {
  await waitFor(".stage.poster.ready [data-actor][style*='translate']");
  assert.equal(doc.querySelectorAll("[data-actor]").length, 4);
  assert.equal(doc.querySelectorAll("[data-poster]").length, 2);
  for (const image of doc.images) assert(image.src.startsWith("data:image/"));
  for (const name of ["ambient-farm.m4a", "ambient-office.mp3"]) {
    assert.match(dom.window.TALESAUCE_MEDIA["audio/" + name], /^data:audio\/mp4;base64,/);
  }
  (await waitFor('[aria-label="Hide controls"]')).click();
  (await waitFor('.scenic [aria-label="Show controls"]')).click();
  (await waitFor('.shell:not(.scenic) [aria-label="Chat with Willow"]')).click();
  const chat = await waitFor("dialog[open] .suggestions");
  assert.match(chat.textContent, /Plan a garden/);
  assert.deepEqual(errors, []);
  console.log("Verified the standalone HTML, local media, scene controls and chat.");
} finally {
  dom.window.close();
}
