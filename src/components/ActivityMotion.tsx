/**
 * Activity page motion. Transform and opacity only, once per opening or
 * value change, and reduced-motion aware, like Progress's opening sequence.
 */
import { useEffect } from "react";
import type { PropsWithChildren } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, {
  Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue,
  withDelay, withTiming,
} from "react-native-reanimated";

const ease = Easing.out(Easing.cubic);

/** A chart column grows up from its baseline, so the week fills in left to right. */
export function MotionColumnGrow({ delay = 0, growKey, style, children }: PropsWithChildren<{
  delay?: number; growKey: string; style?: StyleProp<ViewStyle>;
}>) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) { progress.value = 1; return; }
    progress.value = 0;
    progress.value = withDelay(delay, withTiming(1, { duration: 520, easing: ease }));
    return () => cancelAnimation(progress);
  }, [delay, growKey, reduced, progress]);
  const animatedStyle = useAnimatedStyle(() => ({
    transformOrigin: "50% 100%",
    transform: [{ scaleY: Math.max(0.001, progress.value) }],
  }));
  return <Animated.View pointerEvents="none" style={[style, animatedStyle]}>{children}</Animated.View>;
}

/** Fades in and rises 6pt: numbers and rows arriving after the heading. */
export function MotionRise({ delay = 0, style, children }: PropsWithChildren<{ delay?: number; style?: StyleProp<ViewStyle> }>) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (reduced) { progress.value = 1; return; }
    progress.value = 0;
    progress.value = withDelay(delay, withTiming(1, { duration: 360, easing: ease }));
    return () => cancelAnimation(progress);
  }, [delay, reduced, progress]);
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: 6 * (1 - progress.value) }],
  }));
  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}
