const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { load } = require("./helpers/load-typescript.cjs");
const jsx = (type, props) => ({ type, props });
const nodes = tree => tree && typeof tree === "object"
  ? [tree, ...[tree.props?.children].flat(Infinity).flatMap(nodes)] : [];
const text = tree => typeof tree === "string" || typeof tree === "number"
  ? String(tree) : Array.isArray(tree) ? tree.map(text).join("")
  : tree && typeof tree === "object" ? text(tree.props?.children) : "";
const node = (tree, testID) => nodes(tree).find(n => n.props.testID === testID);
const button = (tree, label) => nodes(tree).find(n => n.type === "Pressable" && text(n).includes(label));
const style = n => Object.assign({}, ...[n.props.style].flat(Infinity).filter(s => s && typeof s === "object"));
const source = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

let slots = [], cursor = 0, fontScale = 1, windowWidth = 390;
const react = {
  useState: init => {
    const i = cursor++;
    if (!(i in slots)) slots[i] = typeof init === "function" ? init() : init;
    return [slots[i], value => { slots[i] = typeof value === "function" ? value(slots[i]) : value; }];
  },
  useMemo: fn => fn(),
};
const native = {
  View: "View", Text: "Text", Pressable: "Pressable", ScrollView: "ScrollView",
  StyleSheet: { create: value => value, hairlineWidth: 0.5 },
  useWindowDimensions: () => ({ height: 810, width: windowWidth, fontScale }),
};
const { readingLessons: lessons, readingCategoriesWithLessons: categories, getReadingCategoryLessons } = load("src/data/readingCatalogue.ts");
const knowledge = { revised:4,total:12,pending:[], due: [], categories: [
  { id: "history", mastered: 3, total: 8 },
  { id: "science", mastered: 1, total: 4 },
] };
let knowledgeReady = true;
let learning = { ready: true, mistakeSession: null, activity: {}, weeklyReviews: {}, knowledgeReviews: {} };
let daily = { doc: {} }, dailyDates = [], today = "2026-11-26";
const common = {
  react, "react/jsx-runtime": { jsx, jsxs: jsx },
  "../utils/screenLayout": { availableScreenHeight: (viewport, window) => viewport > 0 ? viewport : Math.max(0, window - 130), stableLayoutHeight: (old, next) => next > 0 && Math.abs(old - next) >= 1 ? next : old }, "react-native": native,
  "../components/KnowledgeMastery": { __esModule: true, default: "Mastery" },
  "../components/AppBackground": { __esModule: true, default: "AppBackground" },
  "../components/HomeMotion": { MotionView: "MotionView", MotionPressable: "MotionPressable", MotionXpCircle: "MotionXpCircle", MotionCounter: "MotionCounter" },
  "./HomeMotion": { MotionView: "MotionView", MotionPressable: "MotionPressable" },
  "../components/ProgressReview": { __esModule: true, default: "ProgressReview" },
  "../components/ProgressWeekStrip": { __esModule: true, default: "ProgressWeekStrip" },
  "../components/ProgressWorlds": { __esModule: true, default: "ProgressWorlds" },
  "./ProgressMotion": { ProgressBarFill: "ProgressBarFill" },
  "./ProgressTrack": { __esModule: true, default: "ProgressTrack" },
  "./worldIcons/categoryIconMap": { getCategoryWorldIcon: id => id === "history" ? "HistoryArt" : undefined },
  "react-native-svg": { __esModule: true, default: "Svg", Circle: "Circle", Path: "Path" },
  "../components/SyncStatus": { __esModule: true, default: "SyncStatus" },
  "../components/LearningActivityPanel": { CategoryProgress: "Categories" },
  "../hooks/useMistakesModel": { useMistakesModel: () => ({ model: knowledge, ready: knowledgeReady }) },
  "../hooks/useAthensDate": { useAthensDate: () => today },
  "../state/LearningSession": { useLearningDataSnapshot: () => learning, useDailyDataSnapshot: () => daily },
  "../utils/dailySyncDocument": { dailyHistory: () => dailyDates.map(dateKey => ({ dateKey })) },
};
const Progress = load("src/screens/ProgressScreen.tsx", common).default;
const Insights = load("src/screens/LearningInsightsScreen.tsx", common).default;
let review = 0, opened = [], insights = [], backs = 0, worlds = [];
let props = {
  onOpenInsights: view => insights.push(view),
  onKnowledgeReview: () => review++,
  onOpenWorld: id => worlds.push(id),
  completedLessons: lessons.slice(0, 7),
  totalLessonCount: lessons.length,
  lessonProgressLoaded: true,
};
const render = () => { cursor = 0; return Progress(props); };

// Screen: three sections and one caption, no repeated totals.
let tree = render();
assert.equal(tree.type, "View", "Progress is a fixed page on ordinary phones");
assert.ok(node(tree, "progress-fixed-dashboard"));
assert.ok(nodes(tree).some(n => n.type === "AppBackground"), "shared atlas backdrop stays mounted");
assert.deepEqual(nodes(tree).filter(n => ["ProgressWeekStrip", "ProgressWorlds", "ProgressReview"].includes(n.type)).map(n => n.type),
  ["ProgressWeekStrip", "ProgressWorlds", "ProgressReview"], "week, worlds, then review");
assert.equal(text(node(tree, "progress-caption")), "Ολοκλήρωσες 7 από τα " + lessons.length + " μαθήματα.");
assert.ok(!text(tree).includes("%"), "no percentage ring repeats the lesson count");
assert.ok(!text(tree).includes("Προφίλ"), "the Profile tab is not repeated as a button");
assert.ok(!/[✦◇↗]/.test(source("src/screens/ProgressScreen.tsx")), "no typed glyph icons");
const worldsNode = nodes(tree).find(n => n.type === "ProgressWorlds");
worldsNode.props.onOpenWorld("history");
assert.deepEqual(worlds, ["history"], "a world row opens that world");
const reviewNode = nodes(tree).find(n => n.type === "ProgressReview");
reviewNode.props.onReview(); reviewNode.props.onOpenMistakes();
assert.equal(review, 1); assert.deepEqual(insights, ["knowledge"], "all mistakes open the knowledge detail");
const gaps = nodes(node(tree, "progress-fixed-dashboard")).filter(n => n.type === "View" && n.props.pointerEvents === "none" && style(n).flexGrow !== undefined);
assert.equal(gaps.length, 3, "three spacers between four blocks");
assert.ok(gaps.every(n => style(n).maxHeight <= 30), "spare height stays capped, never space-between");
props = { ...props, lessonProgressLoaded: false }; tree = render();
assert.equal(text(node(tree, "progress-caption")), "Φόρτωση προόδου…", "loading never shows a false zero");
props = { ...props, lessonProgressLoaded: true, completedLessons: [] }; tree = render();
assert.ok(!text(node(tree, "progress-caption")).includes("0"), "a new player sees no 0 από N");

// Layout budget: dense below 700pt, scroll only when content cannot fit.
const { progressLayout, progressNeededHeight } = load("src/utils/progressLayout.ts");
assert.equal(progressLayout(790, 2).dense, false);
assert.equal(progressLayout(560, 2).dense, true);
assert.equal(progressLayout(560, 2).scroll, false, "a small phone fits two worlds");
assert.ok(progressNeededHeight(2, false) + 30 <= 790 / 1.1, "393x852 keeps 30pt slack with 10% larger text");
assert.equal(progressLayout(440, 2).scroll, true, "very short screens scroll instead of clipping");
assert.equal(progressLayout(790, 2, 1.6).scroll, true, "large accessibility text scrolls");
node(tree, "progress-shell").props.onLayout({ nativeEvent: { layout: { height: 440 } } });
tree = render();
assert.ok(node(tree, "progress-scroll"), "short viewport renders the scroll container");
slots = [];
props = { ...props, completedLessons: lessons.slice(0, 7) };

// Worlds: artwork rows; untouched worlds show their size, not 0 από N.
const ProgressWorlds = load("src/components/ProgressWorlds.tsx", common).default;
const first = categories[0], firstLessons = getReadingCategoryLessons(first.id);
let worldTree = ProgressWorlds({ completedLessons: firstLessons.slice(0, 2), ready: true, onOpenWorld: id => worlds.push(id) });
assert.equal(nodes(worldTree).filter(n => n.type === "MotionPressable").length, categories.length);
assert.equal(text(node(worldTree, "progress-world-count-" + first.id)), "2 από " + firstLessons.length);
const other = categories.find(c => c.id !== first.id);
assert.equal(text(node(worldTree, "progress-world-count-" + other.id)), getReadingCategoryLessons(other.id).length + " μαθήματα");
assert.equal(nodes(node(worldTree, "progress-world-" + other.id)).find(n => n.type === "ProgressBarFill").props.percent, 0);
assert.match(node(worldTree, "progress-world-" + first.id).props.accessibilityLabel, /2 από \d+ μαθήματα ολοκληρωμένα/);
node(worldTree, "progress-world-" + other.id).props.onPress();
assert.equal(worlds.at(-1), other.id);
worldTree = ProgressWorlds({ completedLessons: [...firstLessons], ready: true, onOpenWorld() {} });
assert.equal(text(node(worldTree, "progress-world-count-" + first.id)), "Ολοκληρώθηκε");
worldTree = ProgressWorlds({ completedLessons: [], ready: false, onOpenWorld() {} });
assert.equal(text(node(worldTree, "progress-world-count-" + first.id)), "—");

// Review: a card only when something waits; otherwise a quiet line.
const ProgressReview = load("src/components/ProgressReview.tsx", common).default;
let reviews = [], lists = [];
const reviewProps = { onReview: () => reviews.push(1), onOpenMistakes: () => lists.push(1) };
knowledge.pending = [{}, {}, {}]; knowledge.revised = 2; knowledge.total = 5;
let reviewTree = ProgressReview(reviewProps);
assert.ok(node(reviewTree, "progress-review-due"));
assert.ok(text(reviewTree).includes("3 λάθη για επανάληψη"));
assert.ok(text(reviewTree).includes("Έχεις διορθώσει 2 λάθη ως τώρα."));
node(reviewTree, "progress-review-start").props.onPress(); node(reviewTree, "progress-review-all").props.onPress();
assert.deepEqual([reviews.length, lists.length], [1, 1]);
knowledge.pending = [{}]; knowledge.revised = 0;
assert.ok(text(ProgressReview(reviewProps)).includes("1 λάθος για επανάληψη"));
learning = { ...learning, mistakeSession: { quiz: { completed: false } } };
assert.ok(text(ProgressReview(reviewProps)).includes("Συνέχισε την επανάληψη"), "a saved review session takes priority");
learning = { ...learning, mistakeSession: null };
knowledge.pending = []; knowledge.revised = 5; knowledge.total = 5;
reviewTree = ProgressReview(reviewProps);
assert.ok(!node(reviewTree, "progress-review-due"), "no card when nothing waits");
assert.ok(text(reviewTree).includes("Κανένα λάθος σε αναμονή"));
knowledge.revised = 0; knowledge.total = 0;
assert.ok(node(ProgressReview(reviewProps), "progress-review-empty"));
knowledgeReady = false;
assert.ok(text(ProgressReview(reviewProps)).includes("Φόρτωση"));
knowledgeReady = true; knowledge.pending = []; knowledge.revised = 4; knowledge.total = 12;

// Week strip: Monday to Sunday, learning days lit, today marked, future never lit.
const ProgressWeekStrip = load("src/components/ProgressWeekStrip.tsx", common).default;
learning = { ...learning, activity: {
  a: { lessonId: "x", at: Date.parse("2026-11-23T10:00:00Z") },
  b: { lessonId: "y", at: Date.parse("2026-11-26T10:00:00Z") },
} };
dailyDates = ["2026-11-24", "2026-11-28"];
let weekTree = ProgressWeekStrip({});
assert.ok(node(weekTree, "progress-day-lit-2026-11-23"));
assert.ok(node(weekTree, "progress-day-lit-2026-11-24"));
assert.ok(!node(weekTree, "progress-day-lit-2026-11-25"));
assert.ok(node(weekTree, "progress-day-lit-2026-11-26"));
assert.ok(!node(weekTree, "progress-day-lit-2026-11-28"), "a future date is never lit");
assert.equal(nodes(node(weekTree, "progress-week-days")).filter(n => /^progress-day-20/.test(n.props.testID ?? "")).length, 7);
assert.equal(text(node(weekTree, "progress-week-count")), "3 ημέρες");
assert.equal(node(weekTree, "progress-week-days").props.accessibilityLabel,
  "Αυτή την εβδομάδα: 3 ημέρες μάθησης, Δευτέρα, Τρίτη και Πέμπτη");
assert.equal(style(node(weekTree, "progress-day-2026-11-26")).borderWidth, 2, "today has its own ring");
learning = { ...learning, activity: {} }; dailyDates = [];
weekTree = ProgressWeekStrip({});
assert.ok(!node(weekTree, "progress-week-count"), "an empty week shows no 0 count");

// No endless motion on Progress.
for (const file of ["src/components/ProgressWeekStrip.tsx", "src/components/ProgressWorlds.tsx", "src/components/ProgressReview.tsx", "src/components/ProgressMotion.tsx"])
  assert.doesNotMatch(source(file), /withRepeat\(/, file + " has no looping animation");
assert.match(source("src/components/AppBackground.tsx"), /<HomeAtlasBackground showAmbientMotion=\{false\} \/>/,
  "shared backdrop reuses Home artwork without ambient loops");
console.log("Progress dashboard passed: week strip, world rows, review states, layout budget and wiring.");

const insightProps = {
  initialView: "knowledge", onViewChange: view => insights.push(view),
  onBack: () => backs++, onKnowledgeReview: () => review++,
  completedLessons: lessons.slice(0, 7),
  completedReadingLessonCount: 7,
  inProgressLessons: [],
  totalLessonCount: lessons.length,
  lessonProgressLoaded: true,
  onOpenLesson: id => opened.push(id),
};
slots = []; cursor = 0;
const renderInsights = () => { cursor = 0; return Insights(insightProps); };
tree = renderInsights();
assert.equal(tree.type, "View", "the detail page owns its own scrollable content");
assert.ok(node(tree, "learning-insights-screen"));
assert.ok(nodes(tree).some(n => n.type === "AppBackground"),
  "learning details reuse the same static Midnight Atlas artwork");
assert.ok(node(tree, "insights-overview"), "detail page leads with a compact mastery overview");
const overviewShell = node(tree, "insights-overview").props.style[0];
assert.equal(overviewShell.minHeight, 112, "both overview cards have matching compact height");
assert.equal(overviewShell.justifyContent, "center", "both progress summaries stay vertically balanced");
assert.equal(nodes(node(tree, "insights-overview")).filter(n => n.type === "Text").length, 4,
  "overview card has only its label, actual/total values and ring percent");
assert.equal(node(tree, "insights-review-action"), undefined,
  "the overview is strictly informational, with no action button");
assert.ok(text(node(tree, "insights-overview")).includes("4 / 12"),
  "overview uses actual mastered concepts, not read lesson count");
assert.ok(nodes(node(tree, "insights-ring")).some(n => n.type === "MotionXpCircle"
  && n.props.progress === 0.33), "mastery is visualized as a compact animated ring");
assert.ok(node(tree, "learning-insights-knowledge"), "knowledge details are identifiable");
assert.ok(nodes(tree).some(n => n.type === "Mastery"), "knowledge detail is available");
assert.ok(nodes(tree).some(n => n.type === "ScrollView"));
assert.equal(nodes(tree).find(n => n.type === "Mastery").props.mapOnly, true);
assert.equal(nodes(tree).find(n => n.type === "Mastery").props.detail, true,
  "dedicated knowledge page reveals all category rows without a secondary disclosure");
assert.equal(nodes(tree).find(n => n.type === "Mastery").props.singleColumn, false,
  "normal-width phones use the two-column subject tile design");
assert.ok(!text(node(tree, "insights-overview")).includes("Η ανάγνωση είναι η αρχή."),
  "normal mastery state has no repetitive explanatory paragraph");
assert.ok(!nodes(tree).some(n => n.type === "Categories"));
button(tree, "Ανάγνωση").props.onPress();
tree = renderInsights();
assert.ok(node(tree, "learning-insights-reading"));
assert.ok(text(node(tree, "insights-overview")).includes("7 / " + lessons.length),
  "reading overview retains real completed lesson count");
assert.equal(node(tree, "insights-overview").props.style[0], overviewShell,
  "reading and knowledge use the exact same dimensions and layout");
assert.equal(node(tree, "insights-overview").props.style[1].backgroundColor, "#192A35",
  "reading retains its original teal-themed surface");
assert.equal(nodes(node(tree, "insights-overview")).filter(n => n.type === "Text").length, 4,
  "reading overview also shows no explanatory subtitle or button");
assert.ok(nodes(node(tree, "insights-ring")).some(n => n.type === "MotionXpCircle"
  && n.props.stroke === "#8BCACB"), "reading uses a distinct teal progress ring");
assert.ok(nodes(tree).some(n => n.type === "Categories"), "reading detail is available");
assert.equal(nodes(tree).find(n => n.type === "Categories").props.detail, true,
  "reading categories use the detail-specific card layout");
assert.equal(nodes(tree).find(n => n.type === "Categories").props.singleColumn, false,
  "normal-width phones use matching teal tiles");
const readingTileSource = fs.readFileSync(require("node:path").join(__dirname, "../src/components/LearningActivityPanel.tsx"), "utf8");
assert.match(readingTileSource, /reading-all-subjects/);
assert.match(readingTileSource, /detail \? 4 : 3/,
  "reading details default to four focused subjects before expansion");
assert.ok(!text(node(tree, "insights-overview")).includes("Κάθε ολοκληρωμένο"),
  "non-empty reading state remains visually driven");
assert.ok(!nodes(tree).some(n => n.type === "Mastery"));
assert.ok(!text(tree).includes(lessons[6].title), "completed list starts collapsed");
assert.equal(node(tree, "insights-completed-toggle").props.accessibilityState.expanded, false,
  "completed list begins closed with an explicit accessibility state");
button(tree, "Ολοκληρωμένα μαθήματα").props.onPress();
tree = renderInsights();
assert.equal(node(tree, "insights-completed-toggle").props.accessibilityState.expanded, true,
  "the completed list announces its open state");
button(tree, lessons[6].title).props.onPress();
assert.equal(opened.at(-1), lessons[6].id, "all completed lessons remain reachable");
insightProps.inProgressLessons = lessons.slice(7, 9);
tree = renderInsights();
const unfinished = node(tree, "insights-in-progress");
assert.equal(nodes(unfinished).filter(item => item.type === "Pressable").length, 2);
button(unfinished, lessons[8].title).props.onPress();
assert.equal(opened.at(-1), lessons[8].id, "the reading history can resume any unfinished lesson");
button(tree, "Γνώσεις").props.onPress();
tree = renderInsights();
assert.ok(nodes(tree).some(n => n.type === "Mastery"), "switching back restores knowledge detail");
button(tree, "ΠΡΟΟΔΟΣ").props.onPress();
assert.equal(backs, 1);
assert.deepEqual(insights.slice(-2), ["reading", "knowledge"], "detail view changes persist in navigator");

slots = []; cursor = 0;
insightProps.initialView = "reading";
insightProps.lessonProgressLoaded = false;
tree = renderInsights();
assert.ok(!nodes(tree).some(n => n.type === "Categories"), "reading list waits for data");
assert.ok(text(node(tree, "insights-overview")).includes("—"),
  "unhydrated reading metrics must not show fabricated zero progress");
assert.ok(text(tree).includes("Φόρτωση μαθημάτων"));
insightProps.lessonProgressLoaded = true;
insightProps.completedLessons = [];
insightProps.completedReadingLessonCount = 0;
tree = renderInsights();
assert.ok(text(tree).includes("Τα ολοκληρωμένα μαθήματα θα εμφανιστούν εδώ."));
assert.ok(!button(tree, "Ολοκληρωμένα μαθήματα"), "fresh account cannot open a nonexistent list");
assert.ok(!text(node(tree, "insights-overview")).includes("Το πρώτο σου μάθημα"),
  "fresh reading overview remains clean with no conditional explanation");
assert.equal(node(tree, "insights-ring").props.accessibilityValue.now, 0,
  "empty reading progress stays accessible without explanatory text");
slots = []; cursor = 0;
insightProps.initialView = "knowledge";
tree = renderInsights();
assert.equal(nodes(tree).find(n => n.type === "Mastery").props.detail, true);
assert.ok(text(tree).includes("ΛΑΘΗ ΠΟΥ ΔΙΟΡΘΩΣΕΣ"));
assert.ok(!nodes(tree).some(n => n.type === "Categories"));

// A 0% mastery ring is a quiet empty track, not a bright arc-cap dot.
// It still announces the true zero value to assistive technology.
const existingCategories = knowledge.categories;
knowledge.revised=0;knowledge.total=24;
knowledge.categories = [{ id: "history", mastered: 0, total: 24, percent: 0 }];
tree = renderInsights();
assert.equal(node(tree, "insights-ring").props.accessibilityValue.now, 0);
assert.ok(!nodes(node(tree, "insights-ring")).some(n => n.type === "MotionXpCircle"),
  "zero mastery does not draw a visible rounded arc-cap dot");
assert.ok(!text(node(tree, "insights-overview")).includes("πρώτη κατάκτηση"),
  "empty mastery overview avoids a redundant hint");
knowledge.due = [{}, {}, {}];
tree = renderInsights();
assert.equal(node(tree, "insights-review-action"), undefined,
  "review availability must not add an action row to the top card");
assert.equal(nodes(tree).find(n => n.type === "Mastery").props.onOpen,
  insightProps.onKnowledgeReview,
  "the established KnowledgeMastery review route remains wired for the rest of the screen");
knowledge.due = [];
knowledge.categories = existingCategories;knowledge.revised=4;knowledge.total=12;

// Responsive detail layout: three columns on wide screens and a single
// readable column when large text is enabled.
slots = []; cursor = 0; windowWidth = 690; fontScale = 1;
insightProps.initialView = "knowledge";
tree = renderInsights();
assert.equal(nodes(tree).find(n => n.type === "Mastery").props.threeColumn, true,
  "wide screens get three compact knowledge tile columns");
button(tree, "Ανάγνωση").props.onPress();
tree = renderInsights();
assert.equal(nodes(tree).find(n => n.type === "Categories").props.threeColumn, true,
  "wide screens get matching reading columns");
slots = []; cursor = 0; fontScale = 1.5;
insightProps.initialView = "reading";
tree = renderInsights();
assert.equal(nodes(tree).find(n => n.type === "Categories").props.singleColumn, true,
  "large accessibility fonts switch to single-column cards");
assert.equal(nodes(tree).find(n => n.type === "Categories").props.threeColumn, false);
fontScale = 1; windowWidth = 390;

// The navigator and Android Back contract must recognize the new route.
const routeSource = fs.readFileSync(require("node:path").join(__dirname, "../src/navigation/AppNavigator.tsx"), "utf8");
assert.match(routeSource, /case "learning-insights"/);
assert.match(routeSource, /app\.screen === "learning-insights" \? "progress"/);
console.log("Progress responsive routing passed: fixed dashboard, adaptive compact mode, accessibility fallback, details navigation, completion access, loading/empty states and Back integration.");
