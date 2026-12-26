import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright-core";

// Serve the exact artifact at the repository prefix without binding a port. Only
// static assets are allowed. A provider request or WebSocket always fails the job.
const root = resolve("packages/web/dist-pages");
const origin = "http://localhost/TaleSauce/";
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
};
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
async function openPage(width, height, webgl = true) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("websocket", (ws) => errors.push(ws.url()));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    const path = url.slice(origin.length).split("?")[0] || "index.html";
    const file = resolve(root, path);
    if (url.startsWith(origin) && file.startsWith(root + sep) && types[extname(file)]) {
      try {
        return await route.fulfill({ path: file, contentType: types[extname(file)] });
      } catch {}
    }
    errors.push(url);
    await route.abort();
  });
  if (!webgl)
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
  return page;
}
const ready = '.stage.ready [data-actor][style*="translate"]';
const button = (page, name) => page.getByRole("button", { name, exact: true });

// The GitHub Pages deployment always shows the app from this exact revision.
// The checked-in, self-contained previews still work before Chrome has run.
async function captureExamples() {
  const page = await openPage(1152, 756);
  for (const name of ["world", "question", "approval"]) {
    const example = name === "world" ? "" : "?example=" + name;
    await page.goto(origin + "demo.html" + example);
    await page.waitForSelector(ready);
    assert.equal(await page.locator(".stage.poster").count(), 0, "WebGL2 required for captures");
    if (name === "question") await button(page, "Tomatoes").waitFor();
    if (name === "approval") await button(page, "Allow").waitFor();
    await page.evaluate(() => document.fonts.ready);
    const image = await page.screenshot({ path: resolve(root, "media", name + ".png") });
    assert(image.length > 30000, "Missing content in " + name + " screenshot");
  }
  await page.close();
  assert.deepEqual(errors, []);
  const index = resolve(root, "index.html");
  const html = await readFile(index, "utf8");
  await writeFile(index, html.replaceAll("media/world.svg", "media/world.png"));
}

async function checkHome(width, height) {
  const page = await openPage(width, height);
  await page.goto(origin);
  await page.getByRole("heading", { name: "Watch your AI agents work." }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), "Homepage overflows at " + width);
  const cta = page.getByRole("link", { name: "Try the demo", exact: true });
  const bounds = await cta.boundingBox();
  assert(bounds && bounds.y + bounds.height < height, "Demo link should be visible without scrolling");
  const brand = await page.locator("header .brand").boundingBox();
  const tools = await page.locator("header .utilities").boundingBox();
  assert(brand.x + brand.width <= tools.x, "Header controls overlap");
  await button(page, "Night mode").click();
  assert(await page.locator(".night-art").isVisible());
  for (const name of ["question", "approval", "world"]) {
    await page.locator('[data-step="' + name + '"]').click();
    await page.locator("#capture").evaluate((image) => image.decode());
    assert.equal(await page.locator("#capture").getAttribute("src"), "media/" + name + ".png");
  }
  await page.locator(".screen").click();
  await button(page, "Close screenshot").click();
  await button(page, "Your agents").click();
  assert.match(await page.locator("#commands").innerText(), /\.env.example/);
  await button(page, "Demo").click();
  assert.match(await page.locator("#commands").innerText(), /npm run demo/);
  await page.locator('[data-step="question"]').click();
  await page.locator(".tour [data-demo]").click();
  await button(page, "Tomatoes").waitFor();
  assert(await page.locator(".shell.night").isVisible());
  await page.close();
  assert.deepEqual(errors, []);
  console.log("Homepage passed at", width, height);
}

async function checkDemo(width, height, webgl) {
  const page = await openPage(width, height, webgl);
  await page.goto(origin + "demo.html");
  await page.waitForSelector(ready);
  assert.equal(await page.locator("[data-actor]").count(), 4);
  if (webgl) {
    assert.equal(await page.locator(".stage.poster").count(), 0, "WebGL2 required for 3D check");
    const shot = await page.locator("canvas").screenshot();
    assert(shot.length > 12000, "Expected both islands to render");
  } else {
    await page.waitForFunction(() =>
      [...document.querySelectorAll("[data-poster]")].every((i) => i.naturalWidth > 0),
    );
    assert.equal(await page.locator("[data-poster]").count(), 2);
  }
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  for (const tag of await page.locator(".tag").all()) {
    const b = await tag.boundingBox();
    assert(b && b.x >= 0 && b.x + b.width <= width && b.y >= 0 && b.y + b.height <= height);
  }
  const click = (name) => button(page, name).click();
  await click("Hide controls");
  assert.equal(await page.locator("header").isVisible(), false);
  assert.equal(await page.locator(".tag").first().isVisible(), false);
  await page.keyboard.press("Escape");
  await button(page, "Hide controls").waitFor();
  await click("Night mode");
  await click("Office");
  await click("Chat with Kai");
  await click("Run the tests");
  await click("Allow");
  await page.getByText(/All three sample checks passed/).waitFor();
  await page.keyboard.press("Escape");
  await click("World");
  await click("Run locally");
  await page.getByText("Connect a provider").waitFor();
  assert.deepEqual(errors, []);
  console.log("Demo passed at", width, height, webgl ? "WebGL" : "fallback");
  await page.close();
}
try {
  await captureExamples();
  for (const [width, height] of [
    [1440, 900],
    [812, 1000],
    [390, 844],
    [320, 568],
  ]) {
    await checkHome(width, height);
  }
  for (const [width, height, webgl] of [
    [1440, 900, true],
    [390, 844, true],
    [360, 740, false],
  ]) {
    await checkDemo(width, height, webgl);
  }
} finally {
  await browser.close();
}
