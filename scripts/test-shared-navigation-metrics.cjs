/* Settings navigation: one list whose rows show each section's current state,
 * each section on its own page, and Back that steps out one level at a time. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const { load } = require("./helpers/load-typescript.cjs");

// AccountScreen reads __DEV__ while rendering, so it is compiled with that global.
function compile(file, imports) {
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(code, { module: mod, exports: mod.exports, __DEV__: false, require: id => {
    if (id in imports) return imports[id];
    throw Error("Unexpected import " + file + ": " + id);
  } });
  return mod.exports;
}
const jsx = (type, props) => ({ type, props });
const expand = tree => tree && typeof tree === "object" && typeof tree.type === "function" ? expand(tree.type(tree.props)) : tree;
const nodes = tree => { const node = expand(tree); return node && typeof node === "object"
  ? [node, ...[node.props?.children].flat(Infinity).flatMap(nodes)] : []; };
const text = tree => { const node = expand(tree); return typeof node === "string" || typeof node === "number" ? String(node)
  : Array.isArray(node) ? node.map(text).join("") : node && typeof node === "object" ? text(node.props?.children) : ""; };
const byTestID = (tree, id) => nodes(tree).find(n => n.props?.testID === id);

let slots = [], cursor = 0;
const react = {
  useState: init => { const i = cursor++; if (!(i in slots)) slots[i] = init;
    return [slots[i], value => { slots[i] = typeof value === "function" ? value(slots[i]) : value; }]; },
  useRef: value => ({ current: value }),
  useSyncExternalStore: (_subscribe, get) => get(),
};
let play = { ready: true, sound: true, animations: false, reducedMotion: false };
let sharing = { ready: true, enabled: false };
let session = { store: { userId: null }, email: null };
const Settings = compile("src/screens/AccountScreen.tsx", {
  react, "react/jsx-runtime": { jsx, jsxs: jsx },
  "react-native": { View: "View", Text: "Text", ScrollView: "ScrollView", StyleSheet: { create: x => x, hairlineWidth: 0.5 } },
  "react-native-svg": { __esModule: true, default: "Svg", Path: "Path" },
  "../components/PlayFeedbackSettings": { __esModule: true, default: "PlayFeedbackSettings" },
  "../components/UsageSharing": { __esModule: true, default: "UsageSharing" },
  "../components/LearningDevTools": { __esModule: true, default: "LearningDevTools" },
  "./QuizTypesPreviewScreen": { __esModule: true, default: "QuizTypesPreviewScreen" },
  "./DailyChallengeScreen": { __esModule: true, default: "DailyChallengeScreen" },
  "../components/AppBackground": { __esModule: true, default: "AppBackground" },
  "../components/ProfilePageHeader": { __esModule: true, default: "PageHeader", profilePageLayout: { horizontal: 18, top: 12, bottom: 18 } },
  "../components/HomeMotion": { MotionPressable: "MotionPressable" },
  "../components/ProgressScreenMotion": { MotionSlideIn: "MotionSlideIn" },
  "../components/SettingsMarks": { SettingsRowMark: "SettingsRowMark" },
  "../components/AccountPanel": { __esModule: true, default: "AccountPanel" },
  "../components/SyncStatus": { __esModule: true, default: "SyncStatus" },
  "../components/PendingReportsPanel": { __esModule: true, default: "PendingReportsPanel" },
  "../state/LearningSession": { useLearningSession: () => session },
  "../state/BetaAnalytics": { useBetaAnalytics: () => sharing },
  "../play/preferences": { playPreferences: { subscribe() {}, getSnapshot: () => play } },
  "../theme": load("src/theme.ts"),
});
let backs = 0;
let tree;
const render = () => { cursor = 0; tree = Settings.default({ onBack: () => { backs++; } }); return tree; };
const header = () => nodes(tree).find(n => n.type === "PageHeader");
const rowIds = () => nodes(byTestID(tree, "account-settings-dashboard"))
  .filter(n => n.type === "MotionPressable").map(n => n.props.testID);

render();
assert.equal(header().props.title, "Ρυθμίσεις", "Profile's gear opens Settings");
assert.equal(header().props.backAccessibilityLabel, "Πίσω στο προφίλ");
assert.equal(JSON.stringify(rowIds()), JSON.stringify(["settings-account", "settings-experience", "settings-privacy"]),
  "A guest sees no sync row, and release builds no dev tools");
assert.equal(text(byTestID(tree, "settings-state-account")), "Επισκέπτης · σύνδεση για αντίγραφα");
assert.equal(text(byTestID(tree, "settings-state-experience")), "Ήχοι ανοιχτοί · κίνηση κλειστή", "Rows show the current state");
assert.equal(text(byTestID(tree, "settings-state-privacy")), "Κοινοποίηση στοιχείων χρήσης κλειστή");
assert.equal(byTestID(tree, "settings-experience").props.accessibilityLabel, "Εμπειρία μάθησης. Ήχοι ανοιχτοί · κίνηση κλειστή");
play = { ...play, reducedMotion: true };
render();
assert.equal(text(byTestID(tree, "settings-state-experience")), "Ήχοι ανοιχτοί · μειωμένη κίνηση", "The device's reduced motion wins");
byTestID(tree, "settings-privacy").props.onPress();
render();
assert.equal(header().props.title, "Δεδομένα και απόρρητο");
assert.equal(header().props.backAccessibilityLabel, "Πίσω στις ρυθμίσεις");
assert.ok(nodes(tree).some(n => n.type === "UsageSharing") && nodes(tree).some(n => n.type === "PendingReportsPanel"));
header().props.onBack();
render();
assert.equal(header().props.title, "Ρυθμίσεις", "Back leaves a section first");
assert.equal(backs, 0);
header().props.onBack();
assert.equal(backs, 1, "Then Back returns to Profile");
session = { store: { userId: "user" }, email: "player@example.test" };
sharing = { ready: true, enabled: true };
slots = [];
render();
assert.equal(text(byTestID(tree, "settings-state-account")), "player@example.test");
assert.equal(text(byTestID(tree, "settings-state-privacy")), "Κοινοποίηση στοιχείων χρήσης ανοιχτή");
assert.ok(byTestID(tree, "settings-sync"), "A signed-in player can open sync");

const profile = fs.readFileSync("src/screens/ProfileScreen.tsx", "utf8");
assert.doesNotMatch(profile, /testID="profile-summary"|quizStats.currentStreak/);
assert.match(profile, /<ProfileClassPath level=\{profile.level\}/, "Profile shows when the next class opens");
console.log("Settings navigation passed: live row states, guest and account rows, sections and two-step Back.");
