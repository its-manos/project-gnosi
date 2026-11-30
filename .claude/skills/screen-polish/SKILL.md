---
name: screen-polish
description: Review and polish one Gnosi app screen with Manos (UX, visuals, motion, performance, code), checking every change in a phone-size web preview. Use when asked to go through, optimise, improve or redesign a screen (βελτίωσε την οθόνη, επόμενη οθόνη), or to make a screen look more alive. Distilled from the Home and Progress passes of November 2026.
argument-hint: "<screen, e.g. ProgressScreen>"
---

# Polish one Gnosi screen

The Home and Progress passes (November 2026) worked because each round was small, previewed and phone-checked. Repeat that loop for the next screen.

## The loop

1. **Read before proposing.** Read the screen, the components and hooks it renders, its navigation props in `src/navigation/AppNavigator.tsx`, and the `scripts/test-*.cjs` files that cover it (`grep -l <ScreenName> scripts/*.cjs`). Run those tests once, so you know what was already failing.
2. **See it.** Start the web preview (below) and take a 393×852 screenshot. Read it at `--scale 2` when judging detail.
3. **Propose a numbered list.** Group it into "no visible change" (do it now) and "visible change" (wait for his pick). Give each item one line on what changes and why. Manos usually answers with numbers or "all". For a layout rethink, show two or three options as a small SVG sketch and recommend one.
4. **Work in small commits.** Each item or group gets its own commit, with the reason in the message. Commit locally only: no push and no PR until Manos says the thread is done.
5. **Check in the preview at three sizes**: 393×852 (his iPhone), 375×667 (small) and 430×932 (large). Fix what you see before reporting. His phone has less room than the 393×852 preview (larger text, safe areas: about 703pt of content on Progress against 790 on web), so also look at 393×720 before claiming that something fits.
6. **Report briefly and attach a `--scale 2` screenshot.** Ask Manos to check on his phone only for what web cannot show: animation, his real progress, fonts and text size.
7. **Iterate** on his screenshots and notes until he says the screen is done. Then do a cleanup pass (below).

## Lessons from Home (apply them by default)

**Fit and spacing**
- The whole screen must fit on 393×852 without scrolling, with text rendered about 10% larger than base on his phone. Before adding any row, estimate its height cost and keep about 30pt of slack. Home keeps its budget in `src/utils/homeDashboardLayout.ts`; update the budget whenever the layout changes.
- Don't use `justifyContent: "space-between"` to fill height: it scatters sections on tall phones. Use spacer views between sections, with `flexGrow: 1`, a minimum gap and a `maxHeight` cap. Never turn spare height into card padding.
- Leave breathing room (about 18pt) above the tab bar.
- On small screens, drop decoration before you shrink text. Keep artwork out from under text.

**Visual language**
- Avoid "boxy": not every group needs a card. Independent items, such as worlds, can sit straight on the Atlas background as free-standing nodes.
- Don't connect independent items with lines or routes. Learners read that as order or unlocking.
- Show each fact once. Home had progress twice (dots plus a count, and an avatar ring plus an XP bar).
- Keep "+N" for XP. Write counts in words ("Ιστορία και 4 ακόμη").
- Don't show "0/N": an untouched item shows its frame only.
- Cards that sit side by side share one structure: corner label, title, caption, segment bar.
- No typed glyphs as icons (✦ ϟ Α_Ω). Use faceted artwork in the Midnight Atlas palette, following `docs/visual-identity.md`:
  - Small marks are inline `react-native-svg` polygons.
  - Tile icons are 192px transparent WebP, exported with `scripts/export-icon.cjs`. Keep the SVG source beside the WebP and add a note in `docs/visual-identity.md`.
  - Paint the full silhouette first, then layer the facets on top. Abutting facets leave hairline seams.
- In narrow tiles, keep titles on one line (`numberOfLines={1}` with `adjustsFontSizeToFit`). Long Greek words break badly ("καθημερινότη-τα"). For tight UI, use a `shortTitle`-style compact name and keep the full name in the accessibility label.

**Alive, but cheap**
- Prefer state-driven life over decoration:
  - a greeting that depends on the time of day and the player's title
  - progress that fills from empty when the screen opens
  - a streak flame that flickers only while the streak is live
  - countdowns ("Νέο κουίζ σε 5 ώρες")
  - press feedback (`MotionPressable` `pressScale`)
  - a highlight on the current item
- Loops stop after about a minute (a finite `withRepeat` count, never `-1`), animate only transform and opacity, and respect `useReducedMotion`. Home went from 13 endless loops to 2 bounded ones.
- Clock-driven text lives in a tiny leaf component with its own timer (`HomeClockText`, `useAthensTime`), so a tick never re-renders the whole screen. Times use Europe/Athens.
- No new native modules (haptics and the like) without a new beta build; Expo Go and mocks prove nothing.

**Copy**
- Natural Greek per `docs/greek-prose-style.md`: "κουίζ", never "Quiz". Keep existing proper names ("Γρήγορο Κουίζ"). Screen-reader labels say what the eye sees, including counts and XP.
- Manos likes little text, but a feature he may not understand gets one plain sentence on its card ("Ξαναδοκιμάζεις τις ερωτήσεις που έχασες. Μία σωστή απάντηση διορθώνει το λάθος.").

## Lessons from Progress

- **Show each fact once across screens, too.** When a screen takes over a number, remove it from the others (Home lost its "4/30" world pills; its rings stay as the glance). A detail screen holds lists, not the totals its parent already shows.
- **Slim is not enough.** After removing repeats, Progress felt empty. Fill with state, not chrome: cards in Home's language (artwork, corner count, title, bar), a week strip, recent items with "Σήμερα"/"Χθες".
- **Optional sections take the leftover height.** Render them last, measure their own box with `onLayout`, and show only the rows that fit (two or none: a lone row looks like a leftover). When they have rows, keep the spacers at a fixed minimum so the section gets the room first.
- **Ask for his data when a section never appears.** "Πρόσφατα" was hidden on his phone by height, not by missing data; the read-only Supabase check (`learning_sync`, aggregates only) settled it.
- **Opening sequence, then rest.** Ticks pop in one by one, artwork settles, rows slide in, one halo on today, Home's shimmer on the main button. All transform and opacity, bounded, reduced-motion aware (`src/components/ProgressScreenMotion.tsx`). These play in the web preview, unlike `MotionView`'s layout entrances, so take a screenshot with `--wait 450` to see one mid-flight.

## Lessons from Profile

- **A screen that "feels different" is usually boxes.** Profile had a boxed header button, a card with a stripe, outline line icons and a tile grid. Moving it to Progress's language (heading plus caption, sections on the background with a heading rule, tiles only where items are pressable destinations) fixed the feel.
- **Who owns which fact decides what goes.** Home owns the XP bar, so Profile shows level and total XP once and the class path (when the next class opens) instead of a second bar.
- **Build the recommended option while he chooses.** Manos picked layout A after it was already committed. Sketch two options, recommend one, start on it, and keep the commits small so switching is cheap.
- **Draw small marks in code and check them big.** Trophy medals, tile icons and the gear are inline polygons in `src/components/ProfileMarks.tsx`. Render them all at 2x on the Atlas background in a scratch page before judging them in the screen: the first book emblem read as a box.
- **Measure the budget in the preview.** Read each section's `getBoundingClientRect` at 393x852, 393x720 and 375x667 and write the measured heights into the layout util (`src/utils/profileLayout.ts`). Estimates were 10pt short.
- **Source-regex tests break on restructures.** Several scripts assert on Profile's source text (`test-profile-fourth-tab`, `test-home-layout`, `test-shared-navigation-metrics`, `test-atlas-card-primitives`, `test-profile-section-header`). Update them to the new structure, keeping what each one protects (callbacks, test IDs, no repeated facts).

## Lessons from the Profile pages

- **Shared page parts beat per-screen restyles.** Activity, Saved, Interests and Settings share `ProfilePageHeader` (round back button, title, one caption line) and its `SectionHeading`. Change the header there, not per screen. `ProfileSectionHeader` stays for game and review screens: check who else imports a shared component before restyling it.
- **The parent's counts stay on the parent.** Profile's tiles show how many lessons are saved and how many topics are chosen, so the pages say what they are for instead. Home's flame owns the current daily-quiz streak, so Activity shows the record.
- **A blocked tap should say why.** Interests used to ignore a tap that would leave fewer than three topics. Show the rule in the hint line instead of disabling or doing nothing.
- **Rows show state, not descriptions.** Settings rows read "Ήχοι ανοιχτοί · κίνηση κλειστή" instead of "Ήχος και κίνηση".
- **Remote images don't fit small rows.** Lesson photos and labelled diagrams are drawn for wide cards and load remotely; at row size the world artwork reads better, as on Progress's recent lessons.
- **Seed every store the screen reads.** `preview-shot.cjs --daily 0:6,1:5` seeds daily-quiz results next to `--seed`, and `--label` presses a pressable that has no testID. Without them the daily sections stayed empty in the preview.
- **Python edits turn `\b` into a backspace.** A regex written through a non-raw Python string loses its word boundary silently and the test then fails or passes for the wrong reason. Use raw strings or the Edit tool for regex lines, and grep for `\b` before committing.

## Web preview

The app only ships to iOS and Android; the web build is a local preview.

1. Install the preview packages without saving, **in one command**. A later `--no-save` install prunes the earlier ones, and Metro then caches the failed resolution (restart it with `--clear`). Take the versions from `node_modules/expo/bundledNativeModules.json`:
   `npm install --no-save react-native-web@~0.21.4 react-dom@19.3.0 @expo/metro-runtime@~58.0.17 playwright-core@1`
   Check afterwards that `git status` is clean. `npm ci` removes these packages again.
2. Run `npx.cmd expo start --web --port 8082` as a background task. Port 8081 is Manos's phone tunnel, so leave it alone. The first bundle takes about 30 seconds.
3. Take a screenshot: `node .claude/skills/screen-polish/scripts/preview-shot.cjs <out.png> --size 393x852 --scale 1 [--tap <testID>]...`. A new guest lands on Home after the welcome guide; reach other screens with `--tap` on their testIDs. The built-in browser pane crops emulated viewports, so don't use it for screenshots.
   To see real-looking progress, build a guest document and pass it with `--seed`: `node .claude/skills/screen-polish/scripts/make-seed.cjs <doc.json> --lessons id,id --days-ago 0,1 --wrong 3 --fixed 2` (lesson IDs from `npm run content:index`; `-` for an undated legacy completion).
4. Web differs from the phone: fonts are smaller, some easings are linear, and without `--seed` you only see a brand-new guest. `MotionView` skips layout entrances on web, because Reanimated leaves entering views absolutely positioned there. If a section looks stacked or overlapping only on web, check `getComputedStyle(...).position` before you change layout.

## Tests and commits

- The screen tests compile TSX in a VM with stubbed imports. Every new import needs a stub (`Missing stub ../components/X`). Read styles as merged objects, not array indexes, so harmless style refactors don't break assertions. Add an assertion for each behaviour you add, and update comments that describe a value you changed.
- After each round, run `npm run typecheck` and the screen's scripts. Before handing over, run every `scripts/test-*.cjs`. Five scripts failed on `main` before the Home pass, on this PC: answer-sound-route, knowledge-review-ui, play-audio, play-feedback-integration and trophy-celebrations. Report them as pre-existing, never as passed.
- Commit with `git -c user.name=Claude -c user.email=noreply@anthropic.com commit` (the PC has no git identity). Python's `open(..., "w")` writes CRLF on Windows: pass `newline="\n"`, and run `git diff --check`.

## Cleanup pass before moving on

- `npx tsc --noEmit -p . --noUnusedLocals` must stay clean.
- Remove styles, components, motion helpers and assets that nothing renders any more. Grep `src/` and `scripts/` before deleting, and follow CLAUDE.md for anything that may still be referenced.
- Make comments, docs and tests describe the final behaviour, not an intermediate one.
- Keep preview tooling out of the repo except these skill scripts. Leave `package.json` unchanged.
