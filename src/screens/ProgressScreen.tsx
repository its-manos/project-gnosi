import { useState } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import type { Lesson } from "../data/lessons";
import { readingCategoriesWithLessons } from "../data/readingCatalogue";
import type { LearningInsightsView } from "./LearningInsightsScreen";
import AppBackground from "../components/AppBackground";
import { MotionView } from "../components/HomeMotion";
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
  completedLessons: Lesson[];
  totalLessonCount: number;
  lessonProgressLoaded: boolean;
};

export function progressCaption(loaded: boolean, completed: number, total: number) {
  if (!loaded) return "Φόρτωση προόδου…";
  return completed > 0
    ? "Ολοκλήρωσες " + completed + " από τα " + total + " μαθήματα."
    : "Κάθε μάθημα που ολοκληρώνεις φαίνεται εδώ.";
}

/**
 * Where the learner stands: this week, each world, and the mistakes that wait.
 * Continuing a lesson lives on Home; level and XP live on Profile.
 */
export default function ProgressScreen({
  onOpenInsights, onKnowledgeReview, onOpenWorld, completedLessons, totalLessonCount, lessonProgressLoaded,
}: Props) {
  const { height: windowHeight, fontScale } = useWindowDimensions();
  const [viewportHeight, setViewportHeight] = useState(0);
  const availableHeight = availableScreenHeight(viewportHeight, windowHeight);
  const { dense, scroll } = progressLayout(availableHeight, readingCategoriesWithLessons.length, fontScale);
  const onViewportLayout = (event: { nativeEvent: { layout: { height: number } } }) => {
    const next = event.nativeEvent.layout.height;
    if (next > 0) setViewportHeight(previous => stableLayoutHeight(previous, next));
  };
  // Spare height goes between sections, capped, never into card padding.
  const gap = <View pointerEvents="none" style={[styles.gap, (dense || scroll) && styles.gapDense]} />;

  const content = <>
    <SyncStatus quiet />
    <MotionView entranceDelay={0} testID="progress-heading" style={styles.heading}>
      <Text accessibilityRole="header" style={[styles.title, dense && styles.titleDense]}>Η πρόοδός σου</Text>
      <Text testID="progress-caption" style={styles.caption}>
        {progressCaption(lessonProgressLoaded, completedLessons.length, totalLessonCount)}
      </Text>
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
  gapDense: { flexGrow: 0, minHeight: 14, maxHeight: 14 },
  heading: { gap: 2 },
  title: { color: colors.text, fontSize: 24, lineHeight: 30, fontWeight: "900" },
  titleDense: { fontSize: 22, lineHeight: 28 },
  caption: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
});
