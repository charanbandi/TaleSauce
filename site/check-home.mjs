// Check the generated page before deployment, even on machines without Chrome.
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { JSDOM, VirtualConsole } from "jsdom";

const root = new URL("../packages/web/dist-pages/", import.meta.url);
const html = await readFile(new URL("index.html", root), "utf8");
const script = await readFile(new URL("main.js", root), "utf8");
const inlined = html.replace(/<script src="main.js" defer><\/script>/, "");
const errors = [];
const capture = new VirtualConsole();
capture.on("jsdomError", (error) => errors.push(error.message));
for (const origin of ["https://example.test/TaleSauce/", root.href]) {
  const dom = new JSDOM(inlined, { url: origin, runScripts: "outside-only", virtualConsole: capture });
  const { window } = dom;
  const doc = window.document;
  const get = (selector) => {
    const element = doc.querySelector(selector);
    assert(element, "Missing " + selector);
    return element;
  };
  try {
    let copied;
    window.navigator.clipboard = {
      writeText: async (text) => {
        copied = text;
      },
    };
    window.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    window.eval(script);
    assert(!get(".theme").hidden);
    const demo = new URL(origin.startsWith("file:") ? "TaleSauce.html" : "demo.html", origin);
    for (const link of doc.querySelectorAll("[data-demo]")) assert.equal(link.href, demo.href);
    for (const node of doc.querySelectorAll("img[src], link[href], a[href]")) {
      const url = node.src ?? node.href;
      if (url.startsWith("https://github.com/charanbandi/")) continue;
      assert(url.startsWith(origin), "Escaped the project path: " + url);
      const path = url.slice(origin.length).split("#")[0];
      if (path) await access(new URL(path, root));
    }
    get(".theme").click();
    assert.equal(get(".theme").getAttribute("aria-pressed"), "true");
    for (const name of ["question", "approval", "world"]) {
      get('[data-step="' + name + '"]').click();
      const image = get("#capture");
      assert(image.src.includes("/media/" + name + "."));
      await access(new URL(image.getAttribute("src"), root));
      const url = new URL(get(".tour [data-demo]").href);
      assert.equal(url.searchParams.get("example"), name === "world" ? null : name);
      assert.equal(url.searchParams.get("night"), "1");
      assert.equal(get(".actions [data-demo]").href, demo.href + "?night=1");
    }
    get(".screen").click();
    assert(get("dialog").open);
    assert.equal(get("dialog img").src, get("#capture").src);
    get('[data-mode="live"]').click();
    get(".copy").click();
    await Promise.resolve();
    assert.match(copied, /cp -n \.env.example \.env/);
    get('[data-mode="demo"]').click();
    assert.match(get("#commands").textContent, /npm run demo/);
    assert.deepEqual(errors, []);
  } finally {
    window.close();
  }
}
console.log("Verified local and hosted links, artwork, tour, night mode and setup commands.");
