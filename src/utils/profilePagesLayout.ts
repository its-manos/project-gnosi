/**
 * Vertical budgets for the pages opened from Profile, in points at base text
 * size, as measured in the web preview. Each page keeps about 30pt of slack
 * before it turns dense, and scrolls only when it cannot fit at the current
 * text size, so large accessibility text is never clipped.
 */

/** Δραστηριότητα: header (46), this week's numbers (49), the rhythm: heading,
 * chart and the selected column (218; 192 dense), the daily quiz heading and
 * numbers (24 + 10 + 49), padding (30; 22 dense) and three gaps (18; 14 dense).
 * Its recent daily results take whatever height is left. */
export function activityNeededHeight(dense: boolean): number {
  return dense
    ? 46 + 49 + 192 + 83 + 22 + 3 * 14
    : 46 + 49 + 218 + 83 + 30 + 3 * 18;
}

export function activityLayout(availableHeight: number, fontScale = 1, width = 393) {
  const base = activityNeededHeight(false) * Math.max(1, fontScale);
  const dense = availableHeight > 0 && availableHeight < base + 30;
  const needed = activityNeededHeight(dense) * Math.max(1, fontScale);
  return { dense, scroll: width < 340 || (availableHeight > 0 && needed > availableHeight), needed };
}
