import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { Lesson } from "../data/lessons";
import { readingCategoriesWithLessons } from "../data/readingCatalogue";
import type { LearningInsightsView } from "./LearningInsightsScreen";
import AppBackground from "../components/AppBackground";
import { MotionView } from "../components/HomeMotion";
import ProgressRecent, { useRecentLessons } from "../components/ProgressRecent";
import ProgressReview from "../components/ProgressReview";
import ProgressWeekStrip from "../components/ProgressWeekStrip";
import ProgressWorlds from "../components/ProgressWorlds";
import SyncStatus from "../components/SyncStatus";
import { progressLayout } from "../utils/progressLayout";
import { availableScreenHeight, stableLayoutHeight } from "../utils/screenLayout";
import { colors } from "../theme";

type Props = {
  onOpenInsights: (view: LearningInsightsView) => void;
  onKnowledgeReview: () => void;
  onOpenWorld: (categoryId: string) => void;
  onOpenLesson: (id: string) => void;
  completedLessons: Lesson[];
  totalLessonCount: number;
  lessonProgressLoaded: boolean;
};

function progressCaption(loaded: boolean, completed: number, total: number) {
  if (!loaded) return "Φόρτωση προόδου…";
  return completed > 0
    ? "Ολοκλήρωσες " + completed + " από τα " + total + " μαθήματα"
    : "Κάθε μάθημα που ολοκληρώνεις φαίνεται εδώ.";
}

/**
 * Where the learner stands: this week, each world, the mistakes that wait
 * and the latest lessons. Continuing a lesson lives on Home; level and XP
 * live on Profile; the full lists live on Learning Insights.
 */
export default function ProgressScreen({
  onOpenInsights, onKnowledgeReview, onOpenWorld, onOpenLesson, completedLessons, totalLessonCount, lessonProgressLoaded,
}: Props) {
  const { height: windowHeight, fontScale } = useWindowDimensions();
  const [viewportHeight, setViewportHeight] = useState(0);
  const availableHeight = availableScreenHeight(viewportHeight, windowHeight);
  const { dense, scroll } = progressLayout(availableHeight, readingCategoriesWithLessons.length, fontScale);
  const onViewportLayout = (event: { nativeEvent: { layout: { height: number } } }) => {
    const next = event.nativeEvent.layout.height;
    if (next > 0) setViewportHeight(previous => stableLayoutHeight(previous, next));
  };
  const recent = useRecentLessons(completedLessons);
  const showRecent = lessonProgressLoaded && recent.length >= 2;
  // Spare height goes between sections, capped, never into card padding.
  // When there are recent lessons, they get it first and the gaps stay tight.
  const gap = <View pointerEvents="none" style={[styles.gap,
    showRecent && !scroll && styles.gapTight, (dense || scroll) && styles.gapDense]} />;

  const content = <>
    <SyncStatus quiet />
    <MotionView entranceDelay={0} testID="progress-heading" style={styles.heading}>
      <Text accessibilityRole="header" style={[styles.title, dense && styles.titleDense]}>Η πρόοδός σου</Text>
      {lessonProgressLoaded && completedLessons.length ? <Pressable testID="progress-lessons-link"
        accessibilityRole="button" accessibilityHint="Δες τα μαθήματα που ολοκλήρωσες"
        onPress={() => onOpenInsights("reading")} hitSlop={{ top: 8, bottom: 8 }}
        style={({ pressed }) => [styles.captionLink, pressed && styles.captionPressed]}>
        <Text testID="progress-caption" style={styles.caption}>
          {progressCaption(true, completedLessons.length, totalLessonCount)}
        </Text>
        <Svg width={13} height={13} viewBox="0 0 16 16" accessible={false} pointerEvents="none">
          <Path d="M6 3.5 10.5 8 6 12.5" stroke={colors.accentLight} strokeWidth={1.8}
            strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      </Pressable> : <Text testID="progress-caption" style={styles.caption}>
        {progressCaption(lessonProgressLoaded, completedLessons.length, totalLessonCount)}
      </Text>}
    </MotionView>
    {gap}
    <MotionView entranceDelay={60}>
      <ProgressWeekStrip dense={dense} />
    </MotionView>
    {gap}
    <ProgressWorlds completedLessons={completedLessons} ready={lessonProgressLoaded}
      onOpenWorld={onOpenWorld} dense={dense} />
    {gap}
    <MotionView entranceDelay={260}>
      <ProgressReview dense={dense} onReview={onKnowledgeReview}
        onOpenMistakes={() => onOpenInsights("knowledge")} />
    </MotionView>
    {showRecent ? <>
      {gap}
      <ProgressRecent rows={recent} onOpenLesson={onOpenLesson} fitToHeight={!scroll} />
    </> : null}
  </>;

  return (
    <View testID="progress-shell" onLayout={onViewportLayout} style={styles.screen}>
      <AppBackground />
      {scroll ? (
        <ScrollView testID="progress-scroll" style={styles.fill}
          contentContainerStyle={[styles.content, dense && styles.contentDense]}
          showsVerticalScrollIndicator={false}>
          {content}
        </ScrollView>
      ) : (
        <View testID="progress-fixed-dashboard" style={[styles.fill, styles.content, dense && styles.contentDense]}>
          {content}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1, minHeight: 0, width: "100%", maxWidth: 720,
    alignSelf: "center", overflow: "hidden", backgroundColor: "#101827",
  },
  fill: { flex: 1, minHeight: 0 },
  content: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 18 },
  contentDense: { paddingTop: 8, paddingBottom: 14 },
  gap: { flexGrow: 1, minHeight: 16, maxHeight: 30 },
  gapTight: { flexGrow: 0, minHeight: 16, maxHeight: 16 },
  gapDense: { flexGrow: 0, minHeight: 14, maxHeight: 14 },
  heading: { gap: 2 },
  title: { color: colors.text, fontSize: 24, lineHeight: 30, fontWeight: "900" },
  titleDense: { fontSize: 22, lineHeight: 28 },
  caption: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  captionLink: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", minHeight: 30 },
  captionPressed: { opacity: 0.7 },
});
