// The same page works from a checkout, the built folder, and a project subpath on Pages.
const theme = document.querySelector(".theme");
const capture = document.querySelector("#capture");
const enlarge = document.querySelector(".screen");
const viewer = document.querySelector("dialog");
const steps = document.querySelectorAll("[data-step]");
const explanation = document.querySelector(".explanation");
const tryExample = document.querySelector(".tour [data-demo]");
const examples = {
  world: {
    alt: capture.alt,
    text: explanation.textContent.trim(),
  },
  question: {
    alt: "Willow asks what to plant in the last sunny row. Tomatoes and pumpkins are available replies.",
    text: "Willow pauses at the garden gate to ask what to plant. Choose tomatoes or pumpkins, or type a reply of your own.",
  },
  approval: {
    alt: "Kai asks for permission to run npm test. The conversation offers Allow and Deny.",
    text: "Kai asks before running npm test. Review the command, then allow it or decline. The demo simulates either choice.",
  },
};
const screenshotURL = capture.getAttribute("src");
const demoURL =
  location.protocol === "file:"
    ? document.querySelector("[data-download]").getAttribute("href")
    : tryExample.getAttribute("href");
document.querySelector(".steps").hidden = false;
document.querySelector(".mode").hidden = false;

function linkDemo() {
  const night = theme.getAttribute("aria-pressed") === "true";
  const step = document.querySelector('[data-step][aria-pressed="true"]').dataset.step;
  for (const link of document.querySelectorAll("[data-demo]")) {
    const query = new URLSearchParams();
    if (night) query.set("night", "1");
    if (link === tryExample && step !== "world") query.set("example", step);
    link.href = demoURL + (query.size ? "?" + query : "");
  }
}
theme.hidden = false;
theme.addEventListener("click", () => {
  const night = document.body.classList.toggle("night");
  theme.setAttribute("aria-pressed", String(night));
  theme.title = night ? "Switch to day" : "Switch to night";
  document.querySelector('meta[name="theme-color"]').content = night ? "#111938" : "#a4defb";
  linkDemo();
});
linkDemo();

function press(group, target) {
  for (const button of group) button.setAttribute("aria-pressed", String(button === target));
}
for (const button of steps) {
  button.addEventListener("click", () => {
    press(steps, button);
    const step = button.dataset.step;
    const { alt, text } = examples[step];
    explanation.textContent = text;
    capture.alt = alt;
    capture.src = screenshotURL.replace("world.", step + ".");
    enlarge.href = capture.src;
    linkDemo();
  });
}

enlarge.addEventListener("click", (event) => {
  if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  const image = viewer.querySelector("img");
  image.src = capture.src;
  image.alt = capture.alt;
  viewer.showModal();
  // At phone widths, start the enlarged view on the relevant conversation.
  const pan = viewer.querySelector(".pan");
  pan.scrollLeft = steps[0].getAttribute("aria-pressed") === "true" ? 0 : pan.scrollWidth;
});
viewer.addEventListener("click", (event) => {
  if (event.target === viewer) viewer.close();
});

const modes = document.querySelectorAll("[data-mode]");
const commands = document.querySelector("#commands");
const commandNote = document.querySelector("#command-note");
const copy = document.querySelector(".copy");
const status = document.querySelector("#copy-status");
const base = commands.textContent.trim().split("\n").slice(0, -1);
let timer;
function resetCopy() {
  clearTimeout(timer);
  copy.querySelector("span").textContent = "Copy";
  status.textContent = "";
}
for (const button of modes) {
  button.addEventListener("click", () => {
    resetCopy();
    press(modes, button);
    const live = button.dataset.mode === "live";
    const launch = live ? ["cp -n .env.example .env"] : ["npm run demo"];
    commands.textContent = [...base, ...launch].join("\n");
    commandNote.textContent = live
      ? "Enable a provider in .env, then start with npm run dev. For Codex CLI, sign in and set CODEX_ENABLED=true."
      : "Open the local address printed by Vite.";
  });
}
copy.hidden = false;
copy.addEventListener("click", async () => {
  resetCopy();
  const snippet = commands.textContent;
  try {
    await navigator.clipboard.writeText(snippet);
    if (commands.textContent !== snippet) return;
    copy.querySelector("span").textContent = "Copied";
    status.textContent = "Commands copied.";
  } catch {
    if (commands.textContent !== snippet) return;
    const range = document.createRange();
    range.selectNodeContents(commands);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copy.querySelector("span").textContent = navigator.platform.startsWith("Mac") ? "⌘ C" : "Ctrl C";
    status.textContent = "Commands selected. Copy them with the keyboard.";
  }
  timer = setTimeout(resetCopy, 3000);
});
