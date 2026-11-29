#!/usr/bin/env node
// Export a hand-drawn faceted SVG to the Gnosi icon spec (docs/visual-identity.md):
// subject fitted to 176px with an 8px transparent margin, 192x192 WebP at
// quality 0.85, encoded by Chrome so alpha is kept.
//
// Usage, from the repository root:
//   node .claude/skills/screen-polish/scripts/export-icon.cjs <in.svg> <out.webp> [preview.png]
// The optional preview shows the icon at 40, 64 and 192px on the Midnight Atlas background.
const fs = require("node:fs");
const path = require("node:path");

const [input, output, preview] = process.argv.slice(2);
if (!input || !output) {
  console.error("usage: export-icon.cjs <in.svg> <out.webp> [preview.png]");
  process.exit(2);
}
const executablePath = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/opt/pw-browsers/chromium"].filter(Boolean).find(candidate => fs.existsSync(candidate));

(async () => {
  const { chromium } = require(path.join(process.cwd(), "node_modules/playwright-core"));
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  const page = await browser.newPage();
  await page.setContent("<html><body style='margin:0;background:#101827'></body></html>");
  const dataUrl = await page.evaluate(async source => {
    const image = new Image();
    image.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(source)));
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 192; canvas.height = 192;
    canvas.getContext("2d").drawImage(image, 8, 8, 176, 176);
    return canvas.toDataURL("image/webp", 0.85);
  }, fs.readFileSync(input, "utf8"));
  fs.writeFileSync(output, Buffer.from(dataUrl.split(",")[1], "base64"));
  if (preview) {
    await page.setContent(`<html><body style="margin:0;background:#101827;display:flex;gap:24px;align-items:center;padding:16px">
      <img src="${dataUrl}" width="40"><img src="${dataUrl}" width="64"><img src="${dataUrl}" width="192"></body></html>`);
    await page.setViewportSize({ width: 380, height: 224 });
    await page.waitForTimeout(200);
    await page.screenshot({ path: preview });
  }
  await browser.close();
  console.log("wrote", output, fs.statSync(output).size, "bytes");
})().catch(error => { console.error(error.message); process.exit(1); });
