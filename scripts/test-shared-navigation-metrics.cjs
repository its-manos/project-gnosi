/* Shared navigation primitives preserve existing touch, sizing and motion contracts. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { load } = require("./helpers/load-typescript.cjs");
const jsx = (type, props) => ({ type, props });
const nodes = node => node && typeof node === "object"
  ? [node, ...[node.props?.children].flat(Infinity).flatMap(nodes)] : [];
const shared = {
  "react/jsx-runtime": { jsx, jsxs: jsx },
  "react-native": { Pressable: "Pressable", Text: "Text", View: "View", StyleSheet: { create: x => x } },
  "./HomeMotion": { MotionPressable: "MotionPressable", MotionView: "MotionView" },
  "../theme": { colors: { text: "#F3F0E8", textMuted: "#ABB0C1", accentLight: "#B1A5FF",
    surface: "#151928", border: "#2B3044" } },
};
const NavigationTile = load("src/components/NavigationTile.tsx", shared).default;
const callbacks = [];
const settings = NavigationTile({
  title: "Εμπειρία μάθησης", subtitle: "Ήχος και κίνηση", icon: jsx("SparkleIcon", {}),
  onPress: () => callbacks.push("settings"),
  entranceDelay: 110, iconBackground: "#82C4C716",
});
assert.equal(settings.type, "MotionPressable", "Settings retains its reduced-motion-aware entry");
assert.equal(settings.props.entranceDelay, 110);
assert.equal(settings.props.pressScale, 0.983);
assert.equal(settings.props.accessibilityRole, "button");
assert.equal(settings.props.accessibilityLabel, "Εμπειρία μάθησης");
assert.equal(settings.props.style[1].minHeight, 75);
assert.equal(settings.props.style[1].borderRadius, 17);
const iconShell = nodes(settings).find(n => n.type === "View");
assert.equal(iconShell.props.style[1].width, 44);
assert.equal(iconShell.props.style[2].backgroundColor, "#82C4C716");
settings.props.onPress();
assert.deepEqual(callbacks, ["settings"]);

const profile = fs.readFileSync("src/screens/ProfileScreen.tsx", "utf8");
const settingsScreen = fs.readFileSync("src/screens/AccountScreen.tsx", "utf8");
assert.doesNotMatch(profile, /testID="profile-summary"|quizStats.currentStreak/);
assert.match(profile, /<ProfileClassPath level=\{profile.level\}/, "Profile shows when the next class opens");
assert.match(settingsScreen, /<NavigationTile key=\{id\} title=\{title\}/);
assert.match(settingsScreen, /onPress=\{\(\) => openSection\(id\)\}/);
console.log("Shared navigation tiles passed: touch targets, entry animations and unchanged screen actions.");
