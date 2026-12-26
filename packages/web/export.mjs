// Compile the same demo as one portable document. All dependencies live in the file.
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { readFile, writeFile, mkdir, readdir, copyFile } from "node:fs/promises";
import { extname } from "node:path";

const mime = {
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
};
async function inline(path) {
  const type = mime[extname(path)];
  if (!type) throw new Error("Missing media type for " + path);
  return "data:" + type + ";base64," + (await readFile(path)).toString("base64");
}

// Include just the short loops in the portable build. The web app streams the originals.
const media = {
  "favicon.svg": await inline("../../assets/favicon.svg"),
  "world/farm.webp": await inline("../../assets/world/farm.webp"),
  "world/office.webp": await inline("../../assets/world/office.webp"),
  "audio/ambient-farm.m4a": await inline("portable/ambient-farm.m4a"),
  "audio/ambient-office.mp3": await inline("portable/ambient-office.m4a"),
};
for (const file of await readdir("../../assets/audio")) {
  if (file.endsWith(".ogg")) media["audio/" + file] = await inline("../../assets/audio/" + file);
}

const result = await build({
  mode: "showcase",
  publicDir: false,
  configFile: false,
  plugins: [react()],
  build: {
    write: false,
    lib: { entry: "src/main.tsx", formats: ["iife"], name: "TaleSauce" },
    minify: "esbuild",
  },
  define: { "process.env.NODE_ENV": JSON.stringify("production"), __MEDIA__: "window.TALESAUCE_MEDIA" },
});
const files = (Array.isArray(result) ? result[0] : result).output;
const js = files.find((f) => f.type === "chunk").code;
const css = files.find((f) => f.fileName.endsWith(".css")).source;
const licenses = await Promise.all(
  (await readdir("../../assets/licenses")).map((f) => readFile("../../assets/licenses/" + f, "utf8")),
);
const template = await readFile("index.html", "utf8");
const entry = /<script\b[^>]*\bsrc="\/src\/main\.tsx"[^>]*>\s*<\/script>/;
if (!entry.test(template)) throw new Error("Could not locate the app entry in index.html");
const html = template
  .replace(/<div id="local-launch"[^>]*>[\s\S]*?<\/div>/, "")
  .replaceAll("../../assets/favicon.svg", media["favicon.svg"])
  .replace("../../media/hero.webp", await inline("../../media/hero.webp"))
  .replace("</head>", () => "<style>" + css + "</style></head>")
  .replace(
    entry,
    () =>
      "<script>window.TALESAUCE_MEDIA=" +
      JSON.stringify(media) +
      ";" +
      js.replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace("</body>", () => "<!--\n" + licenses.join("\n") + "\n--></body>");
if (/<(?:script|img|link)\b[^>]*(?:src|href)="(?!data:)/i.test(html)) {
  throw new Error("The standalone HTML still depends on an external file");
}

// Keep existing local bookmarks working.
await mkdir("offline", { recursive: true });
await writeFile("offline/TaleSauce.html", html);
await copyFile("offline/TaleSauce.html", "../../TaleSauce.html");
if (process.argv.includes("--pages")) {
  await copyFile("offline/TaleSauce.html", "dist-pages/TaleSauce.html");
}
console.log("Wrote TaleSauce.html at the project root (" + (Buffer.byteLength(html) / 1e6).toFixed(2) + " MB)");
