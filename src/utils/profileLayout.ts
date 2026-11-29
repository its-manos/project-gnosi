/** Profile's vertical budget, in points, at base text size, as measured in
 * the web preview. Heading and identity caption (50), the character and
 * class (136; 116 dense), the trophies: heading, medals, ranks and the next
 * goal (146; 140 dense), "Ο χώρος σου": heading and two rows of tiles (210;
 * 190 dense), top and bottom padding (30; 22 dense) and three minimum
 * section gaps (16 each; 14 dense).
 */
export function profileNeededHeight(dense: boolean): number {
  return dense
    ? 50 + 116 + 140 + 190 + 22 + 3 * 14
    : 50 + 136 + 146 + 210 + 30 + 3 * 16;
}

/** Dense when the base layout would leave less than about 30pt of slack.
 * Roomy when more than 130pt would be left even after the gaps have grown
 * to their cap: then the character grows by 24pt instead.
 * Scroll only when the content cannot fit at the current text size, so
 * large accessibility text is never clipped. */
export function profileLayout(availableHeight: number, fontScale = 1) {
  const base = profileNeededHeight(false) * Math.max(1, fontScale);
  const dense = availableHeight > 0 && availableHeight < base + 30;
  const roomy = availableHeight >= base + 130;
  const needed = profileNeededHeight(dense) * Math.max(1, fontScale);
  return { dense, roomy, scroll: availableHeight > 0 && needed > availableHeight, needed };
}
