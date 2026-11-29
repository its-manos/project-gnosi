/** Home's vertical budget, in points. Compact cards before reducing artwork.
 * Heights are minimums, never clipping bounds: large text can still scroll.
 */
export function homeDashboardLayout(height: number, width: number, fontScale = 1) {
  const naturalText = fontScale > 1.15;
  const worldCellWidth = (Math.min(width, 620) - 32) * (naturalText ? 0.5 : 0.25);
  const preferredIcon = Math.min(46, Math.floor((worldCellWidth - 16) / 1.18));
  const fullIcon = Math.max(28, preferredIcon);
  // Fixed rows: header with logo, greeting and XP bar (62), Mini Games
  // heading and tiles (96), four minimum 8pt section gaps (32), top and
  // bottom padding (22) and the worlds heading (28).
  // Worlds sit in one row (two with large text): a ring 8pt wider than the
  // artwork, 7pt below the ring (once a count pill's overhang, kept so the
  // densities tested on the phone stay the same), label gap, two label
  // lines and the 8pt row gap.
  const fixed = 62 + 96 + 32 + 22 + 28;
  const worldRows = (icon: number) => (naturalText ? 2 : 1) * (Math.ceil(icon * 1.18) + 8 + 7 + 8 + 30 + 8);
  const minimumCards = 162 + 82;
  // Cards stay close to their natural content height; spare room is left
  // unused rather than turned into padding.
  const preferredCards = 210 + 100;
  const cardRoom = height - fixed - worldRows(fullIcon);
  const compression = Math.max(0, Math.min(1,
    (preferredCards - cardRoom) / (preferredCards - minimumCards)));
  let iconSize = fullIcon;
  // Artwork only yields after every card has reached its compact minimum.
  while (iconSize > 28 && fixed + worldRows(iconSize) + minimumCards > height) iconSize--;
  const heroHeight = Math.round(210 - 48 * compression);
  const quizHeight = Math.round(100 - 18 * compression);
  return {
    iconSize, platformSize: Math.ceil(iconSize * 1.18), heroHeight, quizHeight,
    density: compression >= 0.8 ? 2 : compression > 0 ? 1 : 0,
    estimatedHeight: fixed + worldRows(iconSize) + heroHeight + quizHeight,
    naturalText,
  };
}
