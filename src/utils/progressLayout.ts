/** Progress's vertical budget, in points, at base text size.
 * Fixed: heading and caption (52), week heading and day strip (84; 80 dense),
 * worlds heading (32), the review section with its largest card (184; 160
 * dense), top and bottom padding (30) and three minimum section gaps (16 each).
 * Each world row is 64 points (54 dense).
 */
export function progressNeededHeight(worldCount: number, dense: boolean): number {
  const fixed = 52 + (dense ? 80 : 84) + 32 + (dense ? 160 : 184) + 30 + 3 * 16;
  return fixed + worldCount * (dense ? 54 : 64);
}

/** Dense spacing below 700pt. Scroll only when the content cannot fit at the
 * current text size, so large accessibility text is never clipped. */
export function progressLayout(availableHeight: number, worldCount: number, fontScale = 1) {
  const dense = availableHeight < 700;
  const needed = progressNeededHeight(worldCount, dense) * Math.max(1, fontScale);
  return { dense, scroll: availableHeight > 0 && needed > availableHeight, needed };
}
