import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { MotionPressable } from "./HomeMotion";
import { colors } from "../theme";

type Props = {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  onPress: () => void;
  testID?: string;
  accessibilityLabel?: string;
  iconBackground?: string;
  entranceDelay?: number;
  pressScale?: number;
};

/** A row in Account and settings: framed icon, title, optional detail, chevron. */
export default function NavigationTile({
  title, subtitle, icon, onPress, testID,
  accessibilityLabel, iconBackground, entranceDelay, pressScale = 0.983,
}: Props) {
  return <MotionPressable testID={testID} entranceDelay={entranceDelay}
    pressScale={pressScale} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title}
    onPress={onPress} style={[styles.base, styles.settings]}>
    <View accessible={false} style={[styles.icon, styles.iconSettings,
      iconBackground ? { backgroundColor: iconBackground } : undefined]}>{icon}</View>
    <View style={styles.copy}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
    <Text accessible={false} style={styles.arrow}>›</Text>
  </MotionPressable>;
}

const styles = StyleSheet.create({
  base: { flexDirection: "row", alignItems: "center", borderWidth: 1,
    borderColor: "#38435C", backgroundColor: "#1A2538" },
  settings: { minHeight: 75, padding: 12, marginBottom: 9, borderRadius: 17 },
  icon: { alignItems: "center", justifyContent: "center" },
  iconSettings: { width: 44, height: 44, borderRadius: 14, marginRight: 13 },
  copy: { flex: 1, minWidth: 0, gap: 5 },
  title: { color: colors.text, fontSize: 15, lineHeight: 17, fontWeight: "800" },
  subtitle: { color: colors.textMuted, fontSize: 12, lineHeight: 14 },
  arrow: { color: colors.accentLight, fontSize: 26 },
});
