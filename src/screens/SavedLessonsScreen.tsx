import { getReadingState, type ReadingState } from "../utils/readingDiscovery";
import { getReadingLessonAccess, readingSubcategories } from "../data/readingCatalogue";
import { useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path, Polygon } from "react-native-svg";
import type { Lesson } from "../data/lessons";
import AppBackground from "../components/AppBackground";
import { MotionPressable } from "../components/HomeMotion";
import { MotionSlideIn } from "../components/ProgressScreenMotion";
import ProfilePageHeader, { profilePageLayout } from "../components/ProfilePageHeader";
import { SpaceMark } from "../components/ProfileMarks";
import { getCategoryWorldIcon } from "../components/worldIcons/categoryIconMap";
import { colors } from "../theme";

type Props = {
  completedLessonIds: string[];
  inProgressLessonIds: string[];
  progressLoaded: boolean;
  lessons: Lesson[];
  onBack: () => void;
  onOpenLesson: (lessonId: string) => void;
  onRemoveSavedLesson: (lessonId: string) => void;
  /** Saves a lesson again: the undo after a removal. */
  onRestoreSavedLesson?: (lessonId: string) => void;
};

const UNDO_MS = 6000;
const subcategoryTitles = new Map(readingSubcategories.map(item => [item.id, item.title]));

/** A filled ribbon: the lesson is saved. Pressing it removes the bookmark. */
function SavedRibbon() {
  return <Svg width={18} height={20} viewBox="0 0 32 32" accessible={false} pointerEvents="none">
    <Polygon points="8,4 24,4 24,28 16,22 8,28" fill="#7A6FCC" />
    <Polygon points="8,4 16,4 16,22 8,28" fill="#A89BFF" />
    <Polygon points="8,4 24,4 22,7.5 10,7.5" fill="#D4CCFF" />
  </Svg>;
}

type RowProps = {
  lesson: Lesson; index: number; state?: ReadingState; lockedReason?: string;
  onOpen: () => void; onRemove: () => void;
};

/**
 * One saved lesson: its world's artwork, title, path and length, its reading state
 * when started, and the ribbon that removes it. Locked lessons say what opens them.
 */
export function SavedLessonRow({ lesson, index, state, lockedReason, onOpen, onRemove }: RowProps) {
  const path = subcategoryTitles.get(lesson.subcategoryId);
  const meta = [path, lesson.readingMinutes ? lesson.readingMinutes + " λεπτά" : undefined].filter(Boolean).join(" · ");
  const Artwork = getCategoryWorldIcon(lesson.categoryId);
  const stateLabel = state === "completed" ? "Ολοκληρώθηκε" : state === "in-progress" ? "Σε εξέλιξη" : undefined;
  return <MotionSlideIn delay={index < 6 ? 120 + index * 60 : 0}>
    <View style={styles.row}>
      <MotionPressable testID={"saved-lesson-" + lesson.id} pressScale={0.98} onPress={onOpen} disabled={!!lockedReason}
        accessibilityRole="button" accessibilityState={{ disabled: !!lockedReason }}
        accessibilityLabel={lesson.title + (meta ? ". " + meta : "") + (lockedReason ? ". Κλειδωμένο. " + lockedReason : stateLabel ? ". " + stateLabel : "")}
        style={[styles.open, !!lockedReason && styles.locked]}>
        {/* The world's artwork, as on Progress's recent lessons: lesson photos and
            labelled diagrams are made for a wide card and load remotely. */}
        <View style={[styles.cover, state === "completed" && styles.coverDone]} accessible={false} pointerEvents="none">
          {Artwork ? <Artwork size={38} displayScale={1.18} /> : null}
        </View>
        <View style={styles.copy}>
          <Text style={styles.title} numberOfLines={2}>{lesson.title}</Text>
          <View style={styles.metaRow}>
            {lockedReason ? <Text testID={"saved-locked-" + lesson.id} style={styles.meta} numberOfLines={1}>{lockedReason}</Text> : <>
              {stateLabel ? <Text style={[styles.state, state === "completed" && styles.stateDone]}>{stateLabel}</Text> : null}
              {meta ? <Text style={styles.meta} numberOfLines={1}>{stateLabel ? "· " + meta : meta}</Text> : null}
            </>}
          </View>
        </View>
      </MotionPressable>
      <Pressable testID={"saved-remove-" + lesson.id} onPress={onRemove} hitSlop={4}
        accessibilityRole="button" accessibilityLabel={"Αφαίρεση από τα αποθηκευμένα: " + lesson.title}
        style={({ pressed }) => [styles.remove, pressed && styles.removePressed]}>
        <SavedRibbon />
      </Pressable>
    </View>
  </MotionSlideIn>;
}

/**
 * Lessons the learner kept for later, as compact rows in Progress's list
 * language. Removing one offers an undo for a few seconds. Profile's tile
 * already shows how many there are, so this page does not repeat the count.
 */
export default function SavedLessonsScreen({
  completedLessonIds, inProgressLessonIds, progressLoaded, lessons,
  onBack, onOpenLesson, onRemoveSavedLesson, onRestoreSavedLesson,
}: Props) {
  const [removed, setRemoved] = useState<Lesson | null>(null);
  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [removed]);
  const remove = (lesson: Lesson) => { onRemoveSavedLesson(lesson.id); setRemoved(lesson); };

  return (
    <View style={styles.screen} testID="saved-lessons-screen">
      <AppBackground />
      <FlatList
        testID="saved-lessons-list"
        data={lessons}
        keyExtractor={(lesson) => lesson.id}
        renderItem={({ item: lesson, index }) => {
          const access = getReadingLessonAccess(lesson, completedLessonIds, inProgressLessonIds);
          return <SavedLessonRow lesson={lesson} index={index}
            state={progressLoaded ? getReadingState(lesson.id, completedLessonIds, inProgressLessonIds) : undefined}
            lockedReason={!progressLoaded ? "Φόρτωση προόδου…" : !access.unlocked ? `Ολοκλήρωσε πρώτα: ${access.prerequisite?.title}` : undefined}
            onOpen={() => onOpenLesson(lesson.id)} onRemove={() => remove(lesson)} />;
        }}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={<View style={styles.header}>
          <ProfilePageHeader title="Αποθηκευμένα" caption="Μαθήματα που κράτησες για αργότερα"
            backAccessibilityLabel="Πίσω στο προφίλ" onBack={onBack} />
        </View>}
        ListEmptyComponent={<View testID="saved-empty" style={styles.empty}>
          <SpaceMark name="saved" size={56} />
          <Text style={styles.emptyTitle}>Δεν έχεις αποθηκεύσει μαθήματα</Text>
          <Text style={styles.emptyBody}>Πάτησε τον σελιδοδείκτη σε ένα μάθημα και θα το βρίσκεις εδώ.</Text>
        </View>}
        contentContainerStyle={[styles.content, lessons.length === 0 && styles.emptyContent]}
        showsVerticalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
      />
      {removed ? <View testID="saved-undo" style={styles.undo} accessibilityLiveRegion="polite">
        <Text style={styles.undoText} numberOfLines={1}>Αφαιρέθηκε: {removed.title}</Text>
        {onRestoreSavedLesson ? <Pressable testID="saved-undo-button" accessibilityRole="button"
          accessibilityLabel={"Αναίρεση. Αποθήκευση ξανά: " + removed.title} hitSlop={8}
          onPress={() => { onRestoreSavedLesson(removed.id); setRemoved(null); }}
          style={({ pressed }) => [styles.undoButton, pressed && styles.removePressed]}>
          <Svg width={14} height={14} viewBox="0 0 16 16" accessible={false} pointerEvents="none">
            <Path d="M5.5 3.5 2.5 6.5l3 3M3 6.5h6.5a4 4 0 0 1 0 8H7" stroke="#C9BEFF" strokeWidth={1.8}
              strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
          <Text style={styles.undoAction}>Αναίρεση</Text>
        </Pressable> : null}
      </View> : null}
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: "#0D1827" },
  content: { width: "100%", maxWidth: 720, alignSelf: "center",
    paddingHorizontal: profilePageLayout.horizontal, paddingTop: profilePageLayout.top, paddingBottom: 84 },
  emptyContent: { flexGrow: 1 },
  header: { marginBottom: 18 },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: "#353B57", marginLeft: 64 },
  row: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10 },
  open: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 14 },
  locked: { opacity: 0.6 },
  cover: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "#2E3350", backgroundColor: "#151C2E" },
  coverDone: { borderColor: "#7A6744" },
  copy: { flex: 1, minWidth: 0, gap: 4 },
  title: { color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: "800" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  state: { color: "#C9BEFF", fontSize: 12, lineHeight: 17, fontWeight: "800" },
  stateDone: { color: colors.brass },
  meta: { flexShrink: 1, color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  remove: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  removePressed: { backgroundColor: "#242A42" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 24, paddingBottom: 60 },
  emptyTitle: { color: colors.text, fontSize: 18, lineHeight: 24, fontWeight: "900", textAlign: "center", marginTop: 6 },
  emptyBody: { color: colors.textMuted, fontSize: 13, lineHeight: 19, textAlign: "center" },
  undo: { position: "absolute", left: 18, right: 18, bottom: 18, minHeight: 50, flexDirection: "row", alignItems: "center",
    gap: 10, paddingLeft: 16, paddingRight: 6, borderRadius: 16, borderWidth: 1, borderColor: "#4A4470",
    backgroundColor: "#1F1D33" },
  undoText: { flex: 1, color: colors.textBody, fontSize: 13, lineHeight: 18 },
  undoButton: { minHeight: 40, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, borderRadius: 12 },
  undoAction: { color: "#C9BEFF", fontSize: 13, fontWeight: "800" },
});
