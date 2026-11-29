/* The profile-family screens share one header layout while retaining navigation. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { load } = require("./helpers/load-typescript.cjs");
const jsx = (type, props) => ({ type, props });
const nodes = tree => tree && typeof tree === "object"
  ? [tree, ...[tree.props?.children].flat(Infinity).flatMap(nodes)] : [];
const Header = load("src/components/ProfileSectionHeader.tsx", {
  "react/jsx-runtime": { jsx, jsxs: jsx },
  "react-native": { Pressable: "Pressable", Text: "Text", View: "View", StyleSheet: { create: x => x } },
});
let pressed = 0;
const example = Header.default({
  title: "Δεδομένα και απόρρητο",
  actionLabel: "‹ Ρυθμίσεις", actionAccessibilityLabel: "Πίσω στις ρυθμίσεις",
  onAction: () => { pressed++; },
});
assert.equal(example.props.testID, "profile-section-header");
const action = nodes(example).find(node => node.type === "Pressable");
assert.equal(action.props.accessibilityRole, "button");
assert.equal(action.props.accessibilityLabel, "Πίσω στις ρυθμίσεις");
action.props.onPress();
assert.equal(pressed, 1);
const title = nodes(example).find(node => node.type === "Text" && node.props?.children === "Δεδομένα και απόρρητο");
assert.equal(nodes(example).filter(node => node.type === "Text").length, 2, "Only the title and action are visible");
assert.equal(title.props.numberOfLines, 2, "Long settings titles must have wrap room");
assert.equal(title.props.adjustsFontSizeToFit, true);
const actionStyle = action.props.style({ pressed: false })[0];
assert.ok(actionStyle.minHeight >= 44, "Keep an accessible touch target");
assert.equal(Header.profileSectionLayout.horizontal, 18);
assert.equal(Header.profileSectionLayout.top, 8);
assert.equal(Header.profileSectionLayout.below, 13);
const read = file => fs.readFileSync(file, "utf8");
// Game and review screens keep this header. The pages opened from Profile use
// ProfilePageHeader (covered by test-profile-pages.cjs) with the same insets.
for (const file of ["DailyChallengeScreen.tsx", "HangmanScreen.tsx", "QuickQuizScreen.tsx", "KnowledgeReviewScreen.tsx"]) {
  const source = read("src/screens/" + file);
  assert.match(source, /<ProfileSectionHeader\b/, file + " uses the shared header");
}
const pageHeader = read("src/components/ProfilePageHeader.tsx");
assert.match(pageHeader, /horizontal: 18/, "Profile pages keep the same side inset");
for (const file of ["PlayerStatsScreen.tsx", "AccountScreen.tsx", "DailyChallengePreferencesScreen.tsx", "SavedLessonsScreen.tsx"]) {
  const source = read("src/screens/" + file);
  assert.match(source, /<ProfilePageHeader\b/, file + " uses the Profile page header");
  assert.match(source, /profilePageLayout\.horizontal/);
  assert.match(source, /profilePageLayout\.top/);
  assert.doesNotMatch(source, /<ProfileSectionHeader\b/);
}
assert.match(read("src/screens/AccountScreen.tsx"), /onBack=\{goBack\}/);
assert.match(read("src/screens/DailyChallengePreferencesScreen.tsx"), /onBack=\{onCancel\}/);
console.log("Shared Profile-section header contracts passed: equal insets, readable titles, touch target, back actions and the Profile pages' own header.");
