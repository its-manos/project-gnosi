import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../theme";

type ChapterOption = {
  startLessonId: string;
  startIndex: number;
  number: number;
  title: string;
  lessonCount: number;
  completedCount: number | null;
  current: boolean;
};

type Props = {
  chapters: readonly ChapterOption[];
  animated: boolean;
  canJump: boolean;
  onClose: () => void;
  onSelect: (startIndex: number) => void;
};

export default function AdventureChapterPicker({ chapters, animated, canJump, onClose, onSelect }: Props) {
  return (
    <Modal transparent visible animationType={animated ? "fade" : "none"}
      statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <SafeAreaProvider style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose}
          accessible={false} importantForAccessibility="no" />
        <SafeAreaView pointerEvents="box-none" style={styles.safeArea}>
          <View style={styles.panel} testID="adventure-chapter-sheet"
            accessibilityViewIsModal onAccessibilityEscape={onClose}>
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={styles.title}>Κεφάλαια</Text>
              <Pressable testID="adventure-chapter-close" accessibilityRole="button"
                onPress={onClose} style={styles.close}>
                <Text style={styles.closeText}>Κλείσιμο</Text>
              </Pressable>
            </View>
            <ScrollView style={styles.list}>
              {chapters.map(chapter => {
                const label = `${chapter.number}. ${chapter.title}`;
                const progress = chapter.completedCount === null
                  ? "Φόρτωση προόδου"
                  : `${chapter.completedCount} από ${chapter.lessonCount} μαθήματα ολοκληρωμένα`;
                return (
                  <Pressable key={chapter.startLessonId} testID={"adventure-chapter-" + chapter.startLessonId}
                    accessibilityRole="button" disabled={!canJump} onPress={() => onSelect(chapter.startIndex)}
                    accessibilityLabel={`${label}. ${progress}${chapter.current ? ". Εδώ συνεχίζεις" : ""}`}
                    style={({ pressed }) => [styles.row, (chapter.current || pressed) && styles.rowEmphasis]}>
                    <View style={styles.rowCopy}>
                      <Text style={styles.rowTitle}>{label}</Text>
                      {chapter.current ? <Text style={styles.current}>Εδώ συνεχίζεις</Text> : null}
                    </View>
                    <Text style={styles.progress}>{chapter.completedCount ?? "—"} / {chapter.lessonCount}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "#080D18B3" },
  safeArea: { flex: 1, justifyContent: "center", alignItems: "center", padding: 16 },
  panel: {
    width: "100%", maxWidth: 460, maxHeight: "100%", flexShrink: 1,
    paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12,
    borderRadius: 22, borderWidth: 1, overflow: "hidden",
    borderColor: "#62597D", backgroundColor: "#1B2034",
  },
  heading: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4,
  },
  title: { flex: 1, color: colors.text, fontSize: 18, fontWeight: "900" },
  close: { minHeight: 44, justifyContent: "center", paddingHorizontal: 8 },
  closeText: { color: colors.accentLight, fontSize: 13, fontWeight: "800" },
  list: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  row: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12,
    minHeight: 52, paddingHorizontal: 10, paddingVertical: 9, borderRadius: 10,
  },
  rowCopy: { flex: 1, gap: 3 },
  rowEmphasis: { backgroundColor: "#302A48" },
  rowTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
  current: { color: colors.accentLight, fontSize: 12, fontWeight: "700" },
  progress: { color: "#C9C3E0", fontSize: 12, fontWeight: "900" },
});
