import PlayFeedbackSettings from "../components/PlayFeedbackSettings";
import UsageSharing from "../components/UsageSharing";
import LearningDevTools, { type LearningDevControls } from "../components/LearningDevTools";
import QuizTypesPreviewScreen from "./QuizTypesPreviewScreen";
import DailyChallengeScreen from "./DailyChallengeScreen";
import type { DailyChallengePreferences } from "../data/dailyChallengeTopics";
import { ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import { useRef, useState, useSyncExternalStore } from "react";
import Svg, { Path } from "react-native-svg";
import AppBackground from "../components/AppBackground";
import ProfilePageHeader, { profilePageLayout } from "../components/ProfilePageHeader";
import { MotionPressable } from "../components/HomeMotion";
import { MotionSlideIn } from "../components/ProgressScreenMotion";
import { SettingsRowMark, type SettingsMarkName } from "../components/SettingsMarks";
import AccountPanel from "../components/AccountPanel";
import SyncStatus from "../components/SyncStatus";
import PendingReportsPanel from "../components/PendingReportsPanel";
import type { BackupControls } from "../components/CloudBackupPanel";
import { useLearningSession } from "../state/LearningSession";
import { useBetaAnalytics } from "../state/BetaAnalytics";
import { playPreferences } from "../play/preferences";
import { colors } from "../theme";

type SettingsSection = SettingsMarkName;
type DailyIntroPreview = { preferences: DailyChallengePreferences; preferencesLoaded: boolean;
  onClose: () => void; onContinue: () => void; onOpenPreferences: () => void };

const sectionTitles: Record<SettingsSection, string> = {
  account: "Λογαριασμός", experience: "Εμπειρία μάθησης", privacy: "Δεδομένα και απόρρητο",
  sync: "Συγχρονισμός", dev: "Εργαλεία δοκιμών",
};

/** "Ήχοι ανοιχτοί · κίνηση κλειστή": the section's current state, not a description. */
function experienceState(p: { ready: boolean; sound: boolean; animations: boolean; reducedMotion: boolean }) {
  if (!p.ready) return "Ήχος και κίνηση";
  const motion = p.reducedMotion ? "μειωμένη κίνηση" : p.animations ? "κίνηση ανοιχτή" : "κίνηση κλειστή";
  return (p.sound ? "Ήχοι ανοιχτοί" : "Ήχοι κλειστοί") + " · " + motion;
}

function SettingsRow({ id, title, state, index, onPress }: {
  id: SettingsSection; title: string; state: string; index: number; onPress: () => void;
}) {
  return <MotionSlideIn delay={60 + index * 55}>
    <MotionPressable testID={"settings-" + id} pressScale={0.985} onPress={onPress}
      accessibilityRole="button" accessibilityLabel={title + ". " + state}
      style={[styles.row, index > 0 && styles.rowDivider]}>
      <View style={styles.mark} accessible={false} pointerEvents="none"><SettingsRowMark name={id} size={28} /></View>
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle} numberOfLines={1}>{title}</Text>
        <Text testID={"settings-state-" + id} style={styles.rowState} numberOfLines={1}>{state}</Text>
      </View>
      <Svg width={14} height={14} viewBox="0 0 16 16" accessible={false} pointerEvents="none">
        <Path d="M6 3.5 10.5 8 6 12.5" stroke={colors.accentLight} strokeWidth={1.8}
          strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </MotionPressable>
  </MotionSlideIn>;
}

/**
 * Settings, opened from Profile's gear: one list whose rows say how each
 * section is set right now, then each section on its own page. Identity is
 * already Profile's caption, so the list does not repeat it as a heading.
 */
export default function AccountScreen({ onBack, backupControls, devControls, devPreviewOpen = false, onCloseDevPreview, dailyIntroPreview }: { onBack: () => void; backupControls?: BackupControls; devControls?: LearningDevControls; devPreviewOpen?: boolean; onCloseDevPreview?: () => void; dailyIntroPreview?: DailyIntroPreview }) {
  // Account identity does not change during background progress synchronization.
  const { store, email } = useLearningSession();
  const play = useSyncExternalStore(playPreferences.subscribe, playPreferences.getSnapshot, playPreferences.getSnapshot);
  const sharing = useBetaAnalytics();
  const [activeSection, setActiveSection] = useState<SettingsSection | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const openSection = (section: SettingsSection) => {
    setActiveSection(section);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };
  const goBack = () => {
    if (activeSection) {
      setActiveSection(null);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    } else onBack();
  };
  // Keep this screen mounted so closing the preview returns to the same dev section.
  if (__DEV__ && devPreviewOpen && onCloseDevPreview) return <QuizTypesPreviewScreen onBack={onCloseDevPreview} />;
  if (__DEV__ && dailyIntroPreview) return <DailyChallengeScreen previewIntro
    onHome={dailyIntroPreview.onClose} onPreviewContinue={dailyIntroPreview.onContinue}
    onOpenPreferences={dailyIntroPreview.onOpenPreferences}
    preferences={dailyIntroPreview.preferences} preferencesLoaded={dailyIntroPreview.preferencesLoaded} />;

  const rows: { id: SettingsSection; state: string }[] = [
    { id: "account", state: store.userId ? email ?? "Συνδεδεμένος λογαριασμός" : "Επισκέπτης · σύνδεση για αντίγραφα" },
    { id: "experience", state: experienceState(play) },
    { id: "privacy", state: !sharing.ready ? "Κοινοποίηση και αναφορές"
      : sharing.enabled ? "Κοινοποίηση στοιχείων χρήσης ανοιχτή" : "Κοινοποίηση στοιχείων χρήσης κλειστή" },
    ...(store.userId ? [{ id: "sync" as const, state: "Κατάσταση και εισαγωγή προόδου" }] : []),
    ...(__DEV__ && devControls ? [{ id: "dev" as const, state: "Επιλογές ανάπτυξης" }] : []),
  ];

  return <View style={styles.screen}><AppBackground /><ScrollView ref={scrollRef} style={styles.scroll}
    keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}
    contentContainerStyle={styles.content}>
    <ProfilePageHeader
      key={activeSection ?? "settings"}
      title={activeSection ? sectionTitles[activeSection] : "Ρυθμίσεις"}
      backAccessibilityLabel={activeSection ? "Πίσω στις ρυθμίσεις" : "Πίσω στο προφίλ"}
      onBack={goBack}
    />
    {activeSection === null ? <View testID="account-settings-dashboard" style={styles.panel}>
      {rows.map((row, index) => <SettingsRow key={row.id} id={row.id} title={sectionTitles[row.id]} state={row.state}
        index={index} onPress={() => openSection(row.id)} />)}
    </View> : <View testID={"settings-section-" + activeSection} style={styles.section}>
      {activeSection === "account" ? <AccountPanel backupControls={backupControls} /> : null}
      {activeSection === "experience" ? <PlayFeedbackSettings /> : null}
      {activeSection === "privacy" ? <><UsageSharing style={styles.sharing} /><PendingReportsPanel /></> : null}
      {activeSection === "sync" && store.userId ? <SyncStatus detailed /> : null}
      {activeSection === "dev" && __DEV__ && devControls ? <LearningDevTools {...devControls} /> : null}
    </View>}
  </ScrollView></View>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0D1827" },
  scroll: { flex: 1 },
  content: { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: profilePageLayout.horizontal,
    paddingTop: profilePageLayout.top, paddingBottom: 24 },
  panel: { marginTop: 22, borderRadius: 16, borderWidth: 1, borderColor: "#2F3550", backgroundColor: "rgba(26,32,51,0.72)",
    overflow: "hidden" },
  row: { minHeight: 66, flexDirection: "row", alignItems: "center", gap: 13, paddingHorizontal: 14, paddingVertical: 10 },
  rowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#353B57" },
  mark: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center",
    backgroundColor: "#151C2E", borderWidth: 1, borderColor: "#2E3350" },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { color: colors.text, fontSize: 15, lineHeight: 20, fontWeight: "800" },
  rowState: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
  section: { marginTop: 10 },
  sharing: { borderColor: "#2F3550", backgroundColor: "rgba(26,32,51,0.72)" },
});
