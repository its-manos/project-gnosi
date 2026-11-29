/** Progress's vertical budget, in points, at base text size.
 * Fixed: heading and caption (56), week heading and day strip (88; 80 dense),
 * worlds heading (32), the review section with its largest card (184; 160
 * dense), top and bottom padding (30) and three minimum section gaps (16 each).
 * Worlds sit two to a row: 122 points a row (104 dense), with a 10pt gap.
 * "Πρόσφατα" is not budgeted: it only takes the height that is left.
 */
export function progressNeededHeight(worldCount: number, dense: boolean): number {
  const fixed = 56 + (dense ? 80 : 88) + 32 + (dense ? 160 : 184) + 30 + 3 * 16;
  const rows = Math.ceil(worldCount / 2);
  return fixed + rows * (dense ? 104 : 122) + Math.max(0, rows - 1) * 10;
}

/** Dense spacing below 700pt. Scroll only when the content cannot fit at the
 * current text size, so large accessibility text is never clipped. */
export function progressLayout(availableHeight: number, worldCount: number, fontScale = 1) {
  const dense = availableHeight < 700;
  const needed = progressNeededHeight(worldCount, dense) * Math.max(1, fontScale);
  return { dense, scroll: availableHeight > 0 && needed > availableHeight, needed };
}
