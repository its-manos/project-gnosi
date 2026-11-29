/* Headless contracts for the compact Home dashboard and subcategory adventure map.
 * These checks do not replace native Android/iOS layout testing. */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const ts = require("typescript");

const root = path.join(__dirname, "..");
// Emulate Expo's development-only EXPO_PUBLIC inline substitution in the
// headless renderer. This lets the contract exercise all three A/B modes.
const atlasTestEnv = {};
const jsx = (type, props) => ({ type, props });
let homeWindowWidth = 360;
let homeWindowHeight = 740;
let avatarVariant = "female";
let avatarReady = true;
const native = {
  View: "View", Text: "Text", Image: "Image", Pressable: "Pressable", ScrollView: "ScrollView",
  Modal: "Modal",
  ActivityIndicator: "Spinner", useWindowDimensions: () => ({ width: homeWindowWidth, height: homeWindowHeight }),
  Platform: { OS: "ios" },
  StyleSheet: { create: value => value },
};
const svg = {
  __esModule: true, default: "svg", Circle: "circle", Path: "path",
  Defs: "defs", G: "g", Ellipse: "ellipse", LinearGradient: "linearGradient",
  Rect: "rect", Stop: "stop", Text: "text",
};
let showList = false;
let homeScrollState = null;
let homeScrollHookIndex = 0;
const react = {
  useMemo: fn => fn(),
  useRef: initial => ({ current: initial }),
  useEffect: () => {},
  useState: initial => {
    if (homeScrollState !== null) {
      const index = homeScrollHookIndex++;
      const value = homeScrollState[index] ?? initial;
      return [value, next => {
        homeScrollState[index] = typeof next === "function" ? next(homeScrollState[index] ?? initial) : next;
      }];
    }
    return [showList, value => { showList = typeof value === "function" ? value(showList) : value; }];
  },
};
const adventureAnimationCalls = [];
const adventureCancelCalls = [];
const adventureScrollCalls = [];
const reanimated = {
  __esModule: true,
  default: { ScrollView: "ScrollView" },
  Easing: { inOut: easing => easing, cubic: t => t },
  useAnimatedRef: () => ({ current: {} }),
  useSharedValue: initial => ({ value: initial }),
  useAnimatedReaction: () => {},
  scrollTo: (_ref, _x, y, animated) => adventureScrollCalls.push({ y, animated }),
  withTiming: (target, config) => {
    adventureAnimationCalls.push({ target, duration: config.duration });
    return target;
  },
  cancelAnimation: value => adventureCancelCalls.push(value),
};
const nodes = tree => tree && typeof tree === "object"
  ? [tree, ...[tree.props?.children].flat(Infinity).flatMap(nodes)] : [];

function compile(file, extra = {}, returnModule = false, globals = {}) {
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path.join(root, file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const imports = {
    react, "react/jsx-runtime": { jsx, jsxs: jsx },
    "../utils/screenLayout": { availableScreenHeight: (viewport, window) => viewport > 0 ? viewport : Math.max(0, window - 130) },
    "react-native": native, "react-native-svg": svg,
    "react-native-reanimated": reanimated,
    "../theme": { colors: {
      accent: "#A89BFF", accentLight: "#B1A5FF", borderStrong: "#34304E", surface: "#151928",
      textMuted: "#ABB0C1", success: "#3CC69A", successSurface: "#17372F", brass: "#D9B46A",
    } },
    ...extra,
  };
  vm.runInNewContext(code, {
    module: mod, exports: mod.exports,
    __DEV__: true, process: { env: atlasTestEnv }, ...globals,
    require: id => { if (id in imports) return imports[id]; throw Error("Missing stub " + id); },
  });
  return returnModule ? mod.exports : mod.exports.default;
}

const categories = [
  ["history", "Ιστορία", "🏛️"], ["science", "Επιστήμη & Διάστημα", "🚀"],
  ["nature", "Φύση & Ζώα", "🌿"], ["technology", "Τεχνολογία", "⚡"],
  ["culture", "Τέχνες & Πολιτισμός", "🎨"], ["geography", "Γεωγραφία & Κοινωνία", "🌍"],
  ["difficult-history", "Ταμπού της Ιστορίας", "🕯️"],
  ["philosophy", "Φιλοσοφία", "📖"],
].map(([id, title, emoji]) => ({ id, title, emoji }));
const subcategories = [
  { id: "ancient-greece", categoryId: "history", title: "Αρχαία Ελλάδα" },
  { id: "space", categoryId: "science", title: "Αστρονομία & Διάστημα" },
];
const lessons = categories.map((category, index) => ({
  id: String(index), categoryId: category.id, title: "Μάθημα " + index,
  subcategoryId: index === 1 ? "space" : "ancient-greece", questions: [], sources: [],
}));
const actions = [];
let profile = { ready: true, profile: { level: 3, earned: 150, required: 600 } };
const completeDailyAnswers = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [String(i), i % 4]));
let daily = { ready: true, doc: { days: { "2026-11-03": {
  record: { completed: true, started: true, currentIndex: 6, answers: completeDailyAnswers },
} } } };
const iconFiles = {
  history: "gnosi_history.webp", science: "gnosi_science.webp",
  nature: "gnosi_nature.webp", culture: "gnosi_arts.webp",
  technology: "gnosi_technology.webp", geography: "gnosi_geography.webp",
  "difficult-history": "gnosi_difficult_history.webp",
  philosophy: "gnosi_philosophy.webp",
};
const imageImports = Object.fromEntries(Object.values(iconFiles).map(file => [
  "../../../assets/category-world-icons/faceted/" + file, file,
]));
const artworkComponents = compile("src/components/worldIcons/CategoryArtworkIcons.tsx", {
  "expo-image": { Image: "Image" },
  ...imageImports,
}, true);
const categoryIconModule = compile("src/components/worldIcons/categoryIconMap.ts", {
  "./CategoryArtworkIcons": artworkComponents,
}, true);
const worldArtwork = categoryIconModule.categoryWorldIcons;
assert.deepEqual(Object.keys(worldArtwork).sort(), categories.map(category => category.id).sort());
for (const [id, Component] of Object.entries(worldArtwork)) {
  assert.equal(categoryIconModule.getCategoryWorldIcon(id), Component,
    "shared category map resolves " + id);
}
assert.equal(categoryIconModule.getCategoryWorldIcon("unknown"), undefined,
  "unknown worlds preserve their original fallback");
// Compile the streak badge separately to verify its daily-quiz semantics.
const HomeStreakBadge = compile("src/components/HomeStreakBadge.tsx", { "./HomeMotion": { MotionFlame: "MotionFlame" } });
const landmarkImports = Object.fromEntries(["ancient-greece"].map(id =>
  ["../../assets/atlas-export-preview/island-icons/" + id + ".webp", id]));
const backdrop = compile("src/components/HomeLessonBackdrop.tsx", {
  "expo-image": { Image: "Image" }, ...landmarkImports,
  "./worldIcons/categoryIconMap": categoryIconModule,
});
for (const id of ["ancient-greece", "world-history", "mythology", "space", undefined]) {
  const decoration = backdrop({ subcategoryId: id });
  assert.equal(decoration.props.pointerEvents, "none");
  assert.equal(decoration.props.importantForAccessibility, "no-hide-descendants");
  const artwork = nodes(decoration).find(node => node.props?.testID === "home-lesson-landmark");
  if (id === "ancient-greece") {
    assert.equal(artwork.props.source, id, "landmark matches the selected destination");
    assert.equal(artwork.props.style[0].width, 104, "the Continue landmark retains its base silhouette");
    assert.equal(artwork.props.style[0].height, 84);
    assert.equal(artwork.props.style[0].right, 12);
    assert.equal(artwork.props.style[0].top, 12);
    assert.equal(artwork.props.style[1].width, 104, "default icon scale stays 1");
    assert.equal(artwork.props.style[1].height, 84);
    assert.ok(fs.existsSync(path.join(root, "assets/atlas-export-preview/island-icons/" + id + ".webp")));
  } else assert.equal(artwork, undefined, "unknown destinations never show an unrelated landmark");
}
for (const category of categories) {
  const decoration = backdrop({ subcategoryId: "no-landmark", categoryId: category.id, scale: 0.8 });
  const art = nodes(decoration).find(node => node.type === worldArtwork[category.id]);
  assert.ok(art, "lessons outside the landmark set still show matching art: " + category.id);
  assert.equal(art.props.size, 64, "fallback art follows the compact hero scale");
  assert.equal(decoration.props.pointerEvents, "none", "fallback illustration never intercepts a lesson tap");
}
assert.ok(!nodes(backdrop({ categoryId: "unknown" })).some(node => node.props?.testID === "home-lesson-world-art"),
  "unknown subjects never borrow another category's art");
assert.ok(!nodes(backdrop({ subcategoryId: "ancient-greece", categoryId: "history" }))
  .some(node => node.props?.testID === "home-lesson-world-art"), "known landmarks take precedence over category art");
const dashboardLayout = compile("src/utils/homeDashboardLayout.ts", {}, true);
const home = compile("src/screens/HomeScreen.tsx", {
  "../utils/homeDashboardLayout": dashboardLayout,
  "../components/worldIcons/categoryIconMap": categoryIconModule,
  "../components/HomeAtlasBackground": { __esModule: true, default: "HomeAtlasBackground" },
  "../components/HomeLessonBackdrop": { __esModule: true, default: "HomeLessonBackdrop" },
  "../components/HomeStreakBadge": { __esModule: true, default: HomeStreakBadge },
  "../components/HomeClockText": { HomeGreeting: "HomeGreeting", NextDailyCountdown: "NextDailyCountdown" },
  "../components/MiniGameIcons": { __esModule: true, default: "MiniGameIcon" },
  "../components/QuizCardIcons": { DailyQuizMark: "DailyQuizMark", QuickQuizMark: "QuickQuizMark" },
  "../components/HomeMotion": {
    MotionView: "View", MotionPressable: "Pressable",
    MotionCounter: "Text", MotionShimmer: "Shimmer", MotionBarFill: "BarFill",
  },
  "../data/questions": { DAILY_CHALLENGE_SIZE: 7 },
  "../quiz/quickQuiz": { QUICK_QUIZ_SIZE: 5 },
  "../gamification/rules": { REWARD_RULES: { lesson: 60, dailyCorrect: 5, daily: 20, perfectDaily: 10 } },
  "../hooks/usePlayerAvatar": { usePlayerAvatar: () => ({ ready: avatarReady, variant: avatarVariant }) },
  "../components/PlayerCharacter": { __esModule: true, default: "PlayerCharacter" },
  "../hooks/useKnowledgeProfile": { useKnowledgeProfile: () => profile },
  "../hooks/useAthensDate": { useAthensDate: () => "2026-11-03" },
  "../state/LearningSession": { useDailySnapshot: () => daily, useLearningSession: () => ({ store: { userId: null } }) },
  "../utils/dailySyncDocument": { dailyHistory: () => ["today", "yesterday"] },
  "../utils/progressStats": { calculateDailyChallengeProgress: () => ({ currentStreak: 2 }) },
});
const props = {
  categories, subcategories, featuredLesson: lessons[1], progressLoaded: true,
  completedCount: 1, savedCount: 2,
  inProgressLesson: lessons[0], inProgressAnsweredCount: 1, inProgressQuestionCount: 3,
  onResumeLesson: id => actions.push("resume:" + id),
  onOpenLesson: id => actions.push("lesson:" + id),
  onOpenCategory: id => actions.push("category:" + id),
  onStartDailyChallenge: () => actions.push("daily"),
  onOpenQuickQuiz: () => actions.push("quick-quiz"),
  onOpenHangman: () => actions.push("hangman"),
  onOpenProfile: () => actions.push("profile"),
};
let tree = home(props);
assert.ok(nodes(tree).some(node => node.props?.testID === "home-game-dashboard"));
assert.equal(nodes(tree).filter(node => node.type === "HomeAtlasBackground").length, 1,
  "one fixed atlas sits behind the Home dashboard");
assert.equal(tree.props.testID, "home-atlas-screen",
  "Home's atlas owns the viewport, not an individual dashboard card");
assert.equal(tree.props.children[0].type, "HomeAtlasBackground",
  "static atlas renders before the scrollable content");
assert.equal(tree.props.children[1].props.testID, "home-game-dashboard",
  "the existing dashboard scroll container stays intact");
assert.equal(tree.props.children[0].props.showAmbientMotion, true,
  "the default Home presentation retains all ambient effects");
atlasTestEnv.EXPO_PUBLIC_GNOSI_HOME_ATLAS_MODE = "static";
const staticHomeTree = home(props);
assert.equal(staticHomeTree.props.children[0].type, "HomeAtlasBackground");
assert.equal(staticHomeTree.props.children[0].props.showAmbientMotion, false,
  "static diagnostic mode removes only the ambient motion");
assert.equal(staticHomeTree.props.children[1].props.testID, "home-game-dashboard");
atlasTestEnv.EXPO_PUBLIC_GNOSI_HOME_ATLAS_MODE = "off";
const plainHomeTree = home(props);
assert.equal(plainHomeTree.props.children[0], null,
  "off diagnostic mode excludes the entire background");
assert.equal(plainHomeTree.props.children[1].props.testID, "home-game-dashboard",
  "dashboard navigation and layout remain mounted in all modes");
atlasTestEnv.EXPO_PUBLIC_GNOSI_HOME_ATLAS_MODE = undefined;

const homeEntranceOrder = [
  [0, "topBar"], [60, "home-primary-action"], [130, "actions"],
  [200, "home-exploration"],
];
const entranceSource = fs.readFileSync(
  path.join(root, "src/screens/HomeScreen.tsx"), "utf8");
for (const [delay, section] of homeEntranceOrder) {
  const expected = section === "topBar" ? `<MotionView entranceDelay={${delay}} style={styles.topBar}`
    : section === "home-primary-action" ? `<MotionPressable entranceDelay={${delay}} testID="home-primary-action"`
    : section === "actions" ? `<MotionView entranceDelay={${delay}} style={{ ...styles.actions,`
    : `<MotionView entranceDelay={${delay}} testID="${section}"`;
  assert.ok(entranceSource.includes(expected),
    `Home entrance order must preserve the established ${section} delay of ${delay} ms`);
}

assert.ok(!nodes(tree).some(node => node.type === "FantasyMap" || node.props?.children === "Πού θα ταξιδέψεις;"));
const press = (id, value = tree) => {
  const target = nodes(value).find(node => node.props?.testID === id);
  assert.ok(target, id + " must exist");
  target.props.onPress();
  return target;
};
press("home-primary-action");
press("home-daily-quiz");
press("home-quick-quiz");
press("home-level-profile");
assert.equal(nodes(tree).find(node => node.props?.testID === "home-level-profile").props.style.borderWidth,
  undefined, "level badge has no duplicate native border outside its SVG ring");
assert.deepEqual(actions, ["resume:0", "daily", "quick-quiz", "profile"]);
assert.ok(!nodes(tree).some(node => node.props?.testID === "home-xp-ring"),
  "the avatar ring is a plain frame; level progress is shown once, in the XP bar");
assert.ok(nodes(tree).some(node => node.props?.testID === "home-avatar-frame"));
assert.equal(nodes(tree).find(node => node.props?.testID === "home-level").props.children, 3);
const levelBadge = nodes(tree).find(node => node.props?.testID === "home-level-profile");
const portrait = () => nodes(tree).find(node => node.type === "PlayerCharacter");
assert.equal(portrait().props.variant, "female");
assert.equal(portrait().props.level, 3);
assert.equal(portrait().props.size, 38, "Avatar stays within the existing ring");
avatarVariant = "male";
tree = home(props);
assert.equal(portrait().props.variant, "male", "Home reflects an appearance change without relaunch");
const previousLevel = profile.profile.level;
profile.profile.level = 5;
tree = home(props);
assert.equal(portrait().props.level, 5, "The same appearance follows a new class level");
assert.equal(portrait().props.variant, "male");
profile.profile.level = previousLevel;
avatarReady = false;
tree = home(props);
assert.equal(portrait(), undefined, "Do not flash the wrong avatar before preference hydration");
avatarReady = true;
tree = home(props);

assert.equal(levelBadge.props.style.width, 50, "level ring retains a compact 50pt footprint");
assert.ok(!nodes(levelBadge).some(node => node.props?.children === "Επίπεδο"),
  "level caption is not displayed beside the ring");
assert.match(levelBadge.props.accessibilityLabel, /Επίπεδο 3/,
  "the level remains understandable to screen readers");
assert.equal(nodes(tree).filter(node => node.props?.testID?.startsWith("home-category-")).length, categories.length);
press("home-category-history");
assert.equal(actions.at(-1), "category:history");
const textById = (id, t = tree) => nodes(t).find(node => node.props?.testID === id);
assert.equal(textById("home-next-level").props.children, "450 XP ως το επίπεδο 4",
  "Home explains how much XP remains to reach the next level");
profile = { ...profile, ready: false };
assert.equal(textById("home-next-level", home(props)).props.children, "Φόρτωση προόδου…",
  "pending profile data never appears as earned progress");
profile = { ...profile, ready: true };
assert.equal(textById("home-lesson-progress").props.children, "1/3 ερωτήσεις");
assert.match(textById("home-primary-action").props.accessibilityLabel, /1 από 3 ερωτήσεις/);
assert.match(textById("home-category-history").props.accessibilityHint, /μάθημα που συνεχίζεις/);
assert.equal(textById("home-category-science").props.accessibilityHint, undefined);
assert.equal(textById("home-hero-location").props.children, "Ιστορία · Αρχαία Ελλάδα",
  "continue card shows real category and subcategory titles");
assert.match(textById("home-primary-action").props.accessibilityLabel, /Ιστορία · Αρχαία Ελλάδα/);
// A 740pt window is a tight layout: the hero keeps its gradient but drops the landmark,
// which would otherwise sit under a one-line title. Taller phones show it.
assert.equal(nodes(textById("home-primary-action")).find(node => node.type === "HomeLessonBackdrop")
  .props.subcategoryId, undefined, "tight screens hide the hero landmark");
homeWindowHeight = 900;
assert.equal(nodes(textById("home-primary-action", home(props))).find(node => node.type === "HomeLessonBackdrop")
  .props.subcategoryId, "ancient-greece", "hero decoration follows the actual lesson destination");
assert.equal(nodes(textById("home-primary-action", home({ ...props, inProgressLesson: null })))
  .find(node => node.type === "HomeLessonBackdrop").props.categoryId, "science");
homeWindowHeight = 740;
const longLessonTitle = "Πελοποννησιακός Πόλεμος: φόβος, επιλογές και εξάντληση";
const longTitleTree = home({ ...props, inProgressLesson: { ...lessons[0], title: longLessonTitle } });
assert.equal(nodes(longTitleTree).find(node => node.props?.children === longLessonTitle)
  .props.numberOfLines, undefined, "long lesson titles wrap instead of losing their ending");
const nextLessonTree = home({ ...props, inProgressLesson: null, completedCount: 39 });
assert.equal(textById("home-lesson-progress", nextLessonTree), undefined,
  "a recommended lesson does not inherit progress from the resumed lesson");
assert.equal(textById("home-category-history", nextLessonTree).props.accessibilityHint, undefined,
  "world highlights refer only to the lesson actually being resumed");
assert.ok(!nodes(nextLessonTree).some(node => typeof node.props?.children === "string"
  && node.props.children.includes("39 ολοκληρωμένα")), "unrelated completion totals are absent");
assert.equal(nodes(textById("home-primary-action")).filter(node => node.type === "HeroAccent").length, 0,
  "Continue has one border, with no duplicate animated rim");
assert.equal(textById("home-primary-action").props.style({ pressed: false })[0].borderColor, "#595375",
  "Continue uses a single restrained border");
const filledSegments = () => nodes(tree).filter(node => node.props?.testID === "home-daily-segment-filled").length;
const emptySegments = () => nodes(tree).filter(node => node.props?.testID === "home-daily-segment-empty").length;
assert.equal(filledSegments(), 7, "completed daily quiz fills every segment");
assert.equal(emptySegments(), 0);
assert.ok(textById("home-daily-next"), "a finished daily quiz counts down to the next one");
assert.equal(textById("home-daily-answered"), undefined, "the finished quiz shows its countdown instead of a count");
assert.ok(textById("home-daily-done"), "a finished daily quiz shows a check in the corner");
assert.equal(textById("home-daily-reward"), undefined, "no reward is advertised once the quiz is done");
assert.equal(textById("home-daily-quiz").props.accessibilityLabel.includes("7 από 7"), true);
assert.equal(textById("home-daily-quiz").props.style({ pressed: false })[0].minHeight, 96,
  "daily card keeps its current compact footprint");
// Each category uses its own bundled square artwork. Keep navigation,
// accessibility, responsive sizing and the unknown-category fallback intact.
for (const category of categories) {
  const card = nodes(tree).find(node => node.props?.testID === "home-category-" + category.id);
  assert.equal(card.props.accessibilityRole, "button");
  assert.match(card.props.accessibilityLabel, /Άνοιξε τη θεματική/);
  assert.ok(card.props.style({ pressed: false })[0].minHeight >= 44, "world nodes keep a 44pt tap target");
  assert.equal(card.props.style({ pressed: false })[0].borderWidth, undefined, "world nodes have no card border");
  assert.ok(!nodes(card).some(node => node.props?.children === category.emoji),
    "artwork replaces emoji for " + category.id);
  const Illustration = worldArtwork[category.id];
  assert.equal(typeof Illustration, "function");
  const illustrationNode = nodes(card).find(node => node.type === Illustration);
  assert.ok(illustrationNode, "category card displays its artwork for " + category.id);
  assert.equal(illustrationNode.props.size, Math.round(dashboardLayout.homeDashboardLayout(610, 360).iconSize * 0.8), "artwork follows the shared budget and sits inside its ring");
  assert.equal(illustrationNode.props.displayScale, 1.18);

  const wrapper = Illustration({ size: 32, displayScale: 1.18 });
  assert.equal(wrapper.props.icon, category.id);
  assert.ok(wrapper.props.testID);
  // Render the inner, hook-free artwork component and inspect the actual
  // native Image source rather than the obsolete SVG path geometry.
  const art = wrapper.type(wrapper.props);
  assert.equal(art.type, "Image");
  assert.equal(art.props.source, iconFiles[category.id]);
  assert.equal(art.props.accessible, false, "art is decorative");
  assert.equal(art.props.pointerEvents, "none", "card owns taps");
  assert.equal(art.props.style.width, 32);
  assert.equal(art.props.style.height, 32);
  assert.equal(art.props.contentFit, "contain", "transparent subject is not cropped");
  assert.equal(art.props.style.borderRadius, undefined, "soft edges are not clipped");
  assert.equal(art.props.style.transform[0].scale, 1.18);
  const asset = iconFiles[category.id];
  const assetPath = path.join(root, "assets/category-world-icons/faceted", asset);
  assert.ok(fs.existsSync(assetPath), "bundled artwork exists: " + asset);
  // Each low-distraction illustration must retain a real alpha channel.
  // The WebP extended header flags alpha at bit 4 and encodes a 192px canvas.
  const iconHeader = fs.readFileSync(assetPath).subarray(0, 30);
  assert.equal(iconHeader.toString("ascii", 0, 4), "RIFF");
  assert.equal(iconHeader.toString("ascii", 8, 12), "WEBP");
  assert.equal(iconHeader.toString("ascii", 12, 16), "VP8X");
  assert.ok(iconHeader[20] & 0x10, "transparent artwork is preserved: " + asset);
  assert.equal(iconHeader[24] | (iconHeader[25] << 8) | (iconHeader[26] << 16), 191,
    "icon dimensions remain 192px: " + asset);
  card.props.onPress();
  assert.equal(actions.at(-1), "category:" + category.id,
    "category navigation unchanged");
}
const artworkSource = fs.readFileSync(
  path.join(root, "src/components/worldIcons/CategoryArtworkIcons.tsx"), "utf8");
assert.match(artworkSource, /accessible=\{false\}/,
  "decorative art must be hidden from accessibility");
assert.match(artworkSource, /pointerEvents="none"/,
  "only the category card owns touch events");
assert.match(artworkSource, /contentFit="contain"/,
  "square art retains its aspect ratio");
const { readingCategories } = require("./helpers/load-typescript.cjs").load("src/data/readingCatalogue.ts");
const readingWorldTree = home({ ...props, categories: readingCategories });
const readingWorldCards = nodes(readingWorldTree).filter(node => node.props?.testID?.startsWith("home-category-"));
assert.equal(readingWorldCards.length, 4);
for (const [index, card] of readingWorldCards.entries()) {
  const category = readingCategories[index];
  assert.equal(card.props.style({ pressed: false })[1].width, "25%", "the four reading worlds share one row");
  assert.ok(category.shortTitle, "every reading world has a compact Home name");
  const worldLabel = nodes(card).find(node => node.props?.children === category.shortTitle);
  assert.ok(worldLabel, "the world node displays its compact name");
  assert.equal(worldLabel.props.numberOfLines, 2, "compact names never break mid-word across three lines");
  assert.match(card.props.accessibilityLabel, new RegExp(category.title), "screen readers still hear the full title");
  assert.ok(nodes(card).some(node => node.type === worldArtwork[category.id]), "every reading world uses bundled art");
}
assert.doesNotMatch(fs.readFileSync(path.join(root, "src/screens/HomeScreen.tsx"), "utf8"), /strokeDasharray="\d|WorldRoute/,
  "worlds are independent, so no route or dotted line links them");
const ringTree = home({ ...props, categories: readingCategories, worldProgress: { history: { completed: 3, total: 12 } } });
const historyRing = textById("home-world-ring-history", ringTree);
const ringCircumference = 2 * Math.PI * historyRing.props.r;
assert.ok(Math.abs(Number(historyRing.props.strokeDasharray.split(" ")[0]) - ringCircumference * 0.25) < 0.01,
  "the ring fills with the share of finished lessons");
assert.equal(textById("home-world-ring-science", ringTree), undefined, "an untouched world shows only the track");
const futureCategory = { id: "future-world", title: "Νέος κόσμος", emoji: "🌟" };
const futureTree = home({ ...props, categories: [...categories, futureCategory] });
const futureCard = nodes(futureTree).find(node => node.props?.testID === "home-category-future-world");
assert.ok(nodes(futureCard).some(node => node.props?.children === "🌟"),
  "new/unknown categories safely fall back to their emoji");
futureCard.props.onPress();
assert.equal(actions.at(-1), "category:future-world");
const streakSlot = nodes(tree).find(node => node.type === HomeStreakBadge);
assert.ok(streakSlot, "Home uses the compact daily streak badge");
assert.equal(streakSlot.props.streak, 2,
  "the badge receives the existing daily quiz streak");
const renderedStreak = HomeStreakBadge({ streak: streakSlot.props.streak });
assert.match(renderedStreak.props.accessibilityLabel, /καθημερινού κουίζ/);
assert.equal(renderedStreak.props.testID, "home-quiz-streak");
assert.equal(nodes(renderedStreak).find(node => node.props?.testID === "home-streak-count").props.children, 2);
assert.equal(nodes(renderedStreak).filter(node => node.type === "circle").length, 0,
  "a daily streak does not imply a percentage of completion");
assert.equal(nodes(renderedStreak).filter(node => node.type === "path").length, 2,
  "the compact streak has flame artwork");
assert.equal(renderedStreak.props.children[0].type, "MotionFlame",
  "the flame appears first in the compact horizontal streak badge");
assert.equal(renderedStreak.props.children[0].props.lit, true, "a live streak flickers");
assert.equal(renderedStreak.props.children[0].props.children.type, "svg");
assert.equal(HomeStreakBadge({ streak: 0 }).props.children[0].props.lit, false, "no streak, no flicker");
assert.equal(nodes(HomeStreakBadge({ streak: 0 })).filter(node => node.props?.testID === "home-streak-count").length, 0,
  "a zero streak shows the dimmed flame without a bare 0");
assert.equal(renderedStreak.props.children[1].props.testID, "home-streak-count",
  "the streak number is directly beside the flame");
for (const streak of [1, 2, null]) {
  const badge = HomeStreakBadge({ streak });
  assert.equal(nodes(badge).filter(node => node.type === "Text").length, 1,
    "the streak badge shows only the number, without a day caption");
}
const loadingStreak = HomeStreakBadge({ streak: null });
assert.match(loadingStreak.props.accessibilityLabel, /Φόρτωση/);
assert.equal(nodes(loadingStreak).find(node => node.props?.testID === "home-streak-count").props.children, "—");
// A missing or broken streak is dimmed rather than shown as a bright "0".
const mergedStyle = style => [style].flat(Infinity).filter(Boolean).reduce((all, part) => ({ ...all, ...part }), {});
assert.equal(mergedStyle(HomeStreakBadge({ streak: 0 }).props.style).opacity, 0.45, "a zero streak is dimmed");
assert.equal(mergedStyle(HomeStreakBadge({ streak: null }).props.style).opacity, 0.45, "a loading streak is dimmed");
assert.equal(mergedStyle(HomeStreakBadge({ streak: 3 }).props.style).opacity, undefined, "an active streak stays bright");

// The next lesson states its reading time; a resumed lesson keeps its question count instead.
const timedTree = home({ ...props, inProgressLesson: null, featuredLesson: { ...lessons[1], readingMinutes: 6 } });
assert.equal(textById("home-lesson-time", timedTree).props.children, "6\u2032 ανάγνωση");
assert.match(textById("home-primary-action", timedTree).props.accessibilityLabel, /6 λεπτά ανάγνωσης/);
assert.equal(textById("home-lesson-time"), undefined, "a resumed lesson shows its questions, not reading time");

// World nodes show progress as a ring only; the numbers live on Progress.
const worldProgress = { history: { completed: 3, total: 12 }, science: { completed: 5, total: 5 }, nature: { completed: 0, total: 0 } };
const progressTree = home({ ...props, worldProgress });
assert.ok(!nodes(progressTree).some(node => /^home-world-progress-/.test(node.props?.testID ?? "")), "no count pill repeats Progress");
assert.ok(textById("home-world-ring-history", progressTree), "a started world fills its ring");
assert.match(textById("home-category-history", progressTree).props.accessibilityLabel, /3 από 12 μαθήματα ολοκληρωμένα/,
  "the screen reader still hears what the ring shows");
assert.equal(textById("home-world-ring-science", progressTree).props.stroke, "#D9B46A", "a finished world's ring turns brass");
assert.equal(textById("home-world-ring-nature", progressTree), undefined, "a world without lessons draws no arc");
assert.equal(textById("home-world-ring-history", home({ ...props, worldProgress, progressLoaded: false })), undefined,
  "no arc flashes before progress loads");

// Quick Quiz shares the daily card's segment bar and shows a round in progress.
const quickIdle = home(props);
assert.equal(nodes(quickIdle).filter(node => node.props?.testID === "home-quick-segment-empty").length, 5);
const quickTree = home({ ...props, quickQuizInProgress: true, quickQuizAnswered: 2 });
assert.equal(nodes(quickTree).filter(node => node.props?.testID === "home-quick-segment-filled").length, 2);
assert.match(textById("home-quick-quiz", quickTree).props.accessibilityLabel, /2 από 5/);
assert.equal(nodes(home({ ...props, quickQuizInProgress: false, quickQuizAnswered: 4 }))
  .filter(node => node.props?.testID === "home-quick-segment-filled").length, 0, "a finished round shows no stale progress");
// Mini games use faceted artwork, delivered like the world icons.
for (const [tile, game] of [["home-hangman", "hangman"], ["home-pvp", "friends"]]) {
  assert.equal(nodes(textById(tile)).find(node => node.type === "MiniGameIcon").props.game, game, tile + " shows its artwork");
}
const miniIcons = compile("src/components/MiniGameIcons.tsx", {
  "expo-image": { Image: "Image" },
  "../../assets/mini-game-icons/faceted/hangman.webp": "hangman.webp",
  "../../assets/mini-game-icons/faceted/friends.webp": "friends.webp",
});
const hangmanArt = miniIcons({ game: "hangman" });
assert.equal(hangmanArt.props.source, "hangman.webp");
assert.equal(hangmanArt.props.accessible, false, "mini-game art is decorative");
assert.equal(hangmanArt.props.pointerEvents, "none", "the tile owns the tap");
assert.equal(hangmanArt.props.contentFit, "contain");
for (const game of ["hangman", "friends"]) {
  const header = fs.readFileSync(path.join(root, "assets/mini-game-icons/faceted", game + ".webp")).subarray(0, 30);
  assert.equal(header.toString("ascii", 8, 12), "WEBP", game + " is WebP");
  assert.equal(header.toString("ascii", 12, 16), "VP8X");
  assert.ok(header[20] & 0x10, game + " keeps its alpha channel");
  assert.equal(header[24] | (header[25] << 8) | (header[26] << 16), 191, game + " is 192px like the world icons");
}
// Mini-game titles never wrap (a wrapped title pushed Home past one screen),
// and the friends tile keeps its own colours.
for (const title of ["Κρεμάλα", "Με φίλους"]) {
  assert.equal(nodes(tree).find(node => node.props?.children === title).props.numberOfLines, 1, title + " stays on one line");
}
assert.notEqual(mergedStyle(textById("home-pvp").props.style).borderColor,
  mergedStyle(textById("home-hangman").props.style).borderColor, "the friends tile has its own border colour");
assert.ok(nodes(tree).some(node => node.props?.children === "Καθημερινό Κουίζ"), "Home uses Greek for the daily quiz");
assert.equal(textById("home-quick-topics", home({ ...props, quickQuizTopics: ["Ιστορία", "Επιστήμη", "Φύση", "Τεχνολογία"] })).props.children,
  "Ιστορία και 3 ακόμη", "Quick Quiz names its first interest and counts the rest in words, not as a +N that reads like XP");
assert.equal(textById("home-quick-topics", home({ ...props, quickQuizTopics: ["Ιστορία"] })).props.children, "Ιστορία");
assert.equal(textById("home-quick-topics").props.children, "Από όλα τα θέματα", "no interests yet means every topic");
// The counter is the number of submitted answers, not the current index,
// correct answers, or a streak. It is scoped to today's Athens daily record.
daily = { ready: true, doc: { days: { "2026-11-03": {
  record: { completed: false, started: true, currentIndex: 2, answers: { "0": 2, "1": 0, "2": 1 } },
} } } };
tree = home(props);
assert.equal(textById("home-daily-answered").props.children, "Συνέχισε · 3/7");
assert.equal(textById("home-daily-reward").props.children, "έως +65 XP",
  "the corner shows the most XP the daily quiz can still award, not a second progress count");
assert.equal(filledSegments(), 3, "one segment fills for each answer submitted today");
assert.equal(emptySegments(), 4);
assert.match(textById("home-daily-quiz").props.accessibilityLabel, /3 από 7/);
daily = { ready: true, doc: { days: { "2026-11-02": {
  record: { completed: true, answers: completeDailyAnswers },
} } } };
tree = home(props);
assert.equal(filledSegments(), 0, "yesterday’s progress does not fill today’s segments");
assert.equal(textById("home-daily-answered").props.children, "Κράτα το σερί σου",
  "yesterday's completed quiz does not count towards today's progress; a live streak is nudged to continue");
daily = { ready: false, doc: { days: {} } };
tree = home(props);
assert.equal(filledSegments(), 0, "loading state must not claim completed segments");
assert.equal(textById("home-daily-answered").props.children, "Φόρτωση…",
  "unknown loading progress must not appear as zero");
assert.match(textById("home-daily-quiz").props.accessibilityLabel, /φόρτωση προόδου/);
daily = { ready: true, doc: { days: { "2026-11-03": {
  record: { completed: true, started: true, currentIndex: 6, answers: completeDailyAnswers },
} } } };
tree = home(props);
assert.equal(nodes(tree).filter(node => node.props?.accessibilityLabel?.includes("Αναζήτηση")).length, 0);
// Unavailable games no longer consume space or expose dead actions.
assert.equal(nodes(tree).filter(node => node.props?.testID?.startsWith("home-mini-game")).length, 0);
assert.ok(!nodes(tree).some(node => node.props?.children === "Σύντομα"));
assert.ok(!nodes(tree).some(node => node.props?.children === "7 κόσμοι"));

// The Home chart now uses a cached WebP instead of a full-screen live SVG.
// Verify immediate static artwork, viewport-driven ambient overlays and no
// remounting/late reveal when the measured size changes.
let atlasSize = { width: 0, height: 0 };
const atlas = compile("src/components/HomeAtlasBackground.tsx", {
  react: {
    memo: component => component,
    useState: initial => [atlasSize ?? initial, next => {
      atlasSize = typeof next === "function" ? next(atlasSize) : next;
    }],
  },
  "expo-image": { Image: "Image" },
  "../../assets/atlas-export-preview/home.webp": "home.webp",
  "./HomeAtlasMotion": {
    HomeAtlasAmbientGlow: "HomeAtlasAmbientGlow",
    HomeAtlasTwinkles: "HomeAtlasTwinkles",
  },
});
let atlasTree = atlas();
assert.equal(atlasTree.props.testID, "home-atlas-background");
assert.equal(atlasTree.props.pointerEvents, "none", "atlas cannot intercept card taps");
assert.equal(atlasTree.props.accessible, false, "decorative atlas stays out of the accessibility tree");
let atlasImage = nodes(atlasTree).find(node => node.type === "Image");
assert.ok(atlasImage, "static chart is mounted without waiting for viewport measurement");
assert.equal(atlasImage.props.source, "home.webp");
assert.equal(atlasImage.props.contentFit, "fill");
assert.equal(atlasImage.props.transition, 0, "static artwork must not fade in after cards");
assert.equal(atlasImage.props.cachePolicy, "memory-disk");
assert.equal(nodes(atlasTree).filter(node => node.type === "HomeAtlasAmbientGlow").length, 0,
  "ambient overlay waits until measurement");
atlasTree.props.onLayout({ nativeEvent: { layout: { width: 390, height: 844 } } });
atlasTree = atlas();
atlasImage = nodes(atlasTree).find(node => node.type === "Image");
assert.equal(nodes(atlasTree).filter(node => node.type === "Image").length, 1,
  "measured screen retains one static chart image");
assert.equal(nodes(atlasTree).filter(node => node.type === "HomeAtlasReveal").length, 0,
  "background has no deferred reveal layer");
assert.equal(nodes(atlasTree).filter(node => node.type === "HomeAtlasAmbientGlow").length, 1,
  "one small compositor-friendly atmosphere overlay is animated");
assert.equal(nodes(atlasTree).filter(node => node.type === "HomeAtlasTwinkles").length, 1,
  "star twinkles are isolated from static artwork");
const motionlessAtlas = atlas({ showAmbientMotion: false });
assert.equal(nodes(motionlessAtlas).filter(node => node.type === "Image").length, 1,
  "static mode retains the bundled atlas artwork");
assert.equal(nodes(motionlessAtlas).filter(node => node.type === "HomeAtlasAmbientGlow").length, 0,
  "static diagnostic mode mounts no ambient glow");
assert.equal(nodes(motionlessAtlas).filter(node => node.type === "HomeAtlasTwinkles").length, 0,
  "static diagnostic mode mounts no twinkles");
atlasTree.props.onLayout({ nativeEvent: { layout: { width: 844, height: 390 } } });
atlasTree = atlas();
assert.equal(nodes(atlasTree).filter(node => node.type === "Image").length, 1,
  "landscape rotation reuses a single cached background image");
assert.equal(nodes(atlasTree).find(node => node.type === "HomeAtlasAmbientGlow").props.width, 844);
assert.equal(nodes(atlasTree).find(node => node.type === "HomeAtlasAmbientGlow").props.height, 390);
const staticAtlasSource = fs.readFileSync(
  path.join(root, "src/components/HomeAtlasBackground.tsx"), "utf8");
assert.ok(!/withRepeat\(|withTiming\(|useSharedValue\(|setInterval\(/.test(staticAtlasSource),
  "all time-based motion stays isolated outside the static chart");
assert.match(staticAtlasSource, /memo\(HomeAtlasBackground\)/,
  "dashboard updates should not redraw the atlas");
assert.match(staticAtlasSource, /absoluteFill/,
  "atlas stays fixed outside the scrollable dashboard");
assert.doesNotMatch(staticAtlasSource, /setTimeout|setInterval|HomeAtlasReveal|atlasReady/,
  "Home background mounts directly without deferred work");

// Verify reduced motion without a simulator: the new effects animate only
// native view opacity and do not animate any SVG property on each frame.
let homeAmbientReduced = true;
let homeAmbientLoops = 0;
const atlasMotion = compile("src/components/HomeAtlasMotion.tsx", {
  react: { useEffect: fn => fn() },
  "react-native-reanimated": {
    __esModule: true,
    default: { View: "AnimatedView" },
    Easing: { sin: x => x, cubic: x => x, inOut: fn => fn, out: fn => fn },
    useReducedMotion: () => homeAmbientReduced,
    useSharedValue: initial => ({ value: initial }),
    useAnimatedStyle: fn => fn(),
    cancelAnimation: () => {},
    withDelay: (_delay, result) => result,
    withSequence: (...values) => values.at(-1),
    withRepeat: result => { homeAmbientLoops++; return result; },
    withTiming: value => value,
  },
  "react-native-svg": { ...svg, RadialGradient: "radialGradient", Ellipse: "ellipse" },
}, true);
assert.equal(atlasMotion.HomeAtlasReveal, undefined,
  "the late full-screen fade was removed; only ambient motion remains");
const glow = atlasMotion.HomeAtlasAmbientGlow({ width: 390, height: 844 });
assert.equal(glow.type, "View", "the ambient glow is static, not an animated view");
assert.equal(glow.props.testID, "home-atlas-motion-glow");
assert.equal(glow.props.pointerEvents, "none");
assert.equal(glow.props.accessible, false);
assert.equal(glow.props.style[2].opacity, 0.065);
assert.equal(nodes(glow).filter(node => node.type === "ellipse").length, 1,
  "the glow's geometry stays static inside a separately composited view");
const skyTwinkles = atlasMotion.HomeAtlasTwinkles({ width: 390, height: 844 });
assert.equal(skyTwinkles.props.pointerEvents, "none");
const starNodes = [skyTwinkles.props.children].flat(Infinity);
assert.equal(starNodes.length, 4, "at most four small stars twinkle");
for (const node of starNodes) {
  const dot = node.type(node.props);
  assert.equal(dot.type, "AnimatedView");
  assert.equal(dot.props.pointerEvents, "none");
  assert.equal(dot.props.accessible, false);
  assert.equal(dot.props.style[2].opacity, 0.17);
  assert.equal(dot.props.style[0].width, 3,
    "stars are tiny composited views, not animated SVG nodes");
}
assert.equal(homeAmbientLoops, 0, "reduce motion prevents every infinite loop");
homeAmbientReduced = false;
atlasMotion.HomeAtlasAmbientGlow({ width: 390, height: 844 });
for (const node of starNodes) node.type(node.props);
assert.equal(homeAmbientLoops, 4,
  "only the four tiny stars loop during normal motion; the glow is static");
const atlasMotionSource = fs.readFileSync(path.join(root, "src/components/HomeAtlasMotion.tsx"), "utf8");
assert.doesNotMatch(atlasMotionSource, /-1, false/, "star twinkles stop after a bounded number of cycles");
const nativeMotionSource = fs.readFileSync(
  path.join(root, "src/components/HomeAtlasMotion.tsx"), "utf8");
assert.ok(!/useAnimatedProps|Animated\.createAnimatedComponent|strokeDashoffset/.test(nativeMotionSource),
  "no background SVG property is animated on the UI thread");
assert.match(nativeMotionSource, /useReducedMotion/,
  "ambient animations always respect reduced motion");
const homeMotionSourceCheck = fs.readFileSync(
  path.join(root, "src/components/HomeMotion.tsx"), "utf8");
assert.match(homeMotionSourceCheck, /export function MotionShimmer/,
  "the original Continue button shimmer remains installed");
assert.match(homeMotionSourceCheck, /withTiming\(width \+ 42/,
  "the Continue shimmer's original animation has not been changed");

// Exercise the actual Home screen at measured viewport sizes. Card sizing
// yields first, with full artwork retained on ordinary and tall phones.
homeScrollState = [0, 0];
const renderMeasuredHome = () => { homeScrollHookIndex = 0; return home(props); };
const scrollNode = () => nodes(renderMeasuredHome()).find(node => node.props?.testID === "home-game-dashboard");
let scroll = scrollNode();
for (const height of [650, 705, 880]) {
  scroll.props.onLayout({ nativeEvent: { layout: { height } } });
  const fitted = renderMeasuredHome();
  const hero = nodes(fitted).find(node => node.props?.testID === "home-primary-action");
  const expected = dashboardLayout.homeDashboardLayout(height, 360);
  assert.equal(hero.props.style({ pressed: false }).filter(Boolean).reduce((style, part) => ({ ...style, ...part }), {}).minHeight, expected.heroHeight);
  assert.equal(hero.props.style({ pressed: false })[0].flexGrow, undefined,
    "Continue cannot absorb unused viewport height as empty padding");
  assert.equal(nodes(fitted).find(node => node.type === worldArtwork.history).props.size, Math.round(46 * 0.8),
    "normal and large phones keep full category artwork after compacting cards");
  const sections = [scrollNode().props.children].flat(Infinity).filter(Boolean)
    .filter(node => !(node.props?.pointerEvents === "none" && [node.props.style].flat().some(style => style?.maxHeight === 28)));
  assert.equal(sections.length, 5);
  assert.equal(sections.at(-1).props.testID, "home-minigames-section");
  assert.ok(nodes(sections.at(-1)).some(n => n.props?.children === "Μίνι παιχνίδια"));
  assert.equal(nodes(sections.at(-1)).find(n => n.props?.testID === "home-hangman").props.onPress, props.onOpenHangman);
  assert.ok(!scrollNode().props.contentContainerStyle.some(style => style && style.height),
    "content uses natural height rather than a clipping bound");
}
scroll.props.onLayout({ nativeEvent: { layout: { height: 560 } } });
scroll.props.onContentSizeChange(360, 700);
assert.equal(scrollNode().props.scrollEnabled, true, "genuine overflow stays reachable");
scroll.props.onContentSizeChange(360, 560);
assert.equal(scrollNode().props.scrollEnabled, false);
homeScrollState = null;

// Home keeps only the Continue shimmer and the atlas stars as ambient motion,
// and both stop after a bounded number of passes so the UI thread can idle.
const homeMotionSource = fs.readFileSync(path.join(root, "src/components/HomeMotion.tsx"), "utf8");
for (const removed of ["MotionCardGlint", "MotionQuizGlyph", "MotionCtaArrow", "MotionHeroAccent"]) {
  assert.ok(!homeMotionSource.includes("export function " + removed), removed + " stays removed");
}
const shimmerSource = homeMotionSource.slice(homeMotionSource.indexOf("export function MotionShimmer"));
assert.match(shimmerSource, /SHIMMER_PASSES, false/, "the Continue shimmer stops after a few passes");
assert.match(shimmerSource, /useReducedMotion/, "the Continue shimmer respects reduced motion");
const homeScreenSource = fs.readFileSync(path.join(root, "src/screens/HomeScreen.tsx"), "utf8");
assert.doesNotMatch(homeScreenSource, /MotionCardGlint|MotionQuizGlyph|MotionCtaArrow/,
  "Home cards carry no looping glints or bobbing icons");
const profileSource = fs.readFileSync(path.join(root, "src/screens/ProfileScreen.tsx"), "utf8");
assert.match(profileSource, /<QuickLink title="Αποθηκευμένα"/,
  "saved lessons are visible as a full Profile shortcut");
assert.match(profileSource, /title === "Αποθηκευμένα" \? "profile-saved-link"/,
  "saved lessons tile keeps its stable test ID");
const navigatorSource = fs.readFileSync(path.join(root, "src/navigation/AppNavigator.tsx"), "utf8");
assert.match(navigatorSource, /onSaved=\{\(\) => app\.setScreen\("saved"\)\}/,
  "profile saved shortcut opens existing saved lessons route");
assert.match(navigatorSource, /onBack=\{\(\) => navigateTo\("profile"\)\}/,
  "saved lessons return to their profile origin");

// The compact bottom navigation shows only three primary destinations.
const bottomNav = compile("src/components/BottomNavigation.tsx", {
  "react-native-safe-area-context": { useSafeAreaInsets: () => ({ bottom: 34 }) },
});
const bottomTree = bottomNav({ currentScreen: "home", onNavigate: destination => actions.push("nav:" + destination) });
const tabs = nodes(bottomTree).filter(node => node.props?.accessibilityRole === "tab");
assert.equal(tabs.length, 3);
assert.ok(!nodes(bottomTree).some(node => node.props?.children === "Αποθηκευμένα"),
  "saved lessons have no root tab");
assert.equal(tabs[0].props.accessibilityState.selected, true);
assert.equal(tabs[1].props.accessibilityState.selected, false);
assert.equal(tabs[2].props.accessibilityLabel, "Το προφίλ μου");
assert.equal(tabs[0].props.testID, "bottom-tab-home");
assert.ok(nodes(tabs[0]).some(node => node.props?.testID === "bottom-tab-indicator-home"),
  "the selected destination has a compact top indicator");
assert.ok(!nodes(tabs[1]).some(node => node.props?.testID?.startsWith("bottom-tab-indicator-")),
  "inactive destinations do not compete with the active indicator");
tabs[1].props.onPress();
assert.equal(actions.at(-1), "nav:progress");
assert.ok(nodes(bottomTree).some(node => Array.isArray(node.props?.style)
  && node.props.style[0]?.minHeight === 60 && node.props.style[1]?.paddingBottom === 34),
  "navigation preserves safe-area inset while remaining compact");

tree = home({ ...props, inProgressLesson: null });
assert.equal(textById("home-hero-location", tree).props.children,
  "Επιστήμη & Διάστημα · Αστρονομία & Διάστημα",
  "the next-lesson card resolves the featured lesson's own destination");
press("home-primary-action", tree);
assert.equal(actions.at(-1), "lesson:1");
tree = home({ ...props, inProgressLesson: null, featuredLesson: null });
assert.equal(textById("home-hero-location", tree), undefined,
  "empty hero should never display a stale category path");
press("home-primary-action", tree);
assert.equal(actions.at(-1), "category:history");
profile = { ready: false, profile: { level: 1, earned: 0, required: 200 } };
tree = home(props);
assert.equal(nodes(tree).find(node => node.props?.testID === "home-level").props.children, "—");
assert.ok(!nodes(tree).some(node => node.props?.testID === "home-xp-ring"));

// Keep the detailed islands accessible on CategoryScreen even though Home is now compact.
const categorySource = fs.readFileSync(path.join(root, "src/screens/CategoryScreen.tsx"), "utf8");
assert.match(categorySource, /<IslandAtlasMap/,
  "the Category screen uses its dedicated native island destinations");

// Each subcategory has an accessible, ordered series of checkpoints.
const adventurePaths = compile("src/data/lessonPaths.ts", {}, true);
const adventureLessons = adventurePaths.lessonPaths["ancient-greece"].map((id, index) => ({
  id, subcategoryId: "ancient-greece", title: "Ενότητα " + (index + 1),
}));
const adventureAccess = compile("src/utils/lessonPath.ts", {
  "../data/lessonPaths": adventurePaths,
  "./devLessonAccess": { devLessonsUnlocked: () => false },
}, true);
const adventureChapterPicker = compile("src/components/AdventureChapterPicker.tsx", {
  "react-native-safe-area-context": { SafeAreaProvider: "SafeAreaProvider", SafeAreaView: "SafeAreaView" },
}, true);
const adventureStubs = {
  "../components/AdventureChapterPicker": adventureChapterPicker,
  "../utils/lessonPath": adventureAccess,
  "react-native-worklets": { scheduleOnUI: worklet => worklet() },
};
const continueModule = compile("src/components/AtlasContinueCard.tsx", {
  "./HomeMotion": { MotionPressable: "Pressable" },
}, true);
const atlasContinueStub = { __esModule: true, default: "Pressable",
  atlasContinueStyles: continueModule.atlasContinueStyles };
const adventureModule = compile("src/screens/SubcategoryScreen.tsx", {
  ...adventureStubs,
  "../utils/devLessonAccess": { devLessonsUnlocked: () => false },
  "../components/AdventureAtlasBackground": { __esModule: true, default: "AtlasBackground" },
  "../components/AtlasContinueCard": atlasContinueStub,
  "../components/AdventureMotion": { AdventureProgressFill: "AdventureProgressFill", AdventureActiveHalo: "AdventureActiveHalo", AdventureContinueAccent: "AdventureContinueAccent", AdventureContinueArrow: "AdventureContinueArrow" },
  "../components/HomeMotion": { MotionView: "View", MotionPressable: "Pressable", MotionIcon: "View", MotionCounter: "Text" },
}, true);
const adventure = adventureModule.default;
// Automatic focus and "Η ΘΕΣΗ ΜΟΥ" now use the same checkpoint offset.
assert.equal(adventureModule.getAdventureCurrentOffset(2800, 4500, 500), 2700,
  "next checkpoint has the same offset whichever navigation initiates it");
assert.equal(adventureModule.getAdventureCurrentOffset(75, 1200, 600), 0,
  "early lessons do not introduce phantom scrolling");
assert.ok(adventureModule.getAdventureScrollDuration(2800) >= 3000,
  "UI-thread map glide must be noticeably slower over long journeys");
assert.ok(adventureModule.getAdventureScrollDuration(2800) <= 5200,
  "entry animation remains reasonably bounded");
assert.equal(adventureModule.getAdventureEntryOffset(2700, 4500, 500), 2588,
  "chapter marker remains visible near the top of the map pane");
assert.equal(adventureModule.getAdventureEntryOffset(500, 1200, 1100), 132,
  "entry offset is clamped on short maps");
assert.equal(adventureModule.getAdventureEntryOffset(75, 1200, 600), 0,
  "chapter I stays near the top");
const adventureProps = {
  category: categories[0], subcategory: { id: "ancient-greece", title: "Αρχαία Ελλάδα", description: "Ιστορικό ταξίδι" },
  lessons: adventureLessons, completedLessonIds: [], inProgressLessonIds: [], progressLoaded: true,
  onBack: () => actions.push("back"), onOpenLesson: id => actions.push("open:" + id),
};
tree = adventure(adventureProps);
assert.ok(nodes(tree).some(node => node.props?.testID === "subcategory-adventure-path"));
const emptyAdventure = nodes(adventure({ ...adventureProps, lessons: [] }));
assert.ok(emptyAdventure.some(node => node.props?.children === "Νέες αποστολές έρχονται"));
assert.ok(!emptyAdventure.some(node => node.props?.testID === "adventure-continue" ||
  node.props?.testID?.startsWith("adventure-node-")), "an empty path renders no destinations");
const ungroupedAdventure = nodes(adventure({ ...adventureProps, subcategory: subcategories[1],
  lessons: [{ id: "astronomy-introduction", subcategoryId: "space", title: "Ο ουρανός" }],
}));
assert.ok(!ungroupedAdventure.some(node => node.props?.testID === "adventure-chapters"),
  "a path without chapters has no picker");
assert.equal(nodes(tree).filter(node => node.props?.testID?.startsWith("adventure-node-")).length, 30);
assert.equal(nodes(tree).filter(node => node.props?.children?.startsWith?.("ΚΕΦΑΛΑΙΟ ")).length, 5);
const categoryHeader = nodes(tree).find(node => node.props?.testID === "adventure-category-header");
const categoryTitle = nodes(categoryHeader).find(node => node.props?.testID === "adventure-category-title");
assert.equal(categoryTitle.props.children, "ΙΣΤΟΡΙΑ",
  "the global Gnosi logo is replaced with the selected category");
assert.ok(!nodes(tree).some(node => node.props?.children === "ΓΝΩΣΗ"),
  "hide the redundant logo on the adventure screen");
assert.ok(!nodes(tree).some(node => node.props?.children === "Ο ΧΑΡΤΗΣ ΤΗΣ ΔΙΑΔΡΟΜΗΣ"),
  "avoid a second heading that pushes the map below the fold");
assert.ok(!nodes(tree).some(node => node.props?.children === "Ιστορικό ταξίδι"),
  "subcategory description no longer consumes the map viewport");
const compactCard = nodes(tree).find(node => node.props?.testID === "adventure-continue");
const progressInCard = nodes(compactCard).find(node => node.props?.testID === "adventure-progress");
assert.ok(progressInCard, "the only progress track is integrated into the Continue card");
assert.equal(compactCard.props.entranceDelay, 70, "Continue card uses the Home motion entrance");
assert.equal(categoryHeader.props.entranceDelay, 0, "fixed header uses the Home motion entrance");
const motionHeaderIcon = nodes(categoryHeader).find(node => node.props?.index === 0 &&
  nodes(node).some(child => child.props?.children === "✦"));
assert.ok(motionHeaderIcon,
  "the fixed header reuses Home's slow, reduced-motion-aware icon drift");
const progressCount = nodes(compactCard).find(node => node.props?.progressKey === "0/30");
assert.ok(progressCount, "completed-lesson count uses Home's one-shot counter animation");
assert.equal(progressCount.props.children, "0 / 30",
  "progress count retains the visible and accessible original text");
const progressFill = nodes(progressInCard).find(node => node.type === "AdventureProgressFill");
assert.ok(progressFill, "progress fill is animated without changing the accessible track");
assert.equal(progressInCard.props.style.height, 8,
  "compact progress track uses a subtly highlighted 8pt height");
assert.equal(progressInCard.props.style.borderColor, "#62597D",
  "progress track frame remains visibly distinct over the dark card");
assert.equal(nodes(compactCard).filter(node => node.type === "AdventureContinueAccent").length, 1,
  "only an actionable Continue card receives the one-shot perimeter highlight");
assert.equal(nodes(compactCard).filter(node => node.type === "AdventureContinueArrow").length, 1,
  "Continue icon receives a one-shot nudge without changing its tap target");
const pinnedFrame = nodes(tree).find(node => node.props?.testID === "adventure-map-viewport");
assert.equal(pinnedFrame.type, "View",
  "the scrollable adventure map mounts as a static viewport instead of a massive animated surface");
assert.equal(pinnedFrame.props.entranceDelay, undefined,
  "map entrance no longer competes with autoscroll and checkpoint animations");
assert.equal(pinnedFrame.props.style.flex, 1,
  "entrance animation does not change map viewport layout sizing");
assert.equal(pinnedFrame.props.style.marginBottom, 8,
  "atlas viewport leaves a small gap above the fixed bottom navigation");
assert.equal(pinnedFrame.props.style.paddingBottom, undefined,
  "navigation clearance remains outside the atlas and its scroll viewport");
const nestedScroll = nodes(pinnedFrame).find(node => node.props?.testID === "adventure-map-scroll");
assert.ok(nestedScroll, "the map has its own scroll container");
assert.equal(nodes(tree).filter(node => node.type === "ScrollView").length, 1,
  "the header and Continue card are outside the only ScrollView");
assert.ok(!nodes(pinnedFrame).some(node => node.props?.testID === "adventure-continue"),
  "the Continue card never moves with the map");
assert.equal(nestedScroll.props.contentContainerStyle.paddingBottom, 32,
  "map scroll has a little bottom breathing room");
assert.equal(typeof nestedScroll.props.onScrollBeginDrag, "function",
  "user drag can interrupt the entry glide");

assert.equal(nodes(tree).filter(node => node.props?.testID === "adventure-progress").length, 1);
assert.ok(nodes(compactCard).some(node => node.props?.children === "Αρχαία Ελλάδα"),
  "subcategory identity moves into the Continue card");
assert.equal(nodes(tree).find(node => node.props?.testID === "adventure-map").props.style[0].marginTop, 2,
  "no oversized gap before the map");
const headerBack = nodes(categoryHeader).find(node => node.props?.testID === "adventure-back");
headerBack.props.onPress();
assert.equal(actions.at(-1), "back", "compact header preserves back navigation");
assert.equal(headerBack.props.pressScale, 0.95,
  "Back reuses Home's press feedback without altering its 44pt hit target");
const first = nodes(tree).find(node => node.props?.testID === "adventure-node-ancient-athens");
const second = nodes(tree).find(node => node.props?.testID === "adventure-node-greek-world-not-a-country");
assert.equal(first.props.disabled, false);
assert.equal(second.props.disabled, true);
// On Android, locked checkpoints use ordinary native Pressables
// instead of mounting Reanimated hooks that cannot provide press feedback.
native.Platform.OS = "android";
const androidAdventureTree = adventure(adventureProps);
const androidStops = nodes(androidAdventureTree).filter(node =>
  node.props?.testID?.startsWith("adventure-node-"));
assert.equal(androidStops.length, 30, "Android retains all checkpoint controls");
assert.equal(androidStops.filter(node => node.type?.name === "AndroidLockedCheckpoint").length, 25,
  "locked Android checkpoints do not allocate Reanimated press animations");
assert.equal(androidStops.filter(node => node.type === "Pressable").length, 5,
  "each available chapter start keeps its animated press feedback");
const firstLockedAndroidStop = androidStops.find(node =>
  node.props.testID === "adventure-node-greek-world-not-a-country");
assert.equal(firstLockedAndroidStop.type(firstLockedAndroidStop.props).type, "Pressable",
  "the Android locked-stop wrapper forwards native pressable semantics");
assert.equal(firstLockedAndroidStop.props.disabled, true);
native.Platform.OS = "ios";
first.props.onPress();
assert.equal(actions.at(-1), "open:ancient-athens");
tree = adventure({ ...adventureProps, completedLessonIds: ["ancient-athens"] });
assert.equal(nodes(tree).find(node => node.props?.testID === "adventure-node-greek-world-not-a-country").props.disabled, false);
assert.equal(nodes(tree).find(node => node.props?.testID === "adventure-node-greek-history-through-evidence").props.disabled, true);

// Adventure 3.0: the geographical atlas belongs to the fixed map viewport,
// not the screen header or 30-lesson scrolling content. Scroll focus is unchanged.
const completedNineteen = adventureLessons.slice(0, 19).map(item => item.id);
tree = adventure({ ...adventureProps, completedLessonIds: completedNineteen });
const mapFrame = nodes(tree).find(node => node.props?.testID === "adventure-map");
const stops = nodes(mapFrame).filter(node => node.props?.testID?.startsWith("adventure-node-"));
const stopPositions = nodes(mapFrame).filter(node => Array.isArray(node.props?.style)
  && node.props.style[0]?.position === "absolute" && node.props.style[0]?.width === 148);
const width = mapFrame.props.style[1].width;
assert.equal(stops.length, 30);
assert.equal(stopPositions.length, 30);
const chapterMarker = nodes(mapFrame).find(node => node.props?.children === "ΚΕΦΑΛΑΙΟ 4");
assert.ok(chapterMarker, "chapter IV milestone is still positioned on the path");
assert.equal(chapterMarker.props.style.color, "#E3CEAA",
  "warm engraved chapter badges are distinct from the active violet checkpoint");
assert.equal(chapterMarker.props.style.top, -28,
  "chapter ornamentation must not shift the badge into previous lesson titles");
// Chapter badges sit 28pt above the following stop. Allow a full
// 3-line title but do not reserve empty space for redundant status captions.
const chapterBeginnings = [5, 11, 18, 24];
const routeCurves = new Set(nodes(mapFrame).filter(node => node.type === "path" && node.props?.d?.includes(" C "))
  .map(node => node.props.d));
assert.equal(routeCurves.size, 25, "the map draws only the connections inside its five chapters");
for (const start of chapterBeginnings) {
  const previousTop = stopPositions[start - 1].props.style[1].top;
  const chapterBadgeTop = stopPositions[start].props.style[1].top - 28;
  const worstCasePreviousEnd = previousTop + 74 + 5 + 3 * 16;
  const chapterY = stopPositions[start].props.style[1].top + 36;
  const followingLessonY = stopPositions[start + 1].props.style[1].top + 36;
  assert.ok(![...routeCurves].some(curve => curve.endsWith(" " + chapterY)),
    "the preceding chapter has no line into chapter " + start);
  assert.ok([...routeCurves].some(curve => curve.endsWith(" " + followingLessonY)),
    "the lessons inside the chapter still connect");
  assert.ok(chapterBadgeTop - worstCasePreviousEnd >= 20,
    "chapter " + start + " must clear a long 3-line Greek lesson title");
}
assert.equal(stopPositions[1].props.style[1].top - stopPositions[0].props.style[1].top, 142,
  "normal checkpoint density is unchanged outside chapter boundaries");
// The background now spans the complete fixed screen, behind the header,
// card and map. It is not inside the scrolling checkpoint subtree.
const atlasLayer = nodes(tree).find(node => node.props?.testID === "adventure-atlas-underlay");
assert.ok(atlasLayer, "Subcategory atlas underlay exists at the screen root");
assert.equal(atlasLayer.props.pointerEvents, "none", "atlas never intercepts taps");
assert.equal(tree.props.children[0].props.testID, "adventure-atlas-underlay",
  "background is behind the fixed header, Continue card and checkpoint map");
assert.ok(!nodes(categoryHeader).some(node => node.props?.testID === "adventure-atlas-underlay"),
  "atlas is independent of the fixed header");
assert.ok(!nodes(compactCard).some(node => node.props?.testID === "adventure-atlas-underlay"),
  "atlas is independent of the Continue card");
assert.equal(nodes(mapFrame).filter(node => node.type === "AtlasBackground").length, 0,
  "no oversized atlas is mounted inside the scrolling path");
assert.equal(nodes(nestedScroll).filter(node => node.props?.testID === "adventure-atlas-underlay").length, 0,
  "atlas stays fixed as the scroll content moves");
assert.equal(nodes(mapFrame).filter(node => node.type === "AdventureActiveHalo").length, 1,
  "only the active checkpoint receives a breathing halo");
const medallionParts = lessonId => {
  const press = nodes(mapFrame).find(node => node.props?.testID === "adventure-node-" + lessonId);
  assert.ok(press, "checkpoint must remain a separate accessible control");
  const outer = nodes(press).find(node =>
    Array.isArray(node.props?.style) && node.props.style[0]?.width === 74);
  const coin = nodes(outer).find(node =>
    Array.isArray(node.props?.style) && node.props.style[0]?.width === 69);
  const inset = nodes(coin).find(node =>
    node.props?.style?.[0]?.position === "absolute" && node.props?.style?.[0]?.top === 7);
  return { press, outer, coin, inset };
};
const completedMedal = medallionParts("ancient-athens");
const activeMedal = medallionParts("athenian-empire");
const lockedMedal = medallionParts("peloponnesian-war");
assert.equal(completedMedal.outer.props.style[1].borderColor, "#AE9671",
  "completed checkpoints use a bronze outer seal");
assert.equal(completedMedal.coin.props.style[1].backgroundColor, "#254339",
  "completed medallions retain a green completion core");
assert.equal(completedMedal.inset.props.style[1].borderColor, "#A8916B",
  "completed medallions have a restrained inner engraving");
assert.equal(activeMedal.outer.props.style[2].backgroundColor, "transparent",
  "active outer wrapper no longer adds an opaque competing circular band");
assert.equal(activeMedal.inset, undefined,
  "active checkpoint omits the extra inner engraving ring");
assert.equal(activeMedal.coin.props.style[2].borderColor, "#C5B7FF",
  "current checkpoint keeps one clear, brighter lavender coin rim");
assert.ok(nodes(activeMedal.press).some(node => node.type === "AdventureActiveHalo"),
  "only the current checkpoint has the single breathing outline");
assert.equal(lockedMedal.outer.props.style[3].borderColor, "#41495C",
  "locked checkpoints use a quiet weathered outer rim");
assert.equal(lockedMedal.inset.props.style[2].opacity, 0.32,
  "locked inner engraving stays subdued");
assert.equal(completedMedal.press.props.disabled, false);
assert.equal(activeMedal.press.props.disabled, false);
assert.equal(lockedMedal.press.props.disabled, true);
assert.equal(nodes(completedMedal.press).filter(node => node.type === "AdventureActiveHalo").length, 0,
  "completed stations never spawn ambient animations");
assert.equal(nodes(lockedMedal.press).filter(node => node.type === "AdventureActiveHalo").length, 0,
  "locked stations never spawn ambient animations");
assert.ok(!nodes(mapFrame).some(node => node.props?.children === "ΣΕ ΕΞΕΛΙΞΗ" ||
  node.props?.children === "ΕΠΟΜΕΝΟΣ ΣΤΑΘΜΟΣ"),
  "node state is conveyed by checkpoint styling, not redundant captions");
assert.ok(nodes(mapFrame).some(node => node.props?.pressScale === 0.96),
  "lesson checkpoint press feedback uses the existing MotionPressable");
assert.ok(stopPositions.every(node => node.props.style[1].left >= 0 &&
  node.props.style[1].left + 148 <= width), "all stop labels stay inside the map width");
assert.ok(nodes(mapFrame).some(node => node.type === "path" && node.props?.stroke === "#2E9A7E"),
  "completed legs use a green route");
assert.ok(nodes(mapFrame).some(node => node.type === "path" && node.props?.stroke === "#A89BFF"),
  "the next leg is distinctly highlighted");
assert.equal(nodes(mapFrame).filter(node => node.type === "path" &&
  node.props?.stroke === "#BBA889").length, routeCurves.size,
  "every connection inside a chapter receives a static engraved casing");
assert.ok(nodes(mapFrame).some(node => node.type === "path" && node.props?.stroke === "#3F9A7C"),
  "completed path receives a subtle static emerald halo");
assert.ok(nodes(mapFrame).some(node => node.type === "path" && node.props?.stroke === "#AD9FFB"),
  "the next active segment receives a lavender halo");
const titleOnMap = nodes(mapFrame).find(node => node.props?.testID === "adventure-label-athenian-empire");
assert.ok(titleOnMap, "checkpoint title remains visible on the path");
assert.equal(titleOnMap.props.numberOfLines, 3,
  "long Greek lesson titles may wrap onto a third line");
assert.equal(titleOnMap.props.adjustsFontSizeToFit, true,
  "small devices can shrink a long title rather than cut it");
assert.ok(titleOnMap.props.style[1].width > 148,
  "labels have a little more room without expanding checkpoint touch targets");
assert.ok(titleOnMap.props.style[1].width <= width * 0.51 + 0.001,
  "labels do not cross the map edges on narrow screens");
assert.ok(!("backgroundColor" in titleOnMap.props.style[0]),
  "titles no longer obscure the atlas with oversized dark rectangles");
assert.ok(titleOnMap.props.style[0].textShadowRadius >= 6,
  "titles use a subtle shadow for contrast against the atlas");
const longGreekTitle = "Όσα μετρούσε το ανάκτορο: εξουσία και εργασία στη μυκηναϊκή Πύλο";
const longLessonTree = adventure({
  ...adventureProps,
  lessons: adventureLessons.map((lesson, i) =>
    i === 5 ? { ...lesson, title: longGreekTitle } : lesson),
});
const longGreekLabel = nodes(longLessonTree).find(node =>
  node.props?.testID === "adventure-label-aegean-bronze-age");
assert.equal(longGreekLabel.props.children, longGreekTitle,
  "full editorial title is preserved without manually shortening content");
assert.equal(longGreekLabel.props.numberOfLines, 3,
  "long editorial titles get a third line while leaving node coordinates untouched");
const nineteenCount = nodes(tree).find(node => node.props?.progressKey === "19/30");
assert.equal(nineteenCount.props.children, "19 / 30",
  "counter reanimates only when completion changes, without affecting layout");
const nineteenProgress = nodes(tree).find(node => node.props?.testID === "adventure-progress");
assert.equal(nodes(nineteenProgress).find(node => node.type === "AdventureProgressFill").props.percent, 63,
  "animated fill receives the actual lesson completion percentage");
assert.equal(nineteenProgress.props.accessibilityValue.now, 19);
assert.equal(nineteenProgress.props.accessibilityValue.max, 30);
assert.ok(nodes(tree).find(node => node.props?.testID === "adventure-continue"),
  "Continue card stays visible with older completion history");
const next = nodes(tree).find(node => node.props?.testID === "adventure-continue");
next.props.onPress();
assert.equal(actions.at(-1), "open:athenian-empire", "Continue opens the next unlocked lesson");
const mapScroll = nodes(tree).find(node => node.props?.testID === "adventure-map-scroll");
assert.ok(mapScroll, "map remains independently scrollable");
assert.ok(!nodes(tree).some(node => node.props?.testID === "adventure-jump-to-current"),
  "the redundant Η ΘΕΣΗ ΜΟΥ button has been removed");
assert.ok(nodes(tree).find(node => node.props?.testID === "adventure-node-peloponnesian-war").props.disabled,
  "later lessons remain locked after jumping");
assert.ok(!nodes(tree).some(node => node.props?.children === "Ακολούθησε τους σταθμούς με τη σειρά."),
  "remove redundant tutorial copy above the first chapter");
tree = adventure({ ...adventureProps, progressLoaded: false });
assert.equal(nodes(tree).find(node => node.props?.testID === "adventure-node-ancient-athens").props.disabled, true);
const loadingCard = nodes(tree).find(node => node.props?.testID === "adventure-continue");
assert.equal(nodes(loadingCard).filter(node => node.type === "AdventureContinueAccent").length, 0,
  "loading/inactive Continue cards never flash their border");
assert.equal(nodes(loadingCard).filter(node => node.type === "AdventureContinueArrow").length, 0,
  "loading Continue cards have no animated chevron");

// Exercise the entry effect with stable hook state and measured ScrollView
// dimensions, rather than only testing the pure offset formula.
const motionState = { values: [0, 0, false], refs: [], effects: [], stateIndex: 0, refIndex: 0 };
const motionReact = {
  useMemo: fn => fn(),
  useState: initial => {
    const index = motionState.stateIndex++;
    if (!(index in motionState.values)) motionState.values[index] = initial;
    return [motionState.values[index], update => {
      const previous = motionState.values[index];
      motionState.values[index] = typeof update === "function" ? update(previous) : update;
    }];
  },
  useRef: initial => {
    const index = motionState.refIndex++;
    if (!motionState.refs[index]) motionState.refs[index] = { current: initial };
    return motionState.refs[index];
  },
  useEffect: effect => { motionState.effects.push(effect); },
};
const motionScreen = compile("src/screens/SubcategoryScreen.tsx", {
  react: motionReact,
  ...adventureStubs,
  "../utils/devLessonAccess": { devLessonsUnlocked: () => false },
  "../components/AdventureAtlasBackground": { __esModule: true, default: "AtlasBackground" },
  "../components/AtlasContinueCard": atlasContinueStub,
  "../components/AdventureMotion": { AdventureProgressFill: "AdventureProgressFill", AdventureActiveHalo: "AdventureActiveHalo", AdventureContinueAccent: "AdventureContinueAccent", AdventureContinueArrow: "AdventureContinueArrow" },
  "../components/HomeMotion": { MotionView: "View", MotionPressable: "Pressable", MotionIcon: "View", MotionCounter: "Text" },
});
const renderMotion = extra => {
  motionState.stateIndex = 0;
  motionState.refIndex = 0;
  motionState.effects = [];
  return motionScreen({ ...adventureProps, completedLessonIds: completedNineteen, ...extra });
};
let motionTree = renderMotion({ progressLoaded: false });
// Native layout supplies the visible scroll pane's dimensions (not the whole
// screen or 4300-point content). Verify screen/viewport resize independently.
let viewportLayout = nodes(motionTree).find(node => node.props?.testID === "subcategory-adventure-path");
viewportLayout.props.onLayout({ nativeEvent: { layout: { width: 320, height: 450 } } });
motionTree = renderMotion({ progressLoaded: false });
let fullAtlas = nodes(motionTree).find(node => node.type === "AtlasBackground");
assert.ok(fullAtlas, "measured map viewport mounts its atlas");
assert.equal(fullAtlas.props.width, 320);
assert.equal(fullAtlas.props.height, 450);
assert.ok(nodes(nodes(motionTree).find(node => node.props?.testID === "adventure-atlas-underlay"))
  .some(node => node.type === "AtlasBackground"), "rendered atlas stays in the screen-level underlay");
viewportLayout = nodes(motionTree).find(node => node.props?.testID === "subcategory-adventure-path");
viewportLayout.props.onLayout({ nativeEvent: { layout: { width: 350, height: 430 } } });
motionTree = renderMotion({ progressLoaded: false });
fullAtlas = nodes(motionTree).find(node => node.type === "AtlasBackground");
assert.equal(fullAtlas.props.width, 350, "atlas follows responsive map viewport width");
assert.equal(fullAtlas.props.height, 430, "atlas stops at the map viewport, not the whole screen");
let motionScroll = nodes(motionTree).find(node => node.props?.testID === "adventure-map-scroll");
const autoCalls = adventureAnimationCalls;
autoCalls.length = 0;
motionScroll.props.onLayout({ nativeEvent: { layout: { height: 540 } } });
motionScroll.props.onContentSizeChange(360, 1200);
motionTree = renderMotion({ progressLoaded: false });
motionState.effects[1]();
assert.equal(autoCalls.length, 0, "no entry scroll before progress hydration");
motionTree = renderMotion({ progressLoaded: true });
motionState.effects[1]();
assert.equal(autoCalls.length, 0, "wait for full map content measurement before focusing");
motionScroll.props.onContentSizeChange(360, 4800);
motionTree = renderMotion({ progressLoaded: true });
motionState.effects[1]();
assert.equal(autoCalls.length, 1, "only one UI-thread entry animation after full hydration");
assert.equal(autoCalls[0].target, adventureModule.getAdventureCurrentOffset(
  75 + 19 * 142 + 3 * 40, 75 + 29 * 142 + 4 * 40 + 115, 540,
), "automatic entry must preserve the previously correct checkpoint destination");
assert.ok(autoCalls[0].target > 2700,
  "19/30 completion must land at the current checkpoint, not before chapter IV");
assert.ok(autoCalls[0].duration >= 3000,
  "the slower glide uses an explicit multi-second duration");
mapScroll.props.onScrollBeginDrag();
assert.equal(adventureCancelCalls.length, 1,
  "manually dragging the map cancels automatic movement");
renderMotion({ progressLoaded: true });
motionState.effects[1]();
assert.equal(autoCalls.length, 1, "re-rendering cannot restart the entry animation");

const chapterTriggerIn = screen => nodes(screen).find(node => node.props?.testID === "adventure-chapters");
const renderPicker = screen => {
  const picker = nodes(screen).find(node => node.type === adventureChapterPicker.default);
  return picker ? adventureChapterPicker.default(picker.props) : null;
};
const openMotionPicker = () => {
  chapterTriggerIn(renderMotion({ progressLoaded: true })).props.onPress();
  return renderPicker(renderMotion({ progressLoaded: true }));
};

const pickerTrigger = chapterTriggerIn(renderMotion({ progressLoaded: true }));
assert.equal(pickerTrigger.props.disabled, false);
assert.ok(!chapterTriggerIn(motionScroll));
const pickerModal = openMotionPicker();
const picker = nodes(pickerModal).find(node => node.props?.testID === "adventure-chapter-sheet");
const pickerWindow = nodes(pickerModal).find(node => node.type === "SafeAreaProvider");
const pickerSafeArea = nodes(pickerWindow).find(node => node.type === "SafeAreaView");
assert.ok(nodes(pickerSafeArea).includes(picker), "picker stays within the modal window's safe area");
assert.equal(pickerSafeArea.props.style.justifyContent, "center");
assert.ok(pickerSafeArea.props.style.padding > 0, "leave space between the picker and the safe area edges");
assert.equal(picker.props.style.flexShrink, 1, "the picker can fit a short window");
const pickerList = nodes(picker).find(node => node.type === "ScrollView");
assert.equal(pickerList.props.style.flexShrink, 1, "only the chapter list needs to scroll in a short window");
const chapterRows = nodes(pickerList).filter(node => node.props?.testID?.startsWith("adventure-chapter-"));
assert.deepEqual(chapterRows.map(row => row.props.testID),
  Array.from(adventurePaths.lessonPathChapters["ancient-greece"], chapter => "adventure-chapter-" + chapter.startLessonId));
assert.match(chapterRows[0].props.accessibilityLabel, /5 από 5 μαθήματα ολοκληρωμένα/);
assert.match(chapterRows[3].props.accessibilityLabel, /1 από 6 μαθήματα ολοκληρωμένα\. Εδώ συνεχίζεις/);
assert.match(chapterRows[4].props.accessibilityLabel, /0 από 6 μαθήματα ολοκληρωμένα/);
adventureScrollCalls.length = 0;
const previousActionCount = actions.length;
chapterRows[4].props.onPress();
const fifthChapterOffset = adventureModule.getAdventureEntryOffset(
  75 + 24 * 142 + 4 * 40, 75 + 29 * 142 + 4 * 40 + 115, 540,
);
assert.deepEqual(adventureScrollCalls, [{ animated: true, y: fifthChapterOffset }],
  "chapter selection scrolls to the first lesson of the chapter");
assert.equal(actions.length, previousActionCount, "jumping chapters does not open a lesson");
motionTree = renderMotion({ progressLoaded: true });
assert.equal(renderPicker(motionTree), null);
assert.equal(nodes(motionTree).find(node => node.props?.testID === "adventure-node-hellenistic-kingdoms-cities").props.disabled,
  false, "the first lesson of a later chapter is available");
assert.equal(nodes(motionTree).find(node => node.props?.testID === "adventure-node-greek-stage-tragedy").props.disabled,
  true, "other lessons still wait for the prerequisite in their chapter");
nodes(motionTree).find(node => node.props?.testID === "adventure-continue").props.onPress();
assert.equal(actions.at(-1), "open:hellenistic-kingdoms-cities", "Continue follows a selected Ancient Greece chapter");
openMotionPicker().props.onRequestClose();
assert.equal(renderPicker(renderMotion({ progressLoaded: true })), null);
assert.equal(adventureScrollCalls.length, 1, "dismissing the picker leaves the map in place");
motionState.values[2] = true; // Reduce Motion is on.
nodes(openMotionPicker()).find(node => node.props?.testID === "adventure-chapter-hellenistic-kingdoms-cities").props.onPress();
assert.deepEqual(adventureScrollCalls.at(-1), { animated: false, y: fifthChapterOffset },
  "selecting the same chapter with reduced motion still jumps directly to its start");

const shortPath = { lessons: [adventureLessons[0], adventureLessons[5]] };
const shortMap = nodes(renderMotion(shortPath)).find(node => node.props?.testID === "adventure-map-scroll");
shortMap.props.onContentSizeChange(360, 404);
assert.equal(chapterTriggerIn(renderMotion(shortPath)).props.disabled, false,
  "chapter selection is available when the whole measured map fits in the viewport");

const astronomyProps = {
  category: categories[1], subcategory: subcategories[1], completedLessonIds: [],
  lessons: adventurePaths.lessonPaths.space.map(id => ({ id, subcategoryId: "space", title: id })),
};
let astronomyMap = renderMotion(astronomyProps);
nodes(astronomyMap).find(node => node.props?.testID === "adventure-map-scroll").props.onContentSizeChange(360, 1800);
astronomyMap = renderMotion(astronomyProps);
const astronomyNode = id => nodes(astronomyMap).find(node => node.props?.testID === "adventure-node-" + id);
assert.equal(astronomyNode("astronomy-introduction").props.disabled, false, "the astronomy chapter starts unlocked");
assert.equal(astronomyNode("moon-synchronous-rotation").props.disabled, true, "the second astronomy lesson requires the first");
assert.equal(astronomyNode("astronomy-light"), undefined, "retired lessons have no nodes");
const returningAstronomy = adventure({
  ...adventureProps, ...astronomyProps, completedLessonIds: ["astronomy-introduction"], preferredLessonId: "moon-synchronous-rotation",
});
nodes(returningAstronomy).find(node => node.props?.testID === "adventure-continue").props.onPress();
assert.equal(actions.at(-1), "open:moon-synchronous-rotation", "the map resumes after returning from a lesson");

// Subcategory cartography has also moved to a cached WebP backdrop;
// the animated halo stays in a separate native-composited view on both OSes.
const staticAtlas = compile("src/components/AdventureAtlasBackground.tsx", {
  react: { ...react, memo: component => component, useEffect: () => {} },
  "expo-image": { Image: "Image" },
  "../../assets/atlas-export-preview/subcategory.webp": "subcategory.webp",
  "react-native-svg": { ...svg, RadialGradient: "radialGradient" },
  "react-native-reanimated": {
    __esModule: true,
    default: { View: "AnimatedView" },
    Easing: { inOut: fn => fn, sin: value => value },
    useReducedMotion: () => true,
    useSharedValue: initial => ({ value: initial }),
    useAnimatedStyle: fn => fn(),
    cancelAnimation: () => {},
    withRepeat: animation => animation,
    withSequence: (...animations) => animations.at(-1),
    withTiming: target => target,
  },
});
native.Platform.OS = "ios";
const iosAtlas = staticAtlas({ width: 360, height: 680 });
native.Platform.OS = "android";
const androidAtlas = staticAtlas({ width: 360, height: 680 });
for (const rendered of [iosAtlas, androidAtlas]) {
  assert.equal(nodes(rendered).filter(node => node.type === "Image").length, 1,
    "both platforms use one bundled atlas image");
  const image = nodes(rendered).find(node => node.type === "Image");
  assert.equal(image.props.source, "subcategory.webp");
  assert.equal(image.props.contentFit, "fill");
  assert.equal(image.props.transition, 0);
  assert.equal(image.props.cachePolicy, "memory-disk");
  assert.equal(nodes(rendered).filter(node =>
    node.props?.testID === "adventure-atlas-ambient-glow").length, 1,
    "both platforms retain atmospheric motion in a small native view");
}
native.Platform.OS = "ios";

const atlasSource = fs.readFileSync(path.join(root, "src/components/AdventureAtlasBackground.tsx"), "utf8");
const adventureMotionSource = fs.readFileSync(path.join(root, "src/components/AdventureMotion.tsx"), "utf8");
assert.match(atlasSource, /useReducedMotion/, "atlas respects reduced motion");
assert.match(atlasSource, /pointerEvents="none"/, "atlas cannot intercept lesson taps");
assert.match(atlasSource, /withRepeat\(/, "atlas has low-frequency ambient motion");
assert.match(atlasSource, /subcategory\.webp/, "background uses exported static geography");
assert.match(atlasSource, /contentFit="fill" transition=\{0\}/, "static chart mounts without a fade");
assert.doesNotMatch(atlasSource, /useAnimatedProps/, "background never animates SVG attributes");
assert.doesNotMatch(atlasSource, /styles\.tideLayer|waveStyle|translateX: tide\.value/,
  "no viewport-sized SVG layer motion is present");
assert.match(atlasSource, /testID="adventure-atlas-ambient-glow"/,
  "a compact native-opacity glow replaces the full-map tide");
assert.match(atlasSource, /const glowStyle = useAnimatedStyle/,
  "the atlas effect animates only a small view style");
assert.match(atlasSource, /width: width \* 0\.64, height: height \* 0\.34/,
  "the animated atmosphere occupies only a bounded fraction of the viewport");
assert.match(atlasSource, /memo\(AdventureAtlasBackground\)/, "atlas is memoized across progress updates");
assert.equal((atlasSource.match(/withRepeat\(/g) || []).length, 1,
  "lighting adds no animated layers beyond the ambient tide");
assert.match(adventureMotionSource, /useReducedMotion/, "motion accents respect reduce motion");
assert.match(adventureMotionSource, /withRepeat\(/, "current lesson has a breathing halo");
assert.match(adventureMotionSource, /width: 84, height: 84, borderRadius: 42/,
  "pulse stays concentric and close to the 74pt checkpoint wrapper");
assert.match(adventureMotionSource, /borderWidth: 2\.5/,
  "pulse has a legible stroke, including on high-density screens");
assert.match(adventureMotionSource, /backgroundColor: "rgba\(159,137,242,0\.16\)"/,
  "one translucent halo creates soft light without an opaque disk");
assert.match(adventureMotionSource, /scale: 1 \+ pulse\.value \* 0\.13/,
  "only the outer halo expands, by a bounded thirteen percent");
assert.match(adventureMotionSource, /opacity: 0\.78 \* \(1 - pulse\.value\)/,
  "expanding halo fades completely before resetting");
assert.match(adventureMotionSource, /withDelay\(550, withTiming\(0, \{ duration: 0 \}\)\)/,
  "invisible pause prevents an incessant, overlapping pulse");
assert.match(adventureMotionSource, /if \(reduced\) return/,
  "reduced-motion renders a visible static halo without repeating");
assert.equal((adventureMotionSource.match(/withRepeat\(/g) || []).length, 1,
  "Continue accents add no extra continuous animation loops");
assert.match(adventureMotionSource, /testID="adventure-continue-accent"/,
  "the Continue perimeter glint is a separately testable decorative overlay");
assert.match(adventureMotionSource, /pointerEvents="none" accessible={false} style=\{\[styles\.continueAccent/,
  "perimeter accent cannot intercept card taps or screen-reader focus");
assert.match(adventureMotionSource, /borderRadius: 18, borderWidth: 1/,
  "card accent matches the original 18pt rounded shape");
assert.match(adventureMotionSource, /progressSheen/,
  "progress fill has a static top-edge sheen, not a second animation");
assert.match(adventureMotionSource, /testID="adventure-continue-chevron"/,
  "Continue arrow preserves a separate entry accent");
assert.match(adventureMotionSource, /if \(reduced\) return/,
  "reduced-motion users skip the Continue arrow's movement");
assert.match(adventureMotionSource, /withTiming\(target/, "progress bar animates to its value");
// Time-aware Home copy (Europe/Athens).
const greeting = compile("src/utils/homeGreeting.ts", {}, true);
assert.equal(greeting.homeGreeting(9, 5), "Καλημέρα, Εξερευνητή");
assert.equal(greeting.homeGreeting(19, 1), "Καλησπέρα, Αρχάριε");
assert.equal(greeting.homeGreeting(2, 15), "Καλησπέρα, Σοφέ", "late night still greets with Καλησπέρα");
assert.equal(greeting.homeGreeting(11, null), "Καλημέρα", "no title before the profile loads");
assert.equal(greeting.nextDailyLabel(19, 0), "Νέο κουίζ σε 5 ώρες");
assert.equal(greeting.nextDailyLabel(23, 0), "Νέο κουίζ σε 1 ώρα");
assert.equal(greeting.nextDailyLabel(23, 35), "Νέο κουίζ σε 25 λεπτά");
assert.equal(greeting.nextDailyLabel(23, 59), "Νέο κουίζ σε 1 λεπτό");
const athens = greeting.athensTime(new Date("2026-07-01T09:30:00Z"));
assert.equal(athens.hour + ":" + athens.minute, "12:30", "summer time in Athens is UTC+3");
profile = { ready: true, profile: { level: 3, earned: 150, required: 600 } };
const aliveTree = home(props);
assert.equal(textById("home-greeting", aliveTree).props.level, 3, "the greeting uses the player's level title");
assert.equal(textById("home-lesson-xp", aliveTree).props.children, "+60 XP", "the lesson card states its XP");
const heroButtonNode = nodes(textById("home-primary-action", aliveTree)).find(node =>
  Array.isArray(node.props?.children) && node.props.children.some(child => child?.type === "Shimmer"));
assert.ok(heroButtonNode, "the lesson button is found");
assert.ok(!nodes(heroButtonNode).some(node => node.props?.testID === "home-lesson-xp"),
  "the XP sits in the status line, not beside the button label");
const zeroTree = home({ ...props, worldProgress: { history: { completed: 0, total: 30 } } });
assert.equal(textById("home-world-ring-history", zeroTree), undefined, "an untouched world shows only its track");
const streakSlotProps = nodes(aliveTree).find(node => node.type === HomeStreakBadge).props;
assert.equal(streakSlotProps.onPress, props.onStartDailyChallenge, "tapping the streak opens the daily quiz");
assert.equal(HomeStreakBadge({ streak: 2, onPress: () => {} }).props.accessibilityRole, "button");
assert.ok(textById("home-xp-bar", aliveTree), "the header shows progress to the next level as a bar");
assert.equal(textById("home-xp-fill", aliveTree).props.progress, 0.25, "the XP bar fills with level progress");
assert.ok(Math.abs(textById("home-lesson-track", aliveTree).props.progress - 1 / 3) < 1e-9, "the lesson track fills with answered questions");
assert.equal(textById("home-lesson-time", aliveTree), undefined, "a resumed lesson pairs its XP with the progress track");
const glowTree = home({ ...props, categories: readingCategories });
assert.ok(textById("home-world-glow-history", glowTree), "the world being resumed glows");
assert.equal(textById("home-world-glow-science", glowTree), undefined);
assert.equal(textById("home-category-history", glowTree).props.pressScale, 0.9, "worlds pop on press");
const flameSource = homeMotionSource.slice(homeMotionSource.indexOf("export function MotionFlame"));
assert.match(flameSource, /useReducedMotion/, "the flame respects reduced motion");
assert.match(flameSource, /\), 15, false\)\);/, "the flame stops after about a minute");
console.log("Game Home + Adventure Path headless contracts passed. Native layout and touch QA still required.");
