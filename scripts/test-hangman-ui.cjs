/* Execute the actual screen with a deterministic hook/native harness.
 * These checks cover interactions and semantics, not native Yoga layout. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const root = path.join(__dirname, "..");
const stored = new Map(), writes = [];
const storage = {
  getItem: async key => stored.has(key) ? stored.get(key) : null,
  setItem: async (key, value) => { writes.push([key, value]); stored.set(key, value); },
};
const hooks = [], effects = [], cues = [], scrollCalls = [], rewardClaims = [];
let hookIndex = 0, height = 900, reduced = false;
const jsx = (type, props) => ({ type, props: props || {} });
const react = {
  useState(initial) {
    const i = hookIndex++;
    if (!(i in hooks)) hooks[i] = typeof initial === "function" ? initial() : initial;
    return [hooks[i], value => { hooks[i] = typeof value === "function" ? value(hooks[i]) : value; }];
  },
  useRef(initial) {
    const i = hookIndex++;
    if (!(i in hooks)) hooks[i] = { current: initial };
    return hooks[i];
  },
  useEffect(fn, deps) {
    const i = hookIndex++, prior = hooks[i];
    if (!prior || deps.some((d, j) => d !== prior.deps[j])) {
      effects.push(() => { prior?.cleanup?.(); hooks[i] = { deps, cleanup: fn() }; });
    }
  },
  useSyncExternalStore: (subscribe, getSnapshot) => getSnapshot(),
};
const animationCalls = [], cancelled = [];
const reanimated = {
  __esModule: true,
  default: { View: "AnimatedView", createAnimatedComponent: type => type },
  useReducedMotion: () => reduced,
  useSharedValue: value => react.useRef({ value }).current,
  useAnimatedStyle: fn => fn(), useAnimatedProps: fn => fn(),
  withTiming: (value, options) => { animationCalls.push({ value, options }); return value; },
  withSequence: (...values) => values.at(-1),
  cancelAnimation: value => cancelled.push(value),
};
const native = {
  ScrollView: "ScrollView", View: "View", Text: "Text",
  StyleSheet: { create: styles => styles }, useWindowDimensions: () => ({ height }),
};
const imports = {
  react, "react/jsx-runtime": { jsx, jsxs: jsx }, "react-native": native,
  "react-native-reanimated": reanimated,
  "react-native-svg": { __esModule: true, default: "svg", Circle: "circle", G: "g", Path: "path" },
  "react-native-safe-area-context": { useSafeAreaInsets: () => ({ bottom: 20 }) },
  "@react-native-async-storage/async-storage": { __esModule: true, default: storage },
};
const componentStubs = ["ProfileSectionHeader", "AppBackground", "AtlasContinueCard", "HangmanFigure", "HangmanFeedbackMotion", "GameXpStatus"];
for (const name of componentStubs) imports[`../components/${name}`] = { __esModule: true, default: name };
imports["../components/ProfileSectionHeader"].profileSectionLayout = { horizontal: 18, top: 8, below: 13 };
imports["../components/AtlasContinueCard"].atlasContinueStyles = { title: {} };
imports["../components/HomeMotion"] = { MotionPressable: "Pressable", MotionView: "MotionView" };
imports["../play/soundStatus"] = { requestPracticeCue: cue => cues.push(cue) };
imports["../state/LearningSession"] = { useLearningSession: () => ({ store: { rewardHangman: game => { rewardClaims.push(game.word.id); return 10; } } }) };
imports["../play/events"] = { emitPlayFeedback: event => cues.push(event.kind) };
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const module = { exports: {} }; cache.set(file, module);
  const code = ts.transpileModule(fs.readFileSync(path.join(root, file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  Function("module", "exports", "require", code)(module, module.exports, id => {
    if (id in imports) return imports[id];
    const resolved = path.join(path.dirname(file), id);
    return load(fs.existsSync(path.join(root, resolved + ".ts")) ? resolved + ".ts" : resolved + ".tsx");
  });
  return module.exports;
}
const engine = load("src/games/hangman/engine.ts");
const Screen = load("src/screens/HangmanScreen.tsx").default;
const nodes = tree => tree && typeof tree === "object" ? [tree, ...[tree.props?.children].flat(Infinity).flatMap(nodes)] : [];
const find = id => nodes(tree).find(node => node.props.testID === id);
let homes = 0, tree;
function render() {
  hookIndex = 0;
  tree = Screen({ onHome: () => homes++ });
  while (effects.length) effects.shift()();
  return tree;
}
function key(letter) { return find(`hangman-key-${letter}`); }
function reset() { hooks.length = 0; effects.length = 0; }
const realRandom = Math.random; Math.random = () => 0.5;
render();
assert.equal(cues.at(-1), "question-open");
const keys = () => nodes(find("hangman-keyboard")).filter(n => n.type === "Pressable");
assert.equal(keys().length, 24);
assert.ok(keys().every(n => n.props.style[0].minHeight >= 44 && n.props.style[0].flex === 1));
// Greek keyboard layout (QWERTY positions), one row per keyboard row, every letter exactly once.
const keyRows = [0, 1, 2].map(i => nodes(find(`hangman-key-row-${i}`)).filter(n => n.type === "Pressable").map(n => n.props.testID.slice(-1)).join(""));
assert.deepEqual(keyRows, ["ΕΡΤΥΘΙΟΠ", "ΑΣΔΦΓΗΞΚΛ", "ΖΧΨΩΒΝΜ"]);
assert.equal([...keyRows.join("")].sort().join(""), engine.GREEK_ALPHABET);
assert.ok(!find("hangman-key-row-3"));
// Shorter rows are padded to the widest row's 9 key slots so keys keep one width on any phone.
for (const i of [0, 1, 2]) {
  const row = find(`hangman-key-row-${i}`).props.children.flat().filter(Boolean);
  assert.equal(row.reduce((sum, n) => sum + (n.type === "Pressable" ? n.props.style[0].flex : n.props.style.flex), 0), 9);
}
// The layout switch defaults to QWERTY and swaps to alphabetical rows of eight in game.
const layoutStore = load("src/state/HangmanKeyboardLayout.ts");
const option = id => find(`hangman-layout-${id}`);
const rowsNow = () => [0, 1, 2].map(i => nodes(find(`hangman-key-row-${i}`)).filter(n => n.type === "Pressable").map(n => n.props.testID.slice(-1)).join(""));
assert.equal(find("hangman-layout-switch").props.accessibilityRole, "radiogroup");
assert.equal(option("qwerty").props.accessibilityState.selected, true);
assert.equal(option("alphabet").props.accessibilityState.selected, false);
assert.equal(option("alphabet").props.accessibilityLabel, "Αλφαβητική σειρά");
option("alphabet").props.onPress(); render();
assert.deepEqual(rowsNow(), ["ΑΒΓΔΕΖΗΘ", "ΙΚΛΜΝΞΟΠ", "ΡΣΤΥΦΧΨΩ"]);
assert.equal(rowsNow().join(""), engine.GREEK_ALPHABET);
assert.ok(find("hangman-key-row-0").props.children.flat().every(n => !n || n.type === "Pressable"), "full rows need no spacers");
assert.equal(option("alphabet").props.accessibilityState.selected, true);
assert.equal(hooks[0].guesses.length, 0, "switching layout never spends a guess");
option("qwerty").props.onPress(); render();
assert.deepEqual(rowsNow(), ["ΕΡΤΥΘΙΟΠ", "ΑΣΔΦΓΗΞΚΛ", "ΖΧΨΩΒΝΜ"]);
assert.equal(layoutStore.hangmanKeyboardLayout.getSnapshot(), "qwerty");
assert.equal(find("hangman-status").props.accessibilityLiveRegion, "polite");
assert.ok(!find("hangman-result"));
const scroll = find("hangman-scroll");
assert.equal(scroll.props.contentContainerStyle.at(-1).paddingBottom, 36);
assert.equal(scroll.props.contentContainerStyle[0].maxWidth, 620);
scroll.props.ref.current = { scrollTo: options => scrollCalls.push(options) };
const staleKey = key("Α");
staleKey.props.onPress(); staleKey.props.onPress();
assert.equal(hooks[0].guesses.length, 1, "synchronous ref rejects a double tap before rerender");
assert.equal(cues.length, 2, "only one feedback sound for the accepted tap");
render();
assert.equal(key("Α").props.disabled, true);
assert.equal(key("Α").props.accessibilityState.disabled, true);
const word = engine.normalizeGreek(hooks[0].word.word);
for (const letter of new Set(word)) {
  if (!hooks[0].guesses.includes(letter)) key(letter).props.onPress();
  render();
}
assert.equal(engine.hangmanStatus(hooks[0]), "won");
assert.ok(find("hangman-result"));
assert.ok(!find("hangman-keyboard"));
assert.ok(find("hangman-word").props.accessibilityLabel.endsWith([...word].join(", ")));
assert.equal(cues.at(-1), "complete");
assert.equal(rewardClaims.length, 1, "one accepted win commits exactly one reward");
assert.equal(nodes(tree).find(n => n.type === "GameXpStatus").props.earnedXP, 10);
const next = find("hangman-next");
next.props.onPress(); next.props.onPress();
assert.equal(hooks[0].round, 2, "double Next does not skip a word");
staleKey.props.onPress();
assert.equal(hooks[0].guesses.length, 0, "old keyboard cannot answer the next word");
render();
assert.equal(cues.at(-1), "question-open");
assert.deepEqual(scrollCalls.at(-1), { y: 0, animated: false });
assert.equal(hooks[0].wins, 1);
const newWord = engine.normalizeGreek(hooks[0].word.word);
for (const l of [...engine.GREEK_ALPHABET].filter(l => !newWord.includes(l)).slice(0, 6)) { key(l).props.onPress(); render(); }
assert.equal(engine.hangmanStatus(hooks[0]), "lost");
assert.equal(rewardClaims.length, 1, "a lost round never requests a reward");
assert.ok(find("hangman-result"));
assert.ok(!find("hangman-keyboard"));
assert.ok(find("hangman-status").props.children.includes(hooks[0].word.word));
assert.equal(hooks[0].wins, 1);
const tiles = nodes(find("hangman-word")).filter(n => n.type === "MotionView");
assert.equal(tiles.length, newWord.length);
for (const [i, tile] of tiles.entries()) {
  assert.equal(tile.props.children.props.children, newWord[i], "loss reveals every letter");
  assert.equal(tile.props.children.props.accessible, false, "the word is announced as a single accessible phrase");
}
nodes(tree).find(n => n.type === "ProfileSectionHeader").props.onAction();
assert.equal(homes, 1);
height = 640; render();
assert.ok(find("hangman-scroll").props.contentContainerStyle[1]);
assert.equal(nodes(tree).find(n => n.type === "HangmanFigure").props.size, 116);
Math.random = realRandom;

// Run the real feedback motion to check reduced motion and cleanup.
reset();
const Feedback = load("src/components/HangmanFeedbackMotion.tsx").default;
function renderMotion(props) { hookIndex = 0; Feedback(props); while (effects.length) effects.shift()(); }
renderMotion({ mistakes: 0, won: false });
assert.equal(animationCalls.length, 0);
renderMotion({ mistakes: 1, won: false });
assert.equal(animationCalls.length, 4, "a new mistake runs a short shake");
renderMotion({ mistakes: 1, won: true });
assert.equal(animationCalls.length, 6, "a win runs one celebration");
reduced = true;
renderMotion({ mistakes: 2, won: true });
assert.equal(animationCalls.length, 6, "reduced motion disables shake and celebration");
assert.ok(cancelled.length >= 3);
reset();
const Figure = load("src/components/HangmanFigure.tsx").default;
const figureTree = Figure({ mistakes: 0 });
assert.equal(figureTree.props.accessible, false);
const strokes = nodes(figureTree).filter(n => typeof n.type === "function");
assert.equal(strokes.length, 6);
function renderStroke(visible) { hookIndex = 0; const result = strokes[0].type({ visible }); while (effects.length) effects.shift()(); return result; }
renderStroke(false);
const before = animationCalls.length;
renderStroke(true);
assert.equal(animationCalls.length, before, "drawing reveal also respects reduced motion");
reduced = false;
renderStroke(false);
assert.equal(animationCalls.at(-1).value, 0);
renderStroke(true);
assert.equal(animationCalls.at(-1).value, 1);
assert.equal(animationCalls.at(-1).options.duration, 240);
// The layout preference is device-only, hydrates from storage and persists switches in tap order.
(async () => {
  const { HangmanKeyboardLayoutStore, HANGMAN_KEYBOARD_LAYOUT_KEY } = layoutStore;
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(writes.map(w => w[1]), ["alphabet", "qwerty"]);
  assert.ok(writes.every(w => w[0] === HANGMAN_KEYBOARD_LAYOUT_KEY));
  stored.set(HANGMAN_KEYBOARD_LAYOUT_KEY, "alphabet");
  const restored = new HangmanKeyboardLayoutStore(storage);
  await restored.load();
  assert.equal(restored.getSnapshot(), "alphabet");
  stored.set(HANGMAN_KEYBOARD_LAYOUT_KEY, "dvorak");
  const invalid = new HangmanKeyboardLayoutStore(storage);
  await invalid.load();
  assert.equal(invalid.getSnapshot(), "qwerty", "an unknown stored value keeps the default");
  stored.set(HANGMAN_KEYBOARD_LAYOUT_KEY, "alphabet");
  const early = new HangmanKeyboardLayoutStore(storage);
  const pending = early.load(); early.set("qwerty"); early.set("alphabet"); early.set("qwerty");
  await pending;
  assert.equal(early.getSnapshot(), "qwerty", "a switch made during hydration wins");
})().then(() => console.log("Hangman UI: keyboard, rapid/stale taps, results, audio, safe area, compact mode and reduced-motion animations passed.")).catch(error => { console.error(error); process.exit(1); });
