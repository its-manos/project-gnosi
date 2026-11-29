/** Home's vertical budget, in points. Compact cards before reducing artwork.
 * Heights are minimums, never clipping bounds: large text can still scroll.
 */
export function homeDashboardLayout(height: number, width: number, fontScale = 1) {
  const naturalText = fontScale > 1.15;
  const worldCellWidth = (Math.min(width, 620) - 32) * (naturalText ? 1 : 0.48);
  const preferredIcon = Math.min(46, Math.floor((worldCellWidth - 16) / 1.18));
  const fullIcon = Math.max(28, preferredIcon);
  // Header, Mini Games heading/card, section gaps, outer padding and worlds
  // heading. World tiles put artwork beside a two-line label plus progress
  // count (44pt), with 8pt padding and a 4pt row gap.
  const fixed = 52 + 96 + 32 + 8 + 28;
  const worldRows = (icon: number) => (naturalText ? 4 : 2) * (Math.max(Math.ceil(icon * 1.18), 44) + 12);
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
