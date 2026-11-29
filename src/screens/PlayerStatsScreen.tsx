import { stableLayoutHeight, availableScreenHeight } from "../utils/screenLayout";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useDailyDataSnapshot, useLearningDataSnapshot } from "../state/LearningSession";
import { useAthensDate } from "../hooks/useAthensDate";
import { dailyHistory } from "../utils/dailySyncDocument";
import { getAthensDateKey } from "../utils/dailyChallenge";
import { activitySummary } from "../utils/learningActivity";
import { activityLayout } from "../utils/profilePagesLayout";
import AppBackground from "../components/AppBackground";
import ActivityRhythm, { PageStats, type PageStat } from "../components/ActivityRhythm";
import ActivityDailyQuiz from "../components/ActivityDailyQuiz";
import ProfilePageHeader, { profilePageLayout } from "../components/ProfilePageHeader";
import { MotionView } from "../components/HomeMotion";

function lessonDaysCaption(ready: boolean, days: number) {
  if (!ready) return "Φόρτωση δραστηριότητας…";
  if (!days) return "Κάθε ημέρα που μαθαίνεις φαίνεται εδώ.";
  return days === 1 ? "1 ημέρα μάθησης συνολικά" : days + " ημέρες μάθησης συνολικά";
}

/**
 * How the learner has been learning: this week's lessons, the rhythm of the
 * last days or weeks, and the daily quiz. Progress owns the week's ticks and
 * the worlds; Home owns the daily-quiz streak.
 */
export default function PlayerStatsScreen({ onBack }: { onBack: () => void }) {
  const learning = useLearningDataSnapshot();
  const daily = useDailyDataSnapshot();
  const todayKey = useAthensDate();
  const { height: windowHeight, width, fontScale } = useWindowDimensions();
  const [viewportHeight, setViewportHeight] = useState(0);
  const { dense, scroll } = activityLayout(availableScreenHeight(viewportHeight, windowHeight), fontScale, width);
  const history = useMemo(() => dailyHistory(daily.doc), [daily.doc]);
  const summary = useMemo(() => activitySummary(learning.activity, learning.backup.completedIds,
    history.map(row => row.dateKey), todayKey, [
      ...Object.values(learning.weeklyReviews ?? {}).map(answer => getAthensDateKey(new Date(answer.at))),
      ...Object.values(learning.knowledgeReviews ?? {}).flatMap(dates => Object.keys(dates)),
    ]), [learning.activity, learning.backup.completedIds, learning.weeklyReviews, learning.knowledgeReviews, history, todayKey]);
  const week: PageStat[] = [
    { value: String(summary.firstThisWeek), label: "νέα μαθήματα", detail: "από τη Δευτέρα",
      quiet: !summary.firstThisWeek, testID: "activity-new" },
    { value: String(summary.replaysThisWeek), label: "επαναλήψεις", detail: "από τη Δευτέρα",
      quiet: !summary.replaysThisWeek, testID: "activity-replays" },
    { value: summary.accuracy === null ? "—" : summary.accuracy + "%", label: "ακρίβεια",
      detail: summary.questions ? summary.correct + " από " + summary.questions + " σωστές" : "στα μαθήματα",
      quiet: summary.accuracy === null, testID: "activity-accuracy" },
  ];
  // Spare height goes between sections, capped; the daily rows take the rest.
  // With no daily results there are no rows to fill it, so the gaps grow instead.
  const grow = daily.ready && !history.length && !scroll;
  const gap = <View pointerEvents="none" style={[styles.gap, grow && styles.gapGrow, (dense || scroll) && styles.gapDense]} />;

  const content = <>
    <ProfilePageHeader title="Δραστηριότητα" caption={lessonDaysCaption(learning.ready, summary.activeDays)}
      backAccessibilityLabel="Πίσω στο προφίλ" onBack={onBack} />
    {gap}
    <PageStats testID="activity-week" stats={week} delay={60} />
    {gap}
    <MotionView entranceDelay={100}>
      <ActivityRhythm todayKey={todayKey} dense={dense} />
    </MotionView>
    {gap}
    <ActivityDailyQuiz history={history} ready={daily.ready} todayKey={todayKey} fitToHeight={!scroll} />
  </>;

  return (
    <View style={styles.screen} testID="player-stats-screen" onLayout={event => {
      const next = event.nativeEvent.layout.height;
      if (next > 0) setViewportHeight(previous => stableLayoutHeight(previous, next));
    }}>
      <AppBackground />
      {scroll ? <ScrollView testID="stats-accessibility-scroll" style={styles.fill}
        contentContainerStyle={[styles.content, dense && styles.contentDense]} showsVerticalScrollIndicator={false}>
        {content}
      </ScrollView> : <View testID="stats-fixed-dashboard" style={[styles.fill, styles.content, dense && styles.contentDense]}>
        {content}
      </View>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, width: "100%", maxWidth: 720, alignSelf: "center",
    backgroundColor: "#101827", overflow: "hidden" },
  fill: { flex: 1, minHeight: 0 },
  content: { paddingHorizontal: profilePageLayout.horizontal, paddingTop: profilePageLayout.top,
    paddingBottom: profilePageLayout.bottom },
  contentDense: { paddingTop: 8, paddingBottom: 14 },
  gap: { flexGrow: 0, minHeight: 18, maxHeight: 18 },
  gapGrow: { flexGrow: 1, maxHeight: 34 },
  gapDense: { minHeight: 14, maxHeight: 14 },
});
