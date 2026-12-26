import { copyFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";

// Vite produces the demo first. Keep it at the same directory depth so its relative
// chunk, audio and image URLs also work under a GitHub Pages repository prefix.
const dir = new URL("../packages/web/dist-pages/", import.meta.url);
const source = (path) => new URL(path, import.meta.url);
const output = (path) => new URL(path, dir);
const page = await readFile(source("index.html"), "utf8");
const landing = page
  .replaceAll("../assets/favicon.svg", "./favicon.svg")
  .replaceAll("../media/", "media/")
  .replace(/data-demo\s+href="\.\.\/TaleSauce\.html"/g, 'data-demo href="./demo.html"')
  .replaceAll("../TaleSauce.html", "./TaleSauce.html");
if (!landing.includes('href="./demo.html"')) throw Error("Landing page has no demo link");

await mkdir(output("media/"), { recursive: true });
for (const file of [
  "styles.css",
  "main.js",
  "media/watch.svg",
  "media/agents.svg",
  "media/wordmark.svg",
  "media/instrument-sans.woff2",
  "media/world.svg",
  "media/question.svg",
  "media/approval.svg",
]) {
  await copyFile(source(file), output(file));
}
for (const file of ["media/hero.webp", "media/hero-night.webp"]) {
  await copyFile(source("../" + file), output(file));
}
await rename(output("index.html"), output("demo.html"));
await writeFile(output("index.html"), landing);
console.log("Built the TaleSauce homepage, interactive demo and offline download.");
