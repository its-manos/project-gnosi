#!/usr/bin/env node
// Phone-size screenshot of the local Expo web preview (see ../SKILL.md).
//
// Usage, from the repository root, with `npx expo start --web --port 8082` running:
//   node .claude/skills/screen-polish/scripts/preview-shot.cjs <out.png> [options]
// Options:
//   --size 393x852       viewport in points (default: Manos's iPhone)
//   --scale 1            deviceScaleFactor; use 2 for images a person will see
//   --tap <testID>       press an element by testID after Home loads (repeatable)
//   --label <name>       press an element by its accessibility label (repeatable,
//                        in order with --tap), for pressables without a testID
//   --daily 0:6,1:5      also seed daily-quiz results: days ago and correct answers
//                        (legacy history, which the guest DailyStore migrates)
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
  console.error("usage: preview-shot.cjs <out.png> [--size WxH] [--scale N] [--tap testID]... [--label name]... [--seed doc.json] [--daily 0:6,1:5] [--wait ms] [--url URL]");
  process.exit(2);
}
const option = (name, fallback) => { const i = args.indexOf("--" + name); return i > 0 ? args[i + 1] : fallback; };
const taps = args.flatMap((value, i) => value === "--tap" ? [["id", args[i + 1]]]
  : value === "--label" ? [["label", args[i + 1]]] : []);
const [width, height] = option("size", "393x852").split("x").map(Number);
const scale = Number(option("scale", "1"));
const wait = Number(option("wait", "5000"));
const url = option("url", "http://localhost:8082");
const seed = option("seed", "");
const daily = option("daily", "");
// Legacy daily history accepts any question IDs; score is 100 per correct answer.
const athensKey = daysAgo => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Athens", year: "numeric",
  month: "2-digit", day: "2-digit" }).format(new Date(Date.now() - daysAgo * 86400000));
const history = daily ? JSON.stringify(daily.split(",").map(pair => {
  const [ago, correct] = pair.split(":").map(Number);
  return { dateKey: athensKey(ago), questionIds: [1, 2, 3, 4, 5, 6, 7].map(q => "q" + q + "-" + ago),
    answers: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(i => [String(i), 0])), correctCount: correct, score: correct * 100 };
})) : "";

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
  if (seed || history) {
    // Once per run: the welcome guide is done and the guest stores load the seeded documents.
    await page.addInitScript(([doc, dailyHistory]) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("@gnosi/welcome-v1", "done");
      if (doc) localStorage.setItem("@gnosi/learning-v2/guest", doc);
      if (dailyHistory) localStorage.setItem("@gnosi/daily-challenge-history-v1", dailyHistory);
    }, [seed ? fs.readFileSync(seed, "utf8") : "", history]);
  }
  await page.goto(url, { waitUntil: "commit", timeout: 180000 });
  const skip = page.getByRole("button", { name: "Παράλειψη οδηγού" });
  const home = page.locator('[data-testid="home-game-dashboard"]');
  await Promise.race([skip.waitFor({ timeout: 90000 }), home.waitFor({ timeout: 90000 })]);
  if (await skip.isVisible()) { await page.waitForTimeout(800); await skip.click(); }
  await home.waitFor({ timeout: 30000 });
  for (const [kind, value] of taps) {
    await page.waitForTimeout(600);
    await (kind === "id" ? page.locator(`[data-testid="${value}"]`) : page.getByLabel(value, { exact: true })).first().click();
  }
  await page.waitForTimeout(wait);
  await page.screenshot({ path: out });
  await browser.close();
  console.log("saved", out);
})().catch(error => { console.error(error.message); process.exit(1); });
