import { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { DAILY_CHALLENGE_SIZE } from "../data/questions";
import type { DailyChallengeHistoryEntry } from "../utils/dailyChallengeHistory";
import { calculateDailyChallengeProgress } from "../utils/progressStats";
import { MotionSlideIn } from "./ProgressScreenMotion";
import { PageStats, type PageStat } from "./ActivityRhythm";
import { SectionHeading } from "./ProfilePageHeader";
import { relativeDay } from "./ProgressRecent";
import { colors } from "../theme";

export const DAILY_ROW_HEIGHT = 44;
// The section heading, the numbers row and the gaps between them.
const HEAD_HEIGHT = 24 + 10 + 64 + 12;
const ROW_LIMIT = 7;

function completedLabel(count: number) {
  return count === 1 ? "1 ολοκληρωμένο" : count + " ολοκληρωμένα";
}

/**
 * The daily quiz in numbers, then its latest results, one row each with
 * seven segments for the seven questions. The current streak lives on Home's
 * flame, so this page keeps the record instead. On a fixed page the rows take
 * the height left over: as many as fit, two or none.
 */
export default function ActivityDailyQuiz({ history, ready, todayKey, fitToHeight }: {
  history: DailyChallengeHistoryEntry[]; ready: boolean; todayKey: string; fitToHeight: boolean;
}) {
  const stats = useMemo(() => calculateDailyChallengeProgress(history, todayKey), [history, todayKey]);
  const [height, setHeight] = useState(0);
  const fit = fitToHeight ? Math.max(0, Math.min(ROW_LIMIT, Math.floor((height - HEAD_HEIGHT) / DAILY_ROW_HEIGHT))) : ROW_LIMIT;
  const rows = fit >= 2 ? history.slice(0, fit) : [];
  const numbers: PageStat[] = [
    { value: stats.totalPoints.toLocaleString("el-GR"), label: "πόντοι", detail: "συνολικά", testID: "daily-points" },
    { value: String(stats.longestStreak), label: stats.longestStreak === 1 ? "ημέρα σερί" : "ημέρες σερί", detail: "το ρεκόρ σου", testID: "daily-record" },
    { value: stats.accuracyPercent + "%", label: "ακρίβεια",
      detail: stats.totalCorrectAnswers + " από " + stats.totalAnswers + " σωστές", testID: "daily-accuracy" },
  ];

  return <View testID="activity-daily" style={[styles.section, fitToHeight && styles.fill]}
    onLayout={fitToHeight ? event => {
      const next = Math.round(event.nativeEvent.layout.height);
      setHeight(previous => Math.abs(previous - next) >= 1 ? next : previous);
    } : undefined}>
    <SectionHeading title="Καθημερινό κουίζ" corner={ready && history.length
      ? <Text testID="daily-completed" style={styles.corner}>{completedLabel(stats.completedChallenges)}</Text> : undefined} />
    {!ready ? <View style={styles.loading}>
      <ActivityIndicator color={colors.accentLight} />
      <Text style={styles.muted}>Φόρτωση…</Text>
    </View> : !history.length ? <Text testID="daily-empty" style={styles.muted}>
      Το καθημερινό κουίζ έχει επτά ερωτήσεις και αλλάζει κάθε μέρα. Θα το βρεις στην Αρχική.
    </Text> : <>
      <PageStats testID="daily-stats" stats={numbers} delay={260} />
      {rows.length ? <View testID="daily-recent" style={styles.panel}>
        {rows.map((entry, index) => {
          const label = relativeDay(entry.dateKey, todayKey);
          const isToday = entry.dateKey === todayKey;
          return <MotionSlideIn key={entry.dateKey} delay={380 + index * 70}>
            <View testID={"daily-row-" + entry.dateKey} style={[styles.row, index > 0 && styles.rowDivider]}
              accessible accessibilityLabel={label + ": " + entry.correctCount + " από " + DAILY_CHALLENGE_SIZE + " σωστές"}>
              <Text style={[styles.day, isToday && styles.dayToday]} numberOfLines={1}>{label}</Text>
              <View style={styles.segments}>
                {Array.from({ length: DAILY_CHALLENGE_SIZE }, (_, i) => <View key={i}
                  style={[styles.segment, i < entry.correctCount && styles.segmentLit,
                    entry.correctCount === DAILY_CHALLENGE_SIZE && styles.segmentPerfect]} />)}
              </View>
              <Text style={[styles.score, entry.correctCount === DAILY_CHALLENGE_SIZE && styles.scorePerfect]}>
                {entry.correctCount} από {DAILY_CHALLENGE_SIZE}
              </Text>
            </View>
          </MotionSlideIn>;
        })}
      </View> : null}
    </>}
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  fill: { flexGrow: 1, flexShrink: 1, minHeight: 0, overflow: "hidden" },
  corner: { color: colors.accentLight, fontSize: 12, lineHeight: 17, fontWeight: "800" },
  loading: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  muted: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  panel: { marginTop: 2, borderRadius: 16, borderWidth: 1, borderColor: "#2F3550",
    backgroundColor: "rgba(26,32,51,0.72)", overflow: "hidden" },
  row: { height: DAILY_ROW_HEIGHT - 1, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14 },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#353B57" },
  day: { width: 82, color: colors.textBody, fontSize: 13, lineHeight: 18, fontWeight: "700" },
  dayToday: { color: "#C9BEFF", fontWeight: "900" },
  segments: { flex: 1, flexDirection: "row", gap: 3 },
  segment: { flex: 1, height: 6, borderRadius: 3, backgroundColor: "#333951" },
  segmentLit: { backgroundColor: colors.accent },
  segmentPerfect: { backgroundColor: colors.brass },
  score: { minWidth: 48, textAlign: "right", color: colors.textMuted, fontSize: 12, lineHeight: 17, fontWeight: "700",
    fontVariant: ["tabular-nums"] },
  scorePerfect: { color: colors.brass, fontWeight: "900" },
});
