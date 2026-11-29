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
let daily = { doc: {} }, dailyDates = [], today = "2026-11-26", recentStub = [];
const common = {
  react, "react/jsx-runtime": { jsx, jsxs: jsx },
  "../utils/screenLayout": { availableScreenHeight: (viewport, window) => viewport > 0 ? viewport : Math.max(0, window - 130), stableLayoutHeight: (old, next) => next > 0 && Math.abs(old - next) >= 1 ? next : old }, "react-native": native,
  "../components/KnowledgeMastery": { __esModule: true, default: "Mastery" },
  "../components/AppBackground": { __esModule: true, default: "AppBackground" },
  "../components/HomeMotion": { MotionView: "MotionView", MotionPressable: "MotionPressable", MotionXpCircle: "MotionXpCircle", MotionCounter: "MotionCounter" },
  "./HomeMotion": { MotionView: "MotionView", MotionPressable: "MotionPressable", MotionShimmer: "MotionShimmer" },
  "./QuizCardIcons": { ReviewMark: "ReviewMark" },
  "./ProgressScreenMotion": { MotionPop: "MotionPop", TodayHalo: "TodayHalo", MotionSettle: "MotionSettle", MotionSlideIn: "MotionSlideIn" },
  "../components/ProgressReview": { __esModule: true, default: "ProgressReview" },
  "../components/ProgressRecent": { __esModule: true, default: "ProgressRecent", useRecentLessons: () => recentStub },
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
  onOpenLesson: id => opened.push(id),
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
assert.equal(text(node(tree, "progress-caption")), "Ολοκλήρωσες 7 από τα " + lessons.length + " μαθήματα");
assert.ok(!text(tree).includes("%"), "no percentage ring repeats the lesson count");
assert.ok(!text(tree).includes("Προφίλ"), "the Profile tab is not repeated as a button");
assert.ok(!/[✦◇↗]/.test(source("src/screens/ProgressScreen.tsx")), "no typed glyph icons");
const worldsNode = nodes(tree).find(n => n.type === "ProgressWorlds");
worldsNode.props.onOpenWorld("history");
assert.deepEqual(worlds, ["history"], "a world tile opens that world");
const reviewNode = nodes(tree).find(n => n.type === "ProgressReview");
reviewNode.props.onReview(); reviewNode.props.onOpenMistakes();
assert.equal(review, 1); assert.deepEqual(insights, ["knowledge"], "all mistakes open the knowledge detail");
node(tree, "progress-lessons-link").props.onPress();
assert.equal(insights.at(-1), "reading", "the lesson total opens the completed lessons list");
const spacers = t => nodes(node(t, "progress-fixed-dashboard")).filter(n => n.type === "View" && n.props.pointerEvents === "none" && style(n).flexGrow !== undefined);
node(tree, "progress-shell").props.onLayout({ nativeEvent: { layout: { height: 790 } } });
tree = render();
let gaps = spacers(tree);
assert.equal(gaps.length, 3, "spacers between four blocks; no recent section without recent lessons");
assert.ok(!nodes(tree).some(n => n.type === "ProgressRecent"));
assert.ok(gaps.every(n => style(n).maxHeight <= 30 && style(n).flexGrow === 1), "spare height stays capped, never space-between");
recentStub = [{ lesson: lessons[0], at: 1 }, { lesson: lessons[1], at: 2 }];
tree = render(); gaps = spacers(tree);
assert.equal(gaps.length, 4);
assert.ok(gaps.every(n => style(n).flexGrow === 0 && style(n).maxHeight === 16), "recent lessons take the spare height before the gaps");
assert.equal(nodes(tree).find(n => n.type === "ProgressRecent").props.fitToHeight, true, "recent lessons fill only the room left");
assert.equal(nodes(tree).find(n => n.type === "ProgressRecent").props.rows, recentStub);
recentStub = [];
props = { ...props, lessonProgressLoaded: false }; tree = render();
assert.equal(text(node(tree, "progress-caption")), "Φόρτωση προόδου…", "loading never shows a false zero");
props = { ...props, lessonProgressLoaded: true, completedLessons: [] }; tree = render();
assert.ok(!text(node(tree, "progress-caption")).includes("0"), "a new player sees no 0 από N");
assert.ok(!node(tree, "progress-lessons-link"), "no link to an empty list");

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

// Worlds: side-by-side tiles; untouched worlds show their size, not 0 από N.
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
assert.ok(text(reviewTree).includes("3 λάθη σε περιμένουν"));
assert.ok(text(reviewTree).includes("ΕΠΑΝΑΛΗΨΗ ΛΑΘΩΝ") && nodes(reviewTree).some(n => n.type === "ReviewMark"), "the card names itself, with a faceted mark");
assert.match(text(node(reviewTree, "progress-review-caption")), /^Ξαναδοκιμάζεις τις ερωτήσεις που έχασες\. Μία σωστή απάντηση διορθώνει το λάθος\.$/,
  "the card explains what a review is");
assert.equal(text(node(reviewTree, "progress-review-xp")), "+10 XP", "today's review bonus is shown while available");
learning = { ...learning, rewards: { ["review:" + today]: 10 } };
assert.ok(!node(ProgressReview(reviewProps), "progress-review-xp"), "no bonus once today's is earned");
learning = { ...learning, rewards: {} };
node(reviewTree, "progress-review-start").props.onPress(); node(reviewTree, "progress-review-all").props.onPress();
assert.deepEqual([reviews.length, lists.length], [1, 1]);
knowledge.pending = [{}]; knowledge.revised = 0;
assert.ok(text(ProgressReview(reviewProps)).includes("1 λάθος σε περιμένει"));
learning = { ...learning, mistakeSession: { quiz: { completed: false, questions: [{ id: "a" }, { id: "b" }, { id: "c" }], answers: { a: {} } } } };
reviewTree = ProgressReview(reviewProps);
assert.ok(text(reviewTree).includes("Συνέχισε την επανάληψη"), "a saved review session takes priority");
assert.equal(text(node(reviewTree, "progress-review-caption")), "Απομένουν 2 ερωτήσεις.", "a saved session says how much is left");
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
const reviewTreeDue = () => { const saved = knowledge.pending; knowledge.pending = [{}]; const t = ProgressReview(reviewProps); knowledge.pending = saved; return t; };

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
assert.equal(nodes(weekTree).filter(n => n.type === "TodayHalo").length, 1, "only today gets the halo");
assert.equal(nodes(weekTree).find(n => n.type === "TodayHalo").props.lit, true);
assert.deepEqual(nodes(weekTree).filter(n => n.type === "MotionPop").map(n => n.props.delay), [180, 290, 400],
  "ticks pop in one after another, Monday first");
learning = { ...learning, activity: {} }; dailyDates = [];
weekTree = ProgressWeekStrip({});
assert.ok(!node(weekTree, "progress-week-count"), "an empty week shows no 0 count");

// Recent lessons: latest completion per lesson, relative days, only rows that fit.
const recentModule = load("src/components/ProgressRecent.tsx", { ...common, "../utils/dailyChallenge": { getAthensDateKey: date => date.toISOString().slice(0, 10) } });
const { relativeDay, recentLessons } = recentModule;
assert.equal(relativeDay("2026-11-26", "2026-11-26"), "Σήμερα");
assert.equal(relativeDay("2026-11-25", "2026-11-26"), "Χθες");
assert.equal(relativeDay("2026-11-22", "2026-11-26"), "Κυριακή");
assert.match(relativeDay("2026-11-12", "2026-11-26"), /^12 Νοε/);
const events = {
  a: { lessonId: lessons[0].id, at: Date.parse("2026-11-20T10:00:00Z") },
  b: { lessonId: lessons[1].id, at: Date.parse("2026-11-26T10:00:00Z") },
  c: { lessonId: lessons[0].id, at: Date.parse("2026-11-25T10:00:00Z") },
  d: { lessonId: "retired-lesson", at: Date.parse("2026-11-26T11:00:00Z") },
};
assert.deepEqual(Array.from(recentLessons(events, lessons.slice(0, 3)), row => row.lesson.id), [lessons[1].id, lessons[0].id],
  "newest first, one row per lesson, unknown lessons skipped");
learning = { ...learning, activity: events }; slots = []; cursor = 0;
const ProgressRecent = recentModule.default;
const recentProps = { rows: recentLessons(events, lessons.slice(0, 3)), onOpenLesson: id => opened.push(id), fitToHeight: true };
let recentTree = ProgressRecent(recentProps);
assert.ok(!nodes(recentTree).some(n => /^progress-recent-[^a]/.test(n.props.testID ?? "")), "nothing before the height is measured");
recentTree.props.onLayout({ nativeEvent: { layout: { height: 90 } } }); cursor = 0;
assert.equal(nodes(ProgressRecent(recentProps)).filter(n => /^progress-recent-./.test(n.props.testID ?? "") && n.type === "Pressable").length, 0,
  "room for one row shows none");
recentTree.props.onLayout({ nativeEvent: { layout: { height: 200 } } }); cursor = 0;
recentTree = ProgressRecent(recentProps);
assert.equal(nodes(recentTree).filter(n => n.type === "Pressable").length, 2);
assert.ok(text(recentTree).includes("Σήμερα"));
node(recentTree, "progress-recent-" + lessons[1].id).props.onPress();
assert.equal(opened.at(-1), lessons[1].id, "a recent lesson opens to reread");
learning = { ...learning, activity: {} };

// Motion: bounded, transform and opacity only, reduced-motion aware.
const motionSource = source("src/components/ProgressScreenMotion.tsx");
assert.match(motionSource, /useReducedMotion\(/);
assert.ok(!/withRepeat\([^)]*-1/.test(motionSource), "no endless repeat");
for (const [, body] of motionSource.matchAll(/useAnimatedStyle\(\(\) => \(\{([\s\S]*?)\}\)\)/g))
  assert.deepEqual(Array.from(body.matchAll(/^\s*(\w+):/gm), m => m[1]).filter(key => !["opacity", "transform"].includes(key)), [],
    "only opacity and transform are animated");
assert.ok(nodes(reviewTreeDue()).some(n => n.type === "MotionShimmer"), "the review button gets Home's bounded shimmer");

// No endless motion on Progress.
for (const file of ["src/components/ProgressWeekStrip.tsx", "src/components/ProgressWorlds.tsx", "src/components/ProgressReview.tsx", "src/components/ProgressMotion.tsx"])
  assert.doesNotMatch(source(file), /withRepeat\(/, file + " has no looping animation");
assert.match(source("src/components/AppBackground.tsx"), /<HomeAtlasBackground showAmbientMotion=\{false\} \/>/,
  "shared backdrop reuses Home artwork without ambient loops");
console.log("Progress dashboard passed: week strip, world tiles, review states, recent lessons, layout budget and wiring.");

// Learning Insights: the lists behind Progress, with no repeated totals.
const insightProps = {
  initialView: "knowledge", onViewChange: view => insights.push(view),
  onBack: () => backs++, onKnowledgeReview: () => review++,
  completedLessons: lessons.slice(0, 7),
  inProgressLessons: [],
  lessonProgressLoaded: true,
  onOpenLesson: id => opened.push(id),
};
slots = []; cursor = 0;
const renderInsights = () => { cursor = 0; return Insights(insightProps); };
tree = renderInsights();
assert.ok(node(tree, "learning-insights-screen"));
assert.ok(nodes(tree).some(n => n.type === "AppBackground"), "detail page keeps the shared backdrop");
assert.ok(nodes(tree).some(n => n.type === "ScrollView"), "the detail page scrolls its own lists");
assert.ok(node(tree, "learning-insights-knowledge"));
assert.equal(nodes(tree).find(n => n.type === "Mastery").props.onOpen, insightProps.onKnowledgeReview,
  "the mistakes list keeps its review action");
assert.ok(!node(tree, "insights-overview") && !node(tree, "insights-ring"), "no overview ring repeats Progress");
assert.ok(!nodes(tree).some(n => n.type === "Categories"), "world progress lives on Progress only");
assert.deepEqual(nodes(tree).filter(n => n.props.accessibilityRole === "tab").map(text), ["Λάθη", "Μαθήματα"]);
assert.ok(!/[✦◇✓⌃⌄‹›]/.test(source("src/screens/LearningInsightsScreen.tsx")), "no typed glyph icons");
assert.ok(!/[✦◇✓↓↑→]/.test(source("src/components/KnowledgeMastery.tsx")), "no typed arrows in the mistakes list");

node(tree, "insights-tab-reading").props.onPress();
tree = renderInsights();
assert.ok(node(tree, "learning-insights-reading"));
assert.ok(!nodes(tree).some(n => n.type === "Mastery"));
assert.equal(nodes(node(tree, "insights-completed")).filter(n => n.type === "Pressable").length, 7,
  "completed lessons are listed open, not behind a disclosure");
nodes(node(tree, "insights-completed")).filter(n => n.type === "Pressable")[6].props.onPress();
assert.equal(opened.at(-1), lessons[6].id, "every completed lesson can be reread");
assert.ok(!node(tree, "insights-in-progress"), "no empty in-progress group");
insightProps.inProgressLessons = [lessons[8], lessons[9]];
tree = renderInsights();
const unfinished = node(tree, "insights-in-progress");
assert.equal(nodes(unfinished).filter(n => n.type === "Pressable").length, 2);
nodes(unfinished).filter(n => n.type === "Pressable")[0].props.onPress();
assert.equal(opened.at(-1), lessons[8].id, "an unfinished lesson can be resumed");
node(tree, "insights-tab-knowledge").props.onPress();
tree = renderInsights();
assert.ok(nodes(tree).some(n => n.type === "Mastery"), "switching back restores the mistakes list");
assert.deepEqual(insights.slice(-2), ["reading", "knowledge"], "view changes persist in the navigator");
nodes(tree).find(n => n.props.accessibilityLabel === "Πίσω στην πρόοδο").props.onPress();
assert.equal(backs, 1);

slots = []; cursor = 0;
Object.assign(insightProps, { initialView: "reading", lessonProgressLoaded: false, completedLessons: [], inProgressLessons: [] });
tree = renderInsights();
assert.ok(text(tree).includes("Φόρτωση μαθημάτων"), "the list waits for data");
insightProps.lessonProgressLoaded = true;
tree = renderInsights();
assert.ok(text(tree).includes("Τα ολοκληρωμένα μαθήματα θα εμφανιστούν εδώ."));

// The navigator and Android Back contract must recognize the route.
const routeSource = source("src/navigation/AppNavigator.tsx");
assert.match(routeSource, /case "learning-insights"/);
assert.match(routeSource, /app\.screen === "learning-insights" \? "progress"/);
console.log("Learning Insights passed: mistakes and lessons lists, no repeated totals, tabs, loading and empty states, Back.");
