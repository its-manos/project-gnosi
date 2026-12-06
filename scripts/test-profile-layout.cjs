const assert = require("node:assert/strict"), { load } = require("./helpers/load-typescript.cjs");
const jsx = (type, props) => ({ type, props });
// Expand the pure shared learning components, without invoking stateful screens.
let subjectTileComponent, detailSectionComponents = [];
const resolveTile = tree => tree && typeof tree === "object"
  && typeof tree.type === "function"
  && (tree.type === subjectTileComponent || detailSectionComponents.includes(tree.type))
  ? tree.type(tree.props) : tree;
const nodes = tree => {
  const node = resolveTile(tree);
  return node && typeof node === "object"
    ? [node, ...[node.props?.children].flat(Infinity).flatMap(nodes)] : [];
};
const text = tree => typeof tree === "string" || typeof tree === "number"
  ? String(tree) : Array.isArray(tree) ? tree.map(text).join("")
  : tree && typeof tree === "object" ? text(resolveTile(tree).props?.children) : "";

let slots = [], cursor = 0;
const react = {
  useState: init => {
    const i = cursor++;
    if (!(i in slots)) slots[i] = typeof init === "function" ? init() : init;
    return [slots[i], value => { slots[i] = typeof value === "function" ? value(slots[i]) : value; }];
  },
  useMemo: fn => fn(),
  useEffect() {},
};
let screenWidth = 390;
const native = {
  View: "View", Text: "Text", Pressable: "Pressable", ScrollView: "ScrollView",
  ActivityIndicator: "Spinner", StyleSheet: { create: value => value }, useWindowDimensions: () => ({ width: screenWidth, height: 810, fontScale: 1 }),
  useWindowDimensions: () => ({ width: screenWidth, height: 810, fontScale: 1 }),
};
const { lessons } = load("src/data/lessons.ts");
const { readingCategoriesWithLessons, readingLessons } = load("src/data/readingCatalogue.ts");
const { quizFingerprint } = load("src/utils/learningActivity.ts");
let learning = {
  ready: true, userId: null,
  backup: { completedIds: [lessons[0].id] },
  activity: {
    a: { lessonId: lessons[0].id, at: Date.parse("2026-10-22T12:00:00Z"),
      wasCompleted: false, correctCount: 2, questionCount: 4,
      quizKey: quizFingerprint(lessons[0].questions), missedQuestionIndices: [1, 3] },
  },
  weeklyReviews: {},
};
let history = [
  { dateKey: "2026-10-30", correctCount: 5, score: 500 },
  { dateKey: "2026-10-29", correctCount: 4, score: 400 },
];
let daily = { ready: true, doc: {} };
const player = {
  level: 2, earned: 120, required: 200, totalXP: 320,
  trophies: [],
  badges: [
    { id: "first", title: "Πρώτη γνώση", unlocked: true, current: 1, target: 1 },
    { id: "curious", title: "Περιέργεια", unlocked: false, current: 1, target: 3 },
  ],
  learningXP: 300, challengeXP: 20, recallXP: 0, explorationXP: 0,
};
const common = {
  react, "react/jsx-runtime": { jsx, jsxs: jsx },
  "../utils/screenLayout": { availableScreenHeight: (viewport, window) => viewport > 0 ? viewport : Math.max(0, window - 130), stableLayoutHeight: (old, next) => next > 0 && Math.abs(old - next) >= 1 ? next : old }, "react-native": native,
  "react-native-svg": { __esModule: true, default: "Svg", Circle: "Circle", Path: "Path" },
  "../state/LearningSession": {
    useLearningSnapshot: () => learning,
    useLearningDataSnapshot: () => learning,
    useDailySnapshot: () => daily,
    useDailyDataSnapshot: () => daily,
    useLearningSession: () => ({ email: learning.userId ? "player@example.test" : null }),
  },
  "../hooks/usePlayerAvatar": { usePlayerAvatar: () => ({ variant: "female", ready: true, saving: false, error: null, choose: async () => true }) },
  "../hooks/useKnowledgeProfile": { useKnowledgeProfile: () => ({ profile: player, ready: true }) },
  "../gamification/rules": { playerTitle: level => "Παίκτης " + level },
  "../utils/dailyChallenge": { getAthensDateKey: () => "2026-10-30" },
  "../utils/dailySyncDocument": { dailyHistory: () => history },
  "../components/AppHeader": { __esModule: true, default: "Header" },
  "../components/ProfileSectionHeader": { __esModule: true, default: "SectionHeader", profileSectionLayout: { horizontal: 18, top: 8, below: 13 } },
  "../components/SyncStatus": { __esModule: true, default: "Sync" },
  "../components/AppBackground": { __esModule: true, default: "AppBackground" },
  "../components/PlayerCollection": { __esModule: true, default: "PlayerCollection" },
  "../components/ProgressTrack": { __esModule: true, default: "ProgressTrack" },
  "../components/HomeMotion": { MotionView: "MotionView", MotionXpCircle: "MotionXpCircle", MotionPressable: "MotionPressable" },
};
let calls = [];
const profileProps = {
  onBack() {}, onStats: () => calls.push("stats"),
  onAccount: () => calls.push("account"),
  onInterests: () => calls.push("interests"),
  onSaved: () => calls.push("saved"),
  onGuide: () => calls.push("guide"),
};
let savedIds = ["a"];
const Profile = load("src/screens/ProfileScreen.tsx", {
  ...common,
  "../hooks/useSavedLessons": { useSavedLessons: () => ({ savedLessonIds: savedIds, isSavedLessonsLoaded: true }) },
  "../hooks/useDailyChallengePreferences": { useDailyChallengePreferences: () => ({ preferences: { topicIds: ["history", "science", "nature"] }, isLoading: false }) },
  "../components/ProfileClassPath": { __esModule: true, default: "ClassPath" },
  "../components/ProfileMarks": { SettingsMark: "SettingsMark", SpaceMark: "SpaceMark" },
  "../components/ProgressScreenMotion": { MotionSettle: "MotionSettle" },
  "../utils/profileLayout": load("src/utils/profileLayout.ts"),
}).default;
const renderProfile = () => { cursor = 0; return Profile(profileProps); };
let tree = renderProfile();
assert.ok(text(tree).includes("επισκέπτης"), "Guest identity remains visible");
assert.equal(nodes(tree).find(n => n.props?.testID === "profile-identity-caption")?.props.children,
  "Παίζεις ως επισκέπτης", "Identity is the caption under the title, as on Progress");
assert.ok(nodes(tree).some(n => n.props?.testID === "profile-identity"));
const avatarPicker = nodes(tree).find(n => n.type === "PlayerCollection" && n.props?.mode === "character");
assert.equal(avatarPicker.props.variant, "female", "Profile uses the saved appearance");
// On iOS and Android a pointerEvents="none" ancestor swallows every touch below
// it, whatever the children set, so the "Αλλαγή" portrait button never fired.
const ancestorsOf = (node, target, path = []) => {
  const resolved = resolveTile(node);
  if (!resolved || typeof resolved !== "object") return null;
  if (resolved === target) return path;
  for (const child of [resolved.props?.children].flat(Infinity)) {
    const found = ancestorsOf(child, target, [...path, resolved]);
    if (found) return found;
  }
  return null;
};
const pickerAncestors = ancestorsOf(tree, avatarPicker);
assert.ok(pickerAncestors?.length, "The character picker is found under the Profile tree");
// MotionSettle is mocked here; its own default is pointerEvents="none".
const blocksTouches = n => n.props?.pointerEvents === "none"
  || (n.type === "MotionSettle" && n.props?.pointerEvents !== "box-none");
assert.deepEqual(pickerAncestors.filter(blocksTouches).map(n => n.type), [],
  "No ancestor of the character picker blocks touches");
assert.equal(avatarPicker.props.level, player.level, "Picker follows the current class level");
assert.equal(nodes(tree).find(n => n.type === "ClassPath")?.props.level, player.level, "The class path follows the level");
assert.ok(nodes(tree).some(n => n.type === "Text" && n.props?.accessibilityRole === "header"
  && n.props?.children === "Το προφίλ σου"));
const settings = nodes(tree).find(n => n.props?.testID === "profile-settings");
assert.equal(settings?.props.accessibilityLabel, "Λογαριασμός και ρυθμίσεις");
settings.props.onPress();
assert.equal(calls.at(-1), "account", "The header gear still opens Account");
assert.ok(nodes(tree).some(n => n.type === "PlayerCollection" && n.props?.mode !== "character"));
assert.equal(nodes(tree).filter(n => n.props?.accessibilityRole === "progressbar").length, 0,
  "Home owns the XP bar: Profile shows the class path instead");
assert.ok(text(tree).includes("Επίπεδο 2 · 320 XP"), "Level and total XP are shown once");
assert.ok(!nodes(tree).some(n => n.type === "MotionXpCircle"), "Do not repeat XP progress in a second ring");
const shortcuts = nodes(tree).filter(n => typeof n.type === "function" && n.type.name === "SpaceTile");
assert.equal(shortcuts.length, 4, "Ο χώρος σου keeps a balanced four-tile grid");
assert.deepEqual(shortcuts.map(n => n.props.title),
  ["Δραστηριότητα", "Αποθηκευμένα", "Ενδιαφέροντα", "Οδηγός"]);
assert.deepEqual(shortcuts.map(n => n.props.testID),
  ["profile-activity-link", "profile-saved-link", "profile-interests-link", "profile-guide-link"]);
for (const item of shortcuts) {
  const tile = item.type(item.props);
  assert.equal(tile.type, "MotionPressable", "Tiles give press feedback");
  tile.props.onPress();
}
assert.deepEqual(calls, ["account", "stats", "saved", "interests", "guide"]);
const corner = title => shortcuts.find(n => n.props.title === title).props.corner;
assert.equal(corner("Αποθηκευμένα"), "1 μάθημα", "Saved lessons show their count in words");
assert.equal(corner("Ενδιαφέροντα"), "3 θέματα", "Interests show how many topics feed the daily quiz");
assert.equal(corner("Δραστηριότητα"), undefined);
savedIds = [];
tree = renderProfile();
assert.equal(nodes(tree).filter(n => typeof n.type === "function" && n.type.name === "SpaceTile")
  .find(n => n.props.title === "Αποθηκευμένα").props.corner, undefined, "No saved lessons: no \"0\" in the corner");
assert.ok(nodes(tree).some(n => n.type === "Text" && n.props?.accessibilityRole === "header"
  && n.props?.children === "Ο χώρος σου"), "The shortcut group has an accessible visual heading");
assert.ok(!nodes(tree).some(n => n.props?.accessibilityLabel === "Πώς κερδίζω XP;"), "XP help is removed from Profile");
assert.ok(!text(tree).includes("σερί"), "Profile no longer repeats the streak");
assert.ok(nodes(tree).some(n => n.props?.testID === "profile-fixed-dashboard"), "A normal phone fits without scrolling");
nodes(tree).find(n => n.props?.testID === "profile-screen").props.onLayout({ nativeEvent: { layout: { height: 520 } } });
tree = renderProfile();
assert.ok(nodes(tree).some(n => n.props?.testID === "profile-scroll"), "A short viewport scrolls instead of clipping");
nodes(tree).find(n => n.props?.testID === "profile-screen").props.onLayout({ nativeEvent: { layout: { height: 680 } } });
tree = renderProfile();
assert.ok(nodes(tree).some(n => n.props?.testID === "profile-fixed-dashboard"));
learning = { ...learning, userId: "user" };
tree = renderProfile();
assert.ok(text(tree).includes("player@example.test"), "Account identity updates");
learning = { ...learning, userId: null };

{
  const { profileLayout, profileNeededHeight } = load("src/utils/profileLayout.ts");
  assert.ok(profileNeededHeight(true) < profileNeededHeight(false));
  assert.deepEqual([profileLayout(660).dense, profileLayout(660).scroll], [false, false], "393x720 web fits at base size");
  assert.deepEqual([profileLayout(607).dense, profileLayout(607).scroll], [true, false], "375x667 fits dense");
  assert.equal(profileLayout(792).roomy, true, "A tall phone grows the character, not the padding");
  assert.equal(profileLayout(700, 1.1).dense, true, "Larger text switches to dense before it would clip");
  assert.equal(profileLayout(700, 1.6).scroll, true, "Accessibility text sizes scroll");
}

// The Activity page (PlayerStatsScreen) is covered by test-profile-pages.cjs.
console.log("Profile fourth-tab tests passed: player identity, class path, achievements, tiles and fit.");

// Knowledge detail reads the shared mistakes model.
let model={pending:[],subjects:[],rows:[],total:0,revised:0,unavailable:0},ready=true;
const modelHook={'../hooks/useMistakesModel':{useMistakesModel:()=>({model,today:'2026-10-30',ready})}};
// Mistake detail reports real correction counts and exposes saved wrong choices.
const Map=load('src/components/KnowledgeMastery.tsx',{...common,...modelHook,'./ActionButton':{__esModule:true,default:'Action'}}).default;
slots=[];cursor=0;
tree=Map({onOpen(){}});assert.ok(text(tree).includes('Δεν έχεις λάθη ακόμη'),'no mistakes: an invitation, not zeros');
assert.ok(!/\b0\b/.test(text(tree)));
const row=(id,revised)=>({questionId:id,version:'1',revised,available:true,wrong:{value:null},item:{title:'Μάθημα '+id,question:{prompt:'Ερώτηση '+id}}});
model={...model,pending:[],total:4,revised:4,rows:[1,2,3,4].map(i=>row('r'+i,true))};
cursor=0;tree=Map({onOpen(){}});assert.ok(text(tree).includes('4 διορθωμένα λάθη'),'only corrected: one heading, no 0 tab');
assert.ok(!nodes(tree).some(n=>n.props.accessibilityRole==='tab'));assert.ok(text(tree).includes('Ερώτηση r1'),'the list is open by default');
let reviewsOpened=0;model={...model,pending:[row('p1',false)],total:5,rows:[...model.rows,row('p1',false)]};
cursor=0;tree=Map({onOpen:()=>reviewsOpened++});assert.equal(nodes(tree).filter(n=>n.props.accessibilityRole==='tab').length,2);
assert.ok(text(tree).includes('Ερώτηση p1'));assert.ok(!text(tree).includes('Ερώτηση r1'),'pending first');
nodes(tree).find(n=>n.type==='Action').props.onPress();assert.equal(reviewsOpened,1);
nodes(tree).find(n=>n.props.testID==='mistakes-revised').props.onPress();cursor=0;tree=Map({onOpen(){}});assert.ok(text(tree).includes('Ερώτηση r1'));
model={pending:[],subjects:[],rows:[],total:0,revised:0,unavailable:0};

console.log('Mistakes detail tests passed: empty invitation, single heading, filters and the review action.');

