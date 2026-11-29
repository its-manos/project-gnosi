import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { MotionPressable, MotionView } from "./HomeMotion";
import { colors } from "../theme";

type Props = {
  title: string;
  /** One quiet line under the title: a fact this page owns, or what it is for. */
  caption?: string;
  backAccessibilityLabel: string;
  onBack: () => void;
  testID?: string;
};

/**
 * The heading of a page opened from Profile, in Profile's and Progress's
 * language: a round back button in the frame of Profile's settings button,
 * then the title and one caption line. Titles stay on one line.
 */
export default function ProfilePageHeader({ title, caption, backAccessibilityLabel, onBack, testID = "profile-page-header" }: Props) {
  return <MotionView entranceDelay={0} testID={testID} style={styles.header}>
    <MotionPressable testID="profile-page-back" pressScale={0.94} accessibilityRole="button"
      accessibilityLabel={backAccessibilityLabel} onPress={onBack} hitSlop={6}
      style={({ pressed }) => [styles.back, pressed && styles.backPressed]}>
      <Svg width={18} height={18} viewBox="0 0 16 16" accessible={false} pointerEvents="none">
        <Path d="M10 3 5 8l5 5" stroke="#C9BEFF" strokeWidth={2} strokeLinecap="round"
          strokeLinejoin="round" fill="none" />
      </Svg>
    </MotionPressable>
    <View style={styles.copy}>
      <Text accessibilityRole="header" style={styles.title} numberOfLines={1}
        adjustsFontSizeToFit minimumFontScale={0.78}>{title}</Text>
      {caption ? <Text testID="profile-page-caption" style={styles.caption} numberOfLines={1}>{caption}</Text> : null}
    </View>
  </MotionView>;
}

/** A section title with Progress's hairline rule, and an optional corner. */
export function SectionHeading({ title, corner, testID }: { title: string; corner?: ReactNode; testID?: string }) {
  return <View testID={testID} style={styles.sectionHeading}>
    <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
    <View accessible={false} pointerEvents="none" style={styles.rule} />
    {corner ?? null}
  </View>;
}

/** Shared page insets: the same as Profile and Progress. */
export const profilePageLayout = { horizontal: 18, top: 12, bottom: 18 } as const;

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 46 },
  // Profile's settings button frame, a little smaller: it leads, it does not decorate.
  back: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#6A618C", backgroundColor: "#1C2136" },
  backPressed: { backgroundColor: "#2D304A" },
  copy: { flex: 1, minWidth: 0, gap: 1 },
  title: { color: colors.text, fontSize: 24, lineHeight: 30, fontWeight: "900" },
  caption: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  sectionHeading: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 24 },
  sectionTitle: { color: colors.text, fontSize: 16, lineHeight: 22, fontWeight: "800" },
  rule: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: "rgba(177,165,255,0.32)" },
});
