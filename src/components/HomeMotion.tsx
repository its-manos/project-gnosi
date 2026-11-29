/**
 * Decorative Home 2.0 motion. Motion affects transforms/opacity only: none of
 * these components changes Yoga layout, hit areas, or saved learning state.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PropsWithChildren, ComponentProps } from "react";
import { Platform, Pressable, StyleSheet, View, type PressableProps, type TextProps, type ViewProps } from "react-native";
import { Circle } from "react-native-svg";
import Animated, {
  Easing, FadeInDown, FadeInUp, cancelAnimation, runOnJS,
  useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue,
  withDelay, withRepeat, withSequence, withSpring, withTiming,
} from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const ease = Easing.out(Easing.cubic);
const ENTRANCE_RISE = 7;

function entrance(delay: number) {
  return FadeInDown.duration(320).delay(delay).easing(ease)
    .withInitialValues({ opacity: 0, translateY: ENTRANCE_RISE });
}

// Reanimated's web layout animations leave entering views absolutely
// positioned, which stacks Home's sections in the local web preview. The app
// ships only to iOS and Android, so web simply skips the entrance.
const layoutEntrances = Platform.OS !== "web";

export function MotionView({ entranceDelay = 0, ...props }: ViewProps & { entranceDelay?: number }) {
  const reduced = useReducedMotion();
  const entering = useMemo(() => reduced || !layoutEntrances ? undefined : entrance(entranceDelay), [reduced, entranceDelay]);
  return <Animated.View {...props} entering={entering} />;
}

type MotionPressableProps = PressableProps & {
  entranceDelay?: number;
  pressScale?: number;
  /** Called after the native entrance has finished, without waiting on JS timers. */
  onEntranceComplete?: () => void;
};
export function MotionPressable({
  entranceDelay, pressScale = 0.974, onEntranceComplete,
  style, onPressIn, onPressOut, disabled, ...props
}: MotionPressableProps) {
  const reduced = useReducedMotion();
  // Keep the completion callback current without restarting the entrance on
  // ordinary parent re-renders (for example, when the map is measured).
  const completionRef = useRef(onEntranceComplete);
  completionRef.current = onEntranceComplete;
  const notifyEntranceComplete = useCallback(() => completionRef.current?.(), []);
  const hasCompletion = onEntranceComplete !== undefined;
  const shouldEnter = !reduced && entranceDelay !== undefined;
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const entranceOpacity = useSharedValue(shouldEnter ? 0 : 1);
  const entranceRise = useSharedValue(shouldEnter ? ENTRANCE_RISE : 0);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: entranceRise.value }, { scale: scale.value }],
    opacity: entranceOpacity.value * opacity.value,
  }));
  useEffect(() => {
    if (reduced || entranceDelay === undefined) {
      entranceOpacity.value = 1;
      entranceRise.value = 0;
      if (hasCompletion) notifyEntranceComplete();
    } else {
      entranceOpacity.value = withDelay(entranceDelay, withTiming(1, { duration: 320, easing: ease }));
      // Preserve the original animation on every other card: only the
      // Category shortcut needs a native completion -> JS notification.
      entranceRise.value = withDelay(entranceDelay,
        hasCompletion
          ? withTiming(0, { duration: 320, easing: ease }, finished => {
              if (finished) runOnJS(notifyEntranceComplete)();
            })
          : withTiming(0, { duration: 320, easing: ease }));
    }
    return () => {
      cancelAnimation(scale);
      cancelAnimation(opacity);
      cancelAnimation(entranceOpacity);
      cancelAnimation(entranceRise);
    };
  }, [entranceDelay, reduced, scale, opacity, entranceOpacity, entranceRise, hasCompletion, notifyEntranceComplete]);

  // The old pressed opacity was only a fallback. Reanimated now owns the
  // interaction, while the original unpressed layout styles stay unchanged.
  const baseStyle = typeof style === "function" ? style({ pressed: false }) : style;
  return <AnimatedPressable {...props} disabled={disabled}
    style={[baseStyle, animatedStyle]}
    onPressIn={event => {
      if (!reduced && !disabled) {
        scale.value = withTiming(pressScale, { duration: 90 });
        opacity.value = withTiming(0.96, { duration: 90 });
      }
      onPressIn?.(event);
    }}
    onPressOut={event => {
      if (!reduced) {
        scale.value = withSpring(1, { damping: 19, stiffness: 290, mass: 0.65, overshootClamping: true });
        opacity.value = withTiming(1, { duration: 180 });
      }
      onPressOut?.(event);
    }} />;
}

/** The outer 32pt box never changes size; only the artwork inside lifts. */
export function MotionIcon({ index, children }: PropsWithChildren<{ index: number }>) {
  const reduced = useReducedMotion();
  const translateY = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));
  useEffect(() => {
    if (reduced) {
      cancelAnimation(translateY);
      translateY.value = 0;
      return;
    }
    // Each icon spends most of its cycle at rest; offsets prevent a wave of
    // simultaneous bouncing. No SVG path is redrawn on each frame.
    translateY.value = withDelay(1000 + index * 1700, withRepeat(
      withSequence(
        withTiming(-1.5, { duration: 1250, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1250, easing: Easing.inOut(Easing.sin) }),
        withDelay(11500, withTiming(0, { duration: 1 })),
      ), -1, false,
    ));
    return () => cancelAnimation(translateY);
  }, [index, reduced, translateY]);

  return <View style={styles.iconBox} accessible={false} pointerEvents="none">
    <Animated.View style={[styles.iconBox, animatedStyle]}>{children}</Animated.View>
  </View>;
}

export function MotionXpCircle({
  progress, circumference, ...circleProps
}: ComponentProps<typeof Circle> & { progress: number; circumference: number }) {
  const reduced = useReducedMotion();
  const value = useSharedValue(0);
  useEffect(() => {
    value.value = reduced ? progress : withTiming(progress, { duration: 550, easing: ease });
    return () => cancelAnimation(value);
  }, [progress, reduced, value]);
  const animatedProps = useAnimatedProps(() => ({
    strokeDasharray: `${circumference * value.value} ${circumference}`,
  }));
  return <AnimatedCircle {...circleProps} animatedProps={reduced ? undefined : animatedProps} />;
}

export function MotionCounter({ progressKey, ...props }: TextProps & { progressKey: string }) {
  const reduced = useReducedMotion();
  const entering = useMemo(() => reduced || !layoutEntrances ? undefined
    : FadeInUp.duration(200).withInitialValues({ opacity: 0.2, translateY: 4 }),
  [reduced]);
  // Replace just the text when the real daily answer count changes.
  return <Animated.Text key={progressKey} {...props} entering={entering} />;
}

/**
 * A progress fill that grows from the left to its value once, when Home
 * opens or the value changes. Transform only: the track's layout never moves.
 */
export function MotionBarFill({ progress, style, children, ...props }: ViewProps & { progress: number }) {
  const reduced = useReducedMotion();
  const value = useSharedValue(reduced ? progress : 0);
  useEffect(() => {
    value.value = reduced ? progress : withDelay(250, withTiming(progress, { duration: 700, easing: ease }));
    return () => cancelAnimation(value);
  }, [progress, reduced, value]);
  const animatedStyle = useAnimatedStyle(() => ({
    transformOrigin: "0% 50%",
    transform: [{ scaleX: Math.max(0, Math.min(1, value.value)) }],
  }));
  return <Animated.View {...props} style={[style, { width: "100%" }, animatedStyle]}>{children}</Animated.View>;
}

/**
 * A lit streak flame flickers from its base: a small stretch and sway, then
 * a rest. Fifteen 4-second cycles (about a minute), like Home's other loops.
 */
export function MotionFlame({ lit, children }: PropsWithChildren<{ lit: boolean }>) {
  const reduced = useReducedMotion();
  const flicker = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    transformOrigin: "50% 100%",
    transform: [
      { scaleY: 1 + flicker.value * 0.09 },
      { scaleX: 1 - flicker.value * 0.04 },
      { rotate: (flicker.value * 3) + "deg" },
    ],
  }));
  useEffect(() => {
    cancelAnimation(flicker);
    flicker.value = 0;
    if (reduced || !lit) return;
    flicker.value = withDelay(900, withRepeat(withSequence(
      withTiming(1, { duration: 260, easing: Easing.inOut(Easing.sin) }),
      withTiming(-0.5, { duration: 320, easing: Easing.inOut(Easing.sin) }),
      withTiming(0.6, { duration: 280, easing: Easing.inOut(Easing.sin) }),
      withTiming(0, { duration: 340, easing: Easing.inOut(Easing.sin) }),
      withDelay(2800, withTiming(0, { duration: 1 })),
    ), 15, false));
    return () => cancelAnimation(flicker);
  }, [lit, reduced, flicker]);
  return <Animated.View testID="home-streak-flame" pointerEvents="none" style={animatedStyle}>{children}</Animated.View>;
}

/** Ambient loops on Home stop after about a minute (5 x ~11.3 s) to let the UI thread idle. */
const SHIMMER_PASSES = 5;

/** Narrow highlight over the Continue CTA; runs rarely and never blocks touch. */
export function MotionShimmer() {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(-42);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  useEffect(() => {
    if (reduced || width <= 0) return;
    x.value = withDelay(1550, withRepeat(withSequence(
      withTiming(width + 42, { duration: 800, easing: Easing.inOut(Easing.quad) }),
      withTiming(-42, { duration: 1 }),
      withDelay(10500, withTiming(-42, { duration: 1 })),
    ), SHIMMER_PASSES, false));
    return () => cancelAnimation(x);
  }, [width, reduced, x]);
  if (reduced) return null;
  return <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}
    onLayout={event => {
      const next = Math.round(event.nativeEvent.layout.width);
      if (next > 0) setWidth(current => current === next ? current : next);
    }}>
    <Animated.View style={[styles.shimmer, animatedStyle]} />
  </View>;
}

const styles = StyleSheet.create({
  iconBox: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  shimmer: { position: "absolute", top: -8, bottom: -8, left: 0,
    width: 35, backgroundColor: "#FFFFFF", opacity: 0.12, transform: [{ skewX: "-16deg" }] },
});
