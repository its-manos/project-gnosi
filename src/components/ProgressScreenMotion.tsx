/**
 * Progress screen motion, also used by Profile. Transform and opacity only,
 * on the UI thread; no layout animation, so it also runs in the web preview.
 * Every effect plays once when the screen opens, except the today halo,
 * which stops after about ten seconds. Reduced motion shows the final state at once.
 */
import { useEffect } from "react";
import type { PropsWithChildren } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue,
  withDelay, withRepeat, withSequence, withSpring, withTiming,
} from "react-native-reanimated";

const ease = Easing.out(Easing.cubic);

/** Grows from 60% to full size with a small spring: a day ticked off. */
export function MotionPop({ delay = 0, style, testID, children }: PropsWithChildren<{ delay?: number; style?: StyleProp<ViewStyle>; testID?: string }>) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) { progress.value = 1; return; }
    progress.value = 0;
    progress.value = withDelay(delay, withSpring(1, { damping: 11, stiffness: 190, mass: 0.7 }));
    return () => cancelAnimation(progress);
  }, [delay, reduced, progress]);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, progress.value * 1.6),
    transform: [{ scale: 0.6 + 0.4 * progress.value }],
  }));
  return <Animated.View testID={testID} pointerEvents="box-none" style={[style, animatedStyle]}>{children}</Animated.View>;
}

/** Slides 14pt in from the right and fades in: a recent lesson arriving. */
export function MotionSlideIn({ delay = 0, children }: PropsWithChildren<{ delay?: number }>) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) { progress.value = 1; return; }
    progress.value = 0;
    progress.value = withDelay(delay, withTiming(1, { duration: 380, easing: ease }));
    return () => cancelAnimation(progress);
  }, [delay, reduced, progress]);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateX: 14 * (1 - progress.value) }],
  }));
  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}

/** Artwork settles from 4pt lower with a slight tilt, once. */
export function MotionSettle({ delay = 0, pointerEvents = "none", children }: PropsWithChildren<{
  delay?: number;
  /** "none" for artwork. Use "box-none" when the children are buttons: on
   * iOS and Android a "none" parent blocks every touch inside it. */
  pointerEvents?: "none" | "box-none";
}>) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) { progress.value = 1; return; }
    progress.value = 0;
    progress.value = withDelay(delay, withSpring(1, { damping: 9, stiffness: 120, mass: 0.8 }));
    return () => cancelAnimation(progress);
  }, [delay, reduced, progress]);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: 4 * (1 - progress.value) }, { rotate: (-4 * (1 - progress.value)) + "deg" }],
  }));
  return <Animated.View pointerEvents={pointerEvents} style={animatedStyle}>{children}</Animated.View>;
}

/**
 * A soft ring that grows out of today's disc and fades: twice when today is
 * already ticked, five slow breaths when today is still open. Profile uses
 * the lit form on the player's current class.
 */
export function TodayHalo({ size, lit, testID = "progress-today-halo" }: { size: number; lit: boolean; testID?: string }) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  useEffect(() => {
    cancelAnimation(progress);
    progress.value = 0;
    if (reduced) return;
    const pulse = withSequence(
      withTiming(1, { duration: lit ? 900 : 1300, easing: ease }),
      withTiming(0, { duration: 1 }),
      withDelay(lit ? 500 : 700, withTiming(0, { duration: 1 })),
    );
    progress.value = withDelay(lit ? 700 : 900, withRepeat(pulse, lit ? 2 : 5, false));
    return () => cancelAnimation(progress);
  }, [lit, reduced, progress]);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value === 0 ? 0 : 0.55 * (1 - progress.value),
    transform: [{ scale: 1 + 0.45 * progress.value }],
  }));
  if (reduced) return null;
  return <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
    <Animated.View testID={testID}
      style={[styles.halo, { width: size, height: size, borderRadius: size / 2 }, animatedStyle]} />
  </View>;
}

const styles = StyleSheet.create({
  halo: { position: "absolute", top: 0, left: 0, borderWidth: 2, borderColor: "#C9BEFF" },
});
