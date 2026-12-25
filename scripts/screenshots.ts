/*
 * Captures the main story of each component from the static Storybook build in
 * en, id and ar (light theme, 480px viewport) and joins the three locales side
 * by side into docs/screenshots/<Component>.png.
 *
 * Run with `pnpm screenshots`, which builds Storybook first. Node runs this
 * file directly (type stripping), so it uses only erasable TypeScript syntax.
 */
import { createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { chromium, type Browser, type Page } from "playwright";

const root = path.join(import.meta.dirname, "..");
const staticDir = path.join(root, "storybook-static");
const outDir = path.join(root, "docs", "screenshots");

/** Component name → story id of its main story, and how to find the component on the canvas. */
const components: { name: string; story: string; selector: string }[] = [
  { name: "RiskBadge", story: "components-riskbadge--default", selector: "#storybook-root > *" },
  // The dialog is modal, so it sits in the top layer, not inside #storybook-root's box.
  { name: "ConfirmAction", story: "components-confirmaction--default", selector: "dialog[open]" },
  { name: "AgentPlan", story: "components-agentplan--default", selector: "#storybook-root > *" },
  { name: "ActionTimeline", story: "components-actiontimeline--default", selector: "#storybook-root > *" },
  { name: "ActionReceipt", story: "components-actionreceipt--default", selector: "#storybook-root > *" },
  // Only the bar, not the demo button above it.
  { name: "UndoBar", story: "components-undobar--default", selector: "#storybook-root section" },
  { name: "AssumptionNote", story: "components-assumptionnote--default", selector: "#storybook-root section" },
  { name: "HandoffPrompt", story: "components-handoffprompt--default", selector: "#storybook-root section" },
];

const locales = [
  { code: "en", name: "English", note: "" },
  { code: "id", name: "Bahasa Indonesia", note: "" },
  { code: "ar", name: "العربية", note: " (RTL)" },
] as const;

const viewport = { width: 480, height: 1000 };
const scale = 2; // device pixels per CSS pixel, so the images stay sharp on GitHub
const margin = 12; // CSS px kept around the component, so focus rings and shadows are not cut off

const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
};

/** Serves storybook-static on a free local port. */
function serve(dir: string): Promise<Server> {
  const server = createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
    let file = path.join(dir, urlPath);
    if (!file.startsWith(dir)) {
      res.writeHead(403).end();
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, "index.html");
    if (!existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": mime[path.extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

/** Screenshot of one story in one locale, cropped to the component plus a small margin. */
async function capture(page: Page, base: string, story: string, selector: string, locale: string): Promise<Buffer> {
  // embed=true turns off autoplay, so play functions (which click Stop, Undo, …) do not run
  // and the story is captured in its initial state.
  await page.goto(`${base}/iframe.html?id=${story}&viewMode=story&embed=true&globals=locale:${locale};theme:light`);
  const target = page.locator(selector).first();
  await target.waitFor({ state: "visible" });
  await page.waitForFunction(`document.documentElement.lang === ${JSON.stringify(locale)}`);
  await page.evaluate("document.fonts.ready");
  // Keep the margin around a modal dialog on the page background instead of the scrim.
  await page.addStyleTag({ content: "dialog::backdrop { background: transparent !important; }" });
  // A story can leave focus on a control; the screenshot shows the resting state.
  await page.evaluate("document.activeElement instanceof HTMLElement && document.activeElement.blur()");

  const box = await target.boundingBox();
  if (!box) throw new Error(`${story} (${locale}): ${selector} has no bounding box`);
  const x = Math.max(0, box.x - margin);
  const y = Math.max(0, box.y - margin);
  // fullPage lets the clip reach below the viewport when a component is taller than it.
  return page.screenshot({
    fullPage: true,
    clip: {
      x,
      y,
      width: Math.min(viewport.width, box.x + box.width + margin) - x,
      height: box.y + box.height + margin - y,
    },
  });
}

/** Lays the three locale screenshots out side by side on a temporary page and screenshots it. */
async function combine(browser: Browser, shots: Buffer[]): Promise<Buffer> {
  const tokens = readFileSync(path.join(root, "src", "tokens", "tokens.css"), "utf8");
  const columns = shots
    .map((png, i) => {
      const { code, name, note } = locales[i];
      // PNG header: width is a big-endian uint32 at byte 16. Shown at CSS size (the PNGs are ${scale}x).
      const width = png.readUInt32BE(16) / scale;
      return `<figure>
        <figcaption>${code.toUpperCase()} · <bdi lang="${code}">${name}</bdi>${note}</figcaption>
        <img src="data:image/png;base64,${png.toString("base64")}" width="${width}" alt="">
      </figure>`;
    })
    .join("");
  const html = `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<style>
${tokens}
body { margin: 0; background: var(--atk-surface-subtle); font-family: var(--atk-font-sans); }
#sheet { display: inline-flex; align-items: flex-start; gap: 16px; padding: 16px; }
figure { margin: 0; display: flex; flex-direction: column; gap: 8px; }
figcaption { font-size: var(--atk-text-sm); font-weight: 600; color: var(--atk-text-muted); }
bdi[lang="ar"] { font-family: var(--atk-font-arabic); }
img { display: block; background: var(--atk-bg); border: 1px solid var(--atk-border); border-radius: var(--atk-radius-lg); }
</style>
</head>
<body><div id="sheet">${columns}</div></body>
</html>`;

  const page = await browser.newPage({ viewport: { width: 1600, height: 800 }, deviceScaleFactor: scale });
  await page.setContent(html);
  await page.waitForFunction("[...document.images].every((img) => img.complete && img.naturalWidth > 0)");
  const png = await page.locator("#sheet").screenshot();
  await page.close();
  return png;
}

async function main() {
  if (!existsSync(path.join(staticDir, "iframe.html"))) {
    throw new Error("storybook-static not found: run `pnpm build-storybook` first (or use `pnpm screenshots`).");
  }
  mkdirSync(outDir, { recursive: true });

  const server = await serve(staticDir);
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      viewport,
      deviceScaleFactor: scale,
      colorScheme: "light",
      reducedMotion: "reduce", // --atk-duration-* drop to 0ms, so nothing is mid-animation
    });
    const page = await context.newPage();
    // A fixed clock keeps UndoBar's time left at its starting value, so the images are reproducible.
    await page.clock.setFixedTime(new Date("2026-12-01T09:30:00Z"));
    for (const { name, story, selector } of components) {
      const shots: Buffer[] = [];
      for (const { code } of locales) shots.push(await capture(page, base, story, selector, code));
      const file = path.join(outDir, `${name}.png`);
      writeFileSync(file, await combine(browser, shots));
      console.log(`✓ ${path.relative(root, file)}`);
    }
    await context.close();
  } finally {
    await browser.close();
    server.close();
  }
}

await main();
