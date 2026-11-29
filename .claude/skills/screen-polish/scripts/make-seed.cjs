#!/usr/bin/env node
// Builds a guest learning document for preview-shot.cjs --seed, so a screen
// can be previewed with real-looking progress instead of a brand-new guest.
//
// Usage, from the repository root:
//   node .claude/skills/screen-polish/scripts/make-seed.cjs <out.json> \
//     --lessons ancient-athens,astronomy-introduction --days-ago 0,3 \
//     [--wrong 3] [--fixed 2]
// --lessons   completed lesson IDs (find them with npm run content:index)
// --days-ago  one per lesson: when it was completed; "-" leaves it undated,
//             like completions saved before activity dates were recorded
// --wrong     wrong answers still waiting for review
// --fixed     wrong answers already corrected
// Wrong answers have no saved choice, so detail lists say so.
const fs = require("node:fs");
const path = require("node:path");
const { load } = require(path.join(process.cwd(), "scripts/helpers/load-typescript.cjs"));

const args = process.argv.slice(2);
const out = args[0];
const option = (name, fallback) => { const i = args.indexOf("--" + name); return i > 0 ? args[i + 1] : fallback; };
if (!out || out.startsWith("--")) {
  console.error("usage: make-seed.cjs <out.json> --lessons id,id [--days-ago 0,1] [--wrong N] [--fixed N]");
  process.exit(2);
}
const lessons = option("lessons", "").split(",").filter(Boolean);
const daysAgo = option("days-ago", "").split(",");
const wrong = Number(option("wrong", "0")), fixed = Number(option("fixed", "0"));

const { mistakeCatalogue, mistakeKey } = load("src/knowledge/mistakes.ts");
const now = Date.now(), day = 86400000;
const doc = { schemaVersion: 1, clock: 10, progress: {}, bookmarks: {}, activity: {}, weeklyReviews: {}, rewards: {}, mistakes: {} };
lessons.forEach((id, i) => {
  doc.progress[id] = { stamp: [1, "seed"], value: { completed: true, attempt: null } };
  const ago = daysAgo[i];
  if (ago !== undefined && ago !== "-" && ago !== "")
    doc.activity["seed" + i] = { lessonId: id, at: now - Number(ago) * day, wasCompleted: false,
      correctCount: 3, questionCount: 4, quizKey: "seed" };
});
mistakeCatalogue.filter(item => item.question.type === "multiple-choice").slice(0, wrong + fixed).forEach((item, i) => {
  const at = now - (i + 1) * 3600000;
  doc.mistakes[mistakeKey(item.question)] = { questionId: item.question.id, version: item.question.version,
    correctAt: i < fixed ? at + 1000 : 0, wrong: { at, value: null } };
});
fs.writeFileSync(out, JSON.stringify({ format: 1, userId: null, doc, dirty: false }));
console.log("saved", out);
