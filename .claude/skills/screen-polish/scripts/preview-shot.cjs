#!/usr/bin/env node
// Phone-size screenshot of the local Expo web preview (see ../SKILL.md).
//
// Usage, from the repository root, with `npx expo start --web --port 8082` running:
//   node .claude/skills/screen-polish/scripts/preview-shot.cjs <out.png> [options]
// Options:
//   --size 393x852       viewport in points (default: Manos's iPhone)
//   --scale 1            deviceScaleFactor; use 2 for images a person will see
//   --tap <testID>       press an element by testID after Home loads (repeatable)
//   --wait 5000          ms to wait after the last step, for images and entrances
//   --url http://localhost:8082
//   --seed doc.json      start as a guest with this saved learning document
//                        (build one with make-seed.cjs) instead of a new guest
// A fresh browser profile is used each run, so the welcome guide is skipped first.
const path = require("node:path");
const fs = require("node:fs");

const args = process.argv.slice(2);
const out = args[0];
if (!out || out.startsWith("--")) {
  console.error("usage: preview-shot.cjs <out.png> [--size WxH] [--scale N] [--tap testID]... [--wait ms] [--url URL]");
  process.exit(2);
}
const option = (name, fallback) => { const i = args.indexOf("--" + name); return i > 0 ? args[i + 1] : fallback; };
const taps = args.flatMap((value, i) => value === "--tap" ? [args[i + 1]] : []);
const [width, height] = option("size", "393x852").split("x").map(Number);
const scale = Number(option("scale", "1"));
const wait = Number(option("wait", "5000"));
const url = option("url", "http://localhost:8082");
const seed = option("seed", "");

const chromeCandidates = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/opt/pw-browsers/chromium",
].filter(Boolean);
const executablePath = chromeCandidates.find(candidate => fs.existsSync(candidate));

(async () => {
  const { chromium } = require(path.join(process.cwd(), "node_modules/playwright-core"));
  const browser = await chromium.launch(executablePath ? { executablePath } : {});
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  // "load" can hang on slow remote images; the app's own readiness is checked below.
  if (seed) {
    // Once per run: the welcome guide is done and the guest store loads the seeded document.
    await page.addInitScript(doc => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("@gnosi/welcome-v1", "done");
      localStorage.setItem("@gnosi/learning-v2/guest", doc);
    }, fs.readFileSync(seed, "utf8"));
  }
  await page.goto(url, { waitUntil: "commit", timeout: 180000 });
  const skip = page.getByRole("button", { name: "Παράλειψη οδηγού" });
  const home = page.locator('[data-testid="home-game-dashboard"]');
  await Promise.race([skip.waitFor({ timeout: 90000 }), home.waitFor({ timeout: 90000 })]);
  if (await skip.isVisible()) { await page.waitForTimeout(800); await skip.click(); }
  await home.waitFor({ timeout: 30000 });
  for (const testID of taps) {
    await page.waitForTimeout(600);
    await page.locator(`[data-testid="${testID}"]`).first().click();
  }
  await page.waitForTimeout(wait);
  await page.screenshot({ path: out });
  await browser.close();
  console.log("saved", out);
})().catch(error => { console.error(error.message); process.exit(1); });
