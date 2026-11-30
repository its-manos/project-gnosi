/* The pages opened from Profile: one header language, each fact shown once,
 * fixed pages that fit and fall back to scrolling, and the behaviour they keep. */
const assert = require("node:assert/strict");
const { load } = require("./helpers/load-typescript.cjs");

const jsx = (type, props) => ({ type, props });
const expand = tree => tree && typeof tree === "object" && typeof tree.type === "function" ? expand(tree.type(tree.props)) : tree;
const nodes = tree => {
  const node = expand(tree);
  return node && typeof node === "object" ? [node, ...[node.props?.children].flat(Infinity).flatMap(nodes)] : [];
};
const text = tree => {
  const node = expand(tree);
  return typeof node === "string" || typeof node === "number" ? String(node)
    : Array.isArray(node) ? node.map(text).join("")
    : node && typeof node === "object" ? text(node.props?.children) : "";
};
// Values from the VM-loaded modules have their own prototypes: compare as JSON.
const same = (actual, expected, message) => assert.equal(JSON.stringify(actual), JSON.stringify(expected), message);
const byTestID = (tree, id) => nodes(tree).find(n => n.props?.testID === id);

let slots = [], cursor = 0;
const react = {
  useState: init => {
    const i = cursor++;
    if (!(i in slots)) slots[i] = typeof init === "function" ? init() : init;
    return [slots[i], value => { slots[i] = typeof value === "function" ? value(slots[i]) : value; }];
  },
  useMemo: fn => fn(), useEffect() {}, useCallback: fn => fn, useRef: value => ({ current: value }),
};
let window = { width: 393, height: 852, fontScale: 1 };
const native = {
  View: "View", Text: "Text", Pressable: "Pressable", ScrollView: "ScrollView", FlatList: "FlatList", ActivityIndicator: "Spinner",
  StyleSheet: { create: value => value, hairlineWidth: 0.5, absoluteFill: {} },
  useWindowDimensions: () => window,
};
const svg = { __esModule: true, default: "Svg", Path: "Path", Polygon: "Polygon", Circle: "Circle", G: "G" };
const motion = { MotionView: "MotionView", MotionPressable: "MotionPressable" };
const base = { react, "react/jsx-runtime": { jsx, jsxs: jsx }, "react-native": native, "react-native-svg": svg };
const theme = load("src/theme.ts");

// ---- Shared header -------------------------------------------------------
const Header = load("src/components/ProfilePageHeader.tsx", { ...base, "./HomeMotion": motion, "../theme": theme });
let backs = 0;
const header = Header.default({ title: "Δεδομένα και απόρρητο", caption: "Τι κρατάμε και τι στέλνεις",
  backAccessibilityLabel: "Πίσω στις ρυθμίσεις", onBack: () => { backs++; } });
const back = byTestID(header, "profile-page-back");
assert.equal(back.type, "MotionPressable", "The back button gives press feedback");
assert.equal(back.props.accessibilityRole, "button");
assert.equal(back.props.accessibilityLabel, "Πίσω στις ρυθμίσεις");
assert.ok(back.props.style({ pressed: false })[0].width >= 42, "Keep a comfortable touch target");
back.props.onPress();
assert.equal(backs, 1);
const title = nodes(header).find(n => n.type === "Text" && n.props.accessibilityRole === "header");
assert.equal(title.props.numberOfLines, 1, "Titles stay on one line");
assert.equal(title.props.adjustsFontSizeToFit, true, "Long titles shrink a little instead of wrapping");
assert.equal(byTestID(header, "profile-page-caption").props.children, "Τι κρατάμε και τι στέλνεις");
assert.equal(byTestID(Header.default({ title: "Χ", backAccessibilityLabel: "Πίσω", onBack() {} }), "profile-page-caption"),
  undefined, "No caption, no empty line");
same(Header.profilePageLayout, { horizontal: 18, top: 12, bottom: 18 }, "Profile's and Progress's insets");

// ---- Δραστηριότητα -------------------------------------------------------
const learningActivity = load("src/utils/learningActivity.ts");
const layout = load("src/utils/profilePagesLayout.ts");
assert.ok(layout.activityNeededHeight(true) < layout.activityNeededHeight(false));
same([layout.activityLayout(660).dense, layout.activityLayout(660).scroll], [false, false], "393x720 web fits");
same([layout.activityLayout(607).dense, layout.activityLayout(607).scroll], [false, false], "375x667 web fits");
same([layout.activityLayout(470).dense, layout.activityLayout(470).scroll], [true, false], "Less room: dense first");
assert.equal(layout.activityLayout(420).scroll, true, "Then scroll");
assert.equal(layout.activityLayout(660, 1.6).scroll, true, "Accessibility text scrolls instead of clipping");
assert.equal(layout.activityLayout(700, 1, 320).scroll, true, "Very narrow phones scroll");

const today = "2026-10-30";
let learning = {
  ready: true, userId: null, backup: { completedIds: ["l1", "l2"] }, weeklyReviews: {}, knowledgeReviews: {},
  activity: {
    a: { lessonId: "l1", at: Date.parse("2026-10-29T10:00:00Z"), wasCompleted: false, correctCount: 3, questionCount: 4, quizKey: "k" },
    b: { lessonId: "l2", at: Date.parse("2026-10-30T10:00:00Z"), wasCompleted: false, correctCount: 4, questionCount: 4, quizKey: "k" },
    c: { lessonId: "l1", at: Date.parse("2026-10-30T11:00:00Z"), wasCompleted: true, correctCount: 4, questionCount: 4, quizKey: "k" },
  },
};
const entry = (dateKey, correctCount) => ({ dateKey, correctCount, score: correctCount * 100, questionIds: [], answers: {} });
let history = [entry("2026-10-30", 6), entry("2026-10-29", 7), entry("2026-10-27", 3)];
let daily = { ready: true, doc: {} };
const session = {
  useLearningDataSnapshot: () => learning, useDailyDataSnapshot: () => daily,
};
const recent = load("src/components/ProgressRecent.tsx", {
  ...base, "../hooks/useAthensDate": { useAthensDate: () => today }, "../state/LearningSession": session,
  "../utils/dailyChallenge": { getAthensDateKey: () => today }, "../utils/learningActivity": learningActivity,
  "./worldIcons/categoryIconMap": { getCategoryWorldIcon: () => undefined },
  "./ProgressScreenMotion": { MotionSlideIn: "MotionSlideIn" }, "../theme": theme,
});
const activityMotion = { MotionColumnGrow: "MotionColumnGrow", MotionRise: "MotionRise" };
const Rhythm = load("src/components/ActivityRhythm.tsx", {
  ...base, "../state/LearningSession": session, "../utils/learningActivity": learningActivity,
  "./ActivityMotion": activityMotion, "./ProfilePageHeader": Header, "../theme": theme,
});
const Daily = load("src/components/ActivityDailyQuiz.tsx", {
  ...base, "../data/questions": { DAILY_CHALLENGE_SIZE: 7 },
  "../utils/progressStats": load("src/utils/progressStats.ts"),
  "./ProgressScreenMotion": { MotionSlideIn: "MotionSlideIn" }, "./ActivityRhythm": Rhythm,
  "./ProfilePageHeader": Header, "./ProgressRecent": recent, "../theme": theme,
});
const Stats = load("src/screens/PlayerStatsScreen.tsx", {
  ...base, "../state/LearningSession": session, "../hooks/useAthensDate": { useAthensDate: () => today },
  "../utils/screenLayout": load("src/utils/screenLayout.ts"),
  "../utils/dailySyncDocument": { dailyHistory: () => history },
  "../utils/dailyChallenge": { getAthensDateKey: () => today },
  "../utils/learningActivity": learningActivity, "../utils/profilePagesLayout": layout,
  "../components/AppBackground": { __esModule: true, default: "AppBackground" },
  "../components/ActivityRhythm": { __esModule: true, default: "Rhythm", PageStats: Rhythm.PageStats },
  "../components/ActivityDailyQuiz": { __esModule: true, default: "Daily" },
  "../components/ProfilePageHeader": { __esModule: true, default: "PageHeader", profilePageLayout: Header.profilePageLayout },
  "../components/HomeMotion": motion,
}).default;
let backed = 0;
const renderStats = () => { cursor = 0; return Stats({ onBack: () => { backed++; } }); };
slots = [];
let tree = renderStats();
const pageHeader = nodes(tree).find(n => n.type === "PageHeader");
assert.equal(pageHeader.props.title, "Δραστηριότητα");
assert.equal(pageHeader.props.caption, "3 ημέρες μάθησης συνολικά",
  "Active days move into the caption: lessons on two days and the daily quiz on a third");
pageHeader.props.onBack();
assert.equal(backed, 1, "Back still returns to Profile");
assert.equal(text(byTestID(tree, "activity-new")), "2νέα μαθήματααπό τη Δευτέρα");
assert.equal(text(byTestID(tree, "activity-replays")), "1επαναλήψειςαπό τη Δευτέρα");
assert.equal(text(byTestID(tree, "activity-accuracy")), "92%ακρίβεια11 από 12 σωστές");
assert.ok(nodes(tree).some(n => n.type === "Rhythm" && n.props.todayKey === today), "The rhythm chart follows the shown week");
const dailyNode = nodes(tree).find(n => n.type === "Daily");
assert.equal(dailyNode.props.history, history);
assert.equal(dailyNode.props.fitToHeight, true, "On a fixed page the daily rows take the leftover height");
assert.ok(byTestID(tree, "stats-fixed-dashboard"), "A normal phone fits without scrolling");
byTestID(tree, "player-stats-screen").props.onLayout({ nativeEvent: { layout: { height: 400 } } });
tree = renderStats();
assert.ok(byTestID(tree, "stats-accessibility-scroll"), "A short viewport scrolls");
assert.equal(nodes(tree).find(n => n.type === "Daily").props.fitToHeight, false, "Scrolling shows every recent row");
learning = { ...learning, ready: false };
slots = [];
tree = renderStats();
assert.equal(nodes(tree).find(n => n.type === "PageHeader").props.caption, "Φόρτωση δραστηριότητας…");
learning = { ...learning, ready: true, activity: {}, backup: { completedIds: [] } };
history = [];
tree = renderStats();
assert.equal(nodes(tree).find(n => n.type === "PageHeader").props.caption, "Κάθε ημέρα που μαθαίνεις φαίνεται εδώ.");
assert.equal(text(byTestID(tree, "activity-accuracy")), "—ακρίβειαστα μαθήματα", "No lessons, no invented accuracy");
assert.equal(nodes(tree).filter(n => n.props?.style && [n.props.style].flat().some(s => s?.flexGrow === 1)).length, 3,
  "No daily rows: the three gaps grow instead");

// The rhythm chart: seven days, eight weeks, a selected column named below.
learning = { ...learning, activity: {
  a: { lessonId: "l1", at: Date.parse("2026-10-29T10:00:00Z"), wasCompleted: false, correctCount: 3, questionCount: 4, quizKey: "k" },
  c: { lessonId: "l1", at: Date.parse("2026-10-30T11:00:00Z"), wasCompleted: true, correctCount: 4, questionCount: 4, quizKey: "k" },
} };
slots = [];
const renderRhythm = () => { cursor = 0; return Rhythm.default({ todayKey: today }); };
tree = renderRhythm();
const columns = t => nodes(t).filter(n => n.props?.testID?.startsWith("activity-column-"));
assert.equal(columns(tree).length, 7);
assert.equal(columns(tree).at(-1).props.accessibilityState.selected, true, "Today is selected first");
assert.equal(text(byTestID(tree, "activity-selection")), "Παρασκευή 30 Οκτωβρίου0 νέα μαθήματα1 επανάληψη");
assert.equal(nodes(columns(tree)[0]).filter(n => n.type === "MotionColumnGrow").length, 0, "An empty day has no bar, only a baseline");
assert.equal(nodes(columns(tree).at(-2)).filter(n => n.type === "MotionColumnGrow").length, 1, "Columns grow from the baseline");
columns(tree).at(-2).props.onPress();
tree = renderRhythm();
assert.equal(text(byTestID(tree, "activity-selection")), "Πέμπτη 29 Οκτωβρίου1 νέο μάθημα0 επαναλήψεις");
byTestID(tree, "activity-mode-weekly").props.onPress();
tree = renderRhythm();
assert.equal(columns(tree).length, 8, "Weekly mode shows eight weeks");
assert.equal(byTestID(tree, "activity-mode-weekly").props.accessibilityState.selected, true);
assert.equal(text(byTestID(tree, "activity-selection")), "26 Οκτ – 1 Νοε1 νέο μάθημα1 επανάληψη",
  "Changing the mode selects the current week");
assert.ok(!text(tree).includes("Κάθε μάθημα"), "The empty hint appears only with no lessons");

// The daily quiz: numbers without the current streak, and rows that fit.
history = [entry("2026-10-30", 6), entry("2026-10-29", 7), entry("2026-10-28", 3), entry("2026-10-20", 5)];
slots = [];
const renderDaily = (props = {}) => { cursor = 0; return Daily.default({ history, ready: true, todayKey: today, fitToHeight: true, ...props }); };
tree = renderDaily();
assert.equal(text(byTestID(tree, "daily-completed")), "4 ολοκληρωμένα");
assert.equal(text(byTestID(tree, "daily-points")), "2.100πόντοισυνολικά");
assert.equal(text(byTestID(tree, "daily-record")), "3ημέρες σερίτο ρεκόρ σου",
  "The record, not the current streak: Home's flame already shows that");
assert.equal(text(byTestID(tree, "daily-accuracy")), "75%ακρίβεια21 από 28 σωστές");
assert.equal(byTestID(tree, "daily-recent"), undefined, "Before measuring, no rows");
byTestID(tree, "activity-daily").props.onLayout({ nativeEvent: { layout: { height: 110 + 44 * 3 + 20 } } });
tree = renderDaily();
same(nodes(byTestID(tree, "daily-recent")).filter(n => n.props?.testID?.startsWith("daily-row-")).map(n => n.props.testID),
  ["daily-row-2026-10-30", "daily-row-2026-10-29", "daily-row-2026-10-28"], "As many rows as fit, newest first");
assert.equal(byTestID(tree, "daily-row-2026-10-30").props.accessibilityLabel, "Σήμερα: 6 από 7 σωστές");
assert.equal(byTestID(tree, "daily-row-2026-10-29").props.accessibilityLabel, "Χθες: 7 από 7 σωστές");
byTestID(tree, "activity-daily").props.onLayout({ nativeEvent: { layout: { height: 110 + 44 + 20 } } });
tree = renderDaily();
assert.equal(byTestID(tree, "daily-recent"), undefined, "A lone row looks like a leftover: two or none");
tree = renderDaily({ fitToHeight: false });
assert.equal(nodes(byTestID(tree, "daily-recent")).filter(n => n.props?.testID?.startsWith("daily-row-")).length, 4,
  "A scrolling page shows every recent result");
tree = renderDaily({ history: [] });
assert.ok(byTestID(tree, "daily-empty"), "No results: one plain sentence");
assert.equal(byTestID(tree, "daily-stats"), undefined, "No results: no zeros");
tree = renderDaily({ ready: false });
assert.ok(text(tree).includes("Φόρτωση"));

// ---- Αποθηκευμένα: removing offers an undo -------------------------------
const lessonsData = load("src/data/lessons.ts");
const catalogue = load("src/data/readingCatalogue.ts");
const Saved = load("src/screens/SavedLessonsScreen.tsx", {
  ...base, "../utils/readingDiscovery": load("src/utils/readingDiscovery.ts"), "../data/readingCatalogue": catalogue,
  "../components/AppBackground": { __esModule: true, default: "AppBackground" },
  "../components/HomeMotion": motion, "../components/ProgressScreenMotion": { MotionSlideIn: "MotionSlideIn" },
  "../components/ProfilePageHeader": Header, "../components/ProfileMarks": { SpaceMark: "SpaceMark" },
  "../components/worldIcons/categoryIconMap": { getCategoryWorldIcon: () => "Artwork" }, "../theme": theme,
});
const savedLessons = catalogue.readingLessons.slice(0, 2);
const savedCalls = [];
const savedProps = { completedLessonIds: [savedLessons[0].id], inProgressLessonIds: [], progressLoaded: true, lessons: savedLessons,
  onBack() {}, onOpenLesson() {}, onRemoveSavedLesson: id => savedCalls.push("remove " + id),
  onRestoreSavedLesson: id => savedCalls.push("restore " + id) };
slots = [];
const renderSaved = () => { cursor = 0; return Saved.default(savedProps); };
tree = renderSaved();
const list = nodes(tree).find(n => n.type === "FlatList");
assert.equal(list.props.ListHeaderComponent.props.children.props.caption, "Μαθήματα που κράτησες για αργότερα",
  "Profile's tile shows the count, so the caption does not repeat it");
const firstRow = list.props.renderItem({ item: savedLessons[0], index: 0 });
assert.equal(firstRow.props.state, "completed");
assert.ok(text(firstRow).includes("Ολοκληρώθηκε"), "A finished lesson says so");
assert.ok(text(firstRow).includes(lessonsData.lessons.find(l => l.id === savedLessons[0].id).readingMinutes + " λεπτά"));
assert.equal(byTestID(tree, "saved-undo"), undefined);
byTestID(firstRow, "saved-remove-" + savedLessons[0].id).props.onPress();
tree = renderSaved();
assert.equal(text(byTestID(tree, "saved-undo")), "Αφαιρέθηκε: " + savedLessons[0].title + "Αναίρεση");
byTestID(tree, "saved-undo-button").props.onPress();
tree = renderSaved();
same(savedCalls, ["remove " + savedLessons[0].id, "restore " + savedLessons[0].id], "Undo saves the lesson again");
assert.equal(byTestID(tree, "saved-undo"), undefined, "The undo bar closes after use");

// ---- Ενδιαφέροντα: tiles, limits that explain themselves, save ----------
const topics = load("src/data/dailyChallengeTopics.ts");
const Interests = load("src/screens/DailyChallengePreferencesScreen.tsx", {
  ...base, "../components/ActionButton": { __esModule: true, default: "ActionButton" },
  "../components/AppBackground": { __esModule: true, default: "AppBackground" },
  "../components/ProfilePageHeader": Header, "../components/TopicIcon": { __esModule: true, default: "TopicIcon" },
  "../components/HomeMotion": motion, "../components/ProgressScreenMotion": { MotionPop: "MotionPop" },
  "../data/dailyChallengeTopics": topics, "../theme": theme,
});
const saves = [];
let interestProps = { initialPreferences: { topicIds: ["history", "science", "nature"], difficulty: "medium" }, isLoading: false,
  onSave: async preferences => { saves.push(preferences.topicIds.join(",")); return true; }, onCancel() {} };
slots = [];
const renderInterests = () => { cursor = 0; return Interests.default(interestProps); };
tree = renderInterests();
const tiles = t => nodes(t).filter(n => n.props?.accessibilityRole === "checkbox");
assert.equal(tiles(tree).length, topics.DAILY_CHALLENGE_TOPICS.length);
assert.ok(tiles(tree).every(n => nodes(n).some(c => c.type === "TopicIcon")), "Every topic has faceted artwork, no emoji");
assert.ok(!text(tree).includes("🏛"), "No typed emoji icons");
assert.equal(text(byTestID(tree, "topics-count")), "3 από 5");
byTestID(tree, "topic-history").props.onPress();
tree = renderInterests();
assert.equal(byTestID(tree, "topic-history").props.accessibilityState.checked, true, "Three topics stay three");
assert.equal(text(byTestID(tree, "topics-hint")), "Κράτησε τουλάχιστον τρία θέματα.", "A blocked tap says why");
for (const id of ["culture", "sports"]) { byTestID(tree, "topic-" + id).props.onPress(); tree = renderInterests(); }
assert.equal(text(byTestID(tree, "topics-count")), "5 από 5");
assert.ok(text(byTestID(tree, "topics-hint")).startsWith("Τα θέματα ορίζουν"), "A valid change restores the explanation");
byTestID(tree, "topic-everyday").props.onPress();
tree = renderInterests();
assert.equal(byTestID(tree, "topic-everyday").props.accessibilityState.checked, false);
assert.equal(text(byTestID(tree, "topics-hint")), "Έως πέντε θέματα. Αφαίρεσε ένα για να διαλέξεις άλλο.");
const saveButton = nodes(tree).find(n => n.type === "ActionButton");
assert.equal(saveButton.props.label, "Αποθήκευση αλλαγών");
saveButton.props.onPress();
(async () => {
  await new Promise(resolve => setTimeout(resolve, 0));
  same(saves, ["history,science,nature,culture,sports"], "Saving keeps the chosen order and difficulty path");
  console.log("Profile pages passed: shared header, Activity numbers, rhythm chart, daily quiz record and rows, fit and scroll; Saved rows and undo; Interests tiles, limits and save.");
})();
