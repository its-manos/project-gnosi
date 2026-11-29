import { StyleSheet, Text, View } from "react-native";
import { PLAYER_CLASSES, playerClass } from "../gamification/trophies";
import { ClassMark } from "./ProfileMarks";
import { MotionPop, TodayHalo } from "./ProgressScreenMotion";
import { colors } from "../theme";

const CURRENT = 18;

/**
 * The five player classes in order. Home owns the XP bar; Profile shows the
 * longer journey: which class the player holds and when the next one opens.
 * The classes are ordered, so a hairline joins them. Later classes show a
 * frame only and never their artwork.
 */
export default function ProfileClassPath({ level, ready }: { level: number; ready: boolean }) {
  const current = playerClass(level);
  const index = PLAYER_CLASSES.findIndex(item => item.id === current.id);
  const next = PLAYER_CLASSES[index + 1];
  const caption = !ready ? "—" : next ? next.title + " στο επίπεδο " + next.level : "Η τελική κλάση";
  const label = !ready ? "Φόρτωση κλάσης" : "Κλάση " + (index + 1) + " από " + PLAYER_CLASSES.length
    + ": " + current.title + ". " + (next ? "Επόμενη κλάση: " + caption + "." : "Η τελική κλάση.");
  return <View testID="profile-class-path" accessible accessibilityLabel={label} style={styles.wrap}>
    <View style={styles.row}>
      <View pointerEvents="none" style={styles.rule} />
      {PLAYER_CLASSES.map((item, i) => {
        const state = !ready || i > index ? "later" : i === index ? "current" : "earned";
        return <View key={item.id} style={styles.slot}>
          <MotionPop delay={ready ? 260 + i * 70 : 0}>
            <View style={state === "current" ? styles.current : undefined}>
              {state === "current" ? <TodayHalo size={CURRENT} lit testID="profile-class-halo" /> : null}
              <ClassMark state={state} size={state === "current" ? CURRENT : 13} />
            </View>
          </MotionPop>
        </View>;
      })}
    </View>
    <Text testID="profile-next-class" style={styles.caption} numberOfLines={1}>{caption}</Text>
  </View>;
}

const styles = StyleSheet.create({
  wrap: { gap: 5 },
  row: { height: 22, flexDirection: "row", alignItems: "center", justifyContent: "space-between", maxWidth: 170 },
  rule: { position: "absolute", left: 7, right: 7, top: 11, height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(177,165,255,0.4)" },
  slot: { width: 22, height: 22, alignItems: "center", justifyContent: "center" },
  current: { width: CURRENT, height: CURRENT },
  caption: { color: colors.textMuted, fontSize: 12, lineHeight: 17 },
});
