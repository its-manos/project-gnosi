const assert = require("node:assert/strict");
const fs = require("node:fs");

const read = path => fs.readFileSync(path, "utf8");
const tabs = read("src/components/BottomNavigation.tsx");
const routes = read("src/navigation/AppNavigator.tsx");
const profile = read("src/screens/ProfileScreen.tsx");

const destinations = [...tabs.matchAll(/\{ key: "(home|progress|saved|profile)", label:/g)]
  .map(match => match[1]);
assert.deepEqual(destinations, ["home", "progress", "profile"],
  "The bottom navbar should only show the three primary destinations.");
assert.doesNotMatch(tabs, /key: "saved"/,
  "Saved lessons should not occupy a primary tab.");
assert.match(tabs, /\["profile", "player-stats", "account"\]/,
  "The Profile tab should remain selected in its secondary destinations.");
assert.match(tabs, /accessibilityRole="tab"/);
assert.match(tabs, /accessibilityState=\{\{ selected \}\}/);

assert.match(routes, /case "profile":/);
assert.match(routes, /case "player-stats":/);
assert.match(routes, /destination === "profile"/);
assert.match(routes, /app\.screen === "account" \? accountOrigin/,
  "The account route should preserve the tab that opened it.");
assert.match(routes, /currentScreen=\{isDailyChallengeOpen \? "home" : app\.screen === "account" \? accountOrigin/,
  "Profile should highlight itself while Android Back can still retain its origin.");
assert.match(routes, /navigateTo\(destination\)/,
  "Bottom-tab navigation must still pass through the unfinished-lesson guard.");

assert.match(profile, /useKnowledgeProfile\(/,
  "Use the existing account-scoped XP/achievement model.");
assert.match(profile, /<PlayerCollection trophies=\{profile.trophies\}/);
assert.doesNotMatch(profile, /quizStats|StreakFlame/,
  "Profile no longer repeats the quiz streak row.");
assert.doesNotMatch(profile, /completedIds|completedLessons|totalLessonCount/,
  "Reading/learning completion belongs to Progress and Insights, not Profile.");
assert.match(profile, /onPress=\{onAccount\}/,
  "The header Settings action is still wired to Account.");
for (const callback of ["onStats", "onInterests", "onGuide", "onSaved"]) {
  assert.match(profile, new RegExp("onPress=\\{" + callback + "\\}"),
    "Existing Profile action must remain wired: " + callback);
}
assert.match(profile, /testID="profile-settings"[^>]*accessibilityLabel="Λογαριασμός και ρυθμίσεις"/,
  "Account and settings remain accessible from the Profile header.");
assert.doesNotMatch(profile, /<SpaceTile[^>]*title="Λογαριασμός"/,
  "The duplicate Account tile must not return under Ο χώρος σου.");
for (const title of ["Δραστηριότητα", "Αποθηκευμένα", "Ενδιαφέροντα", "Οδηγός"]) {
  assert.match(profile, new RegExp('<SpaceTile[^>]*title="' + title + '"'), title + " stays in Ο χώρος σου.");
}
assert.match(profile, /testID="profile-saved-link" title="Αποθηκευμένα"/,
  "Saved lessons has a discoverable, tested profile tile.");
assert.match(profile, /title="Αποθηκευμένα"[^>]*onPress=\{onSaved\}/,
  "Saved lessons retains its existing navigation callback.");
assert.match(routes, /onSaved=\{\(\) => app\.setScreen\("saved"\)\}/,
  "Saved lessons shortcut must navigate to the existing route.");
assert.match(profile, /profileLayout\(availableHeight, fontScale\)/,
  "Default Profile layout should fit the viewport with a scroll fallback.");
assert.match(profile, /testID="profile-scroll"/);
assert.match(profile, /AppBackground/);
assert.doesNotMatch(profile, /XpRules|xpExpanded|Πώς κερδίζω XP/,
  "Profile no longer includes the XP-help control.");
const activity = read("src/screens/PlayerStatsScreen.tsx");
assert.ok(activity.includes("<ActivityRhythm todayKey={todayKey}"),
  "The lesson rhythm chart stays on the Activity page.");
assert.ok(activity.includes("<ActivityDailyQuiz history={history}"),
  "Daily quiz results stay on the Activity page.");
assert.ok(read("src/components/ActivityDailyQuiz.tsx").includes("calculateDailyChallengeProgress(history, todayKey)"),
  "Daily quiz numbers use the existing calculator.");
assert.equal((activity.match(/title="Δραστηριότητα"/g) || []).length, 1,
  "The Activity page declares its title once, in its header.");
assert.doesNotMatch(activity + read("src/components/ActivityDailyQuiz.tsx"), /currentStreak/,
  "Home's flame owns the current daily-quiz streak.");
assert.doesNotMatch(activity, /lessonScores|mastery\.count|completedLessons|totalLessonCount/,
  "Mastery and lesson completion belong in Progress / Learning Insights.");
assert.ok(routes.includes('<PlayerStatsScreen onBack={() => app.setScreen("profile")} />'),
  "Player Statistics should not require learning-progress props.");
console.log("Profile navigation and activity ownership contracts passed.");
