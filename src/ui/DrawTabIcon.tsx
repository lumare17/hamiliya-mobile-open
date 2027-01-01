import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import Animated, { cancelAnimation, Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { BrandedRevealMark } from "./BrandedRevealMark";
import { tabIconPaths } from "./tab-icon-paths";

const AnimatedPath = Animated.createAnimatedComponent(Path);
type TabIcon = keyof typeof tabIconPaths;
type LineIcon = Exclude<TabIcon, "neuro">;

const durations: Record<TabIcon, number> = {
  home: 640,
  book: 700,
  grid: 680,
  user: 660,
  neuro: 700,
};
const easeOut = Easing.bezierFn(0.23, 1, 0.32, 1);

function phase(value: number, start: number, end: number) {
  "worklet";
  return Math.min(1, Math.max(0, (value - start) / (end - start)));
}

function drawWindow(name: LineIcon, index: number): [number, number] {
  switch (name) {
    case "home":
      // The original continuous contour starts with the roof, then the walls.
      return [0, 0.94];
    case "book":
      // Establish the spine, then unfold the page contour around it.
      return index === 1 ? [0, 0.24] : [0.12, 0.96];
    case "user":
      // The source stores shoulders before the head; reverse the drawing order.
      return index === 1 ? [0, 0.32] : [0.34, 0.96];
    case "grid": {
      // Clockwise assembly: top-left, top-right, bottom-right, bottom-left.
      const order = [0, 1, 3, 2].indexOf(index);
      const start = order * 0.16;
      return [start, start + 0.48];
    }
  }
}

function Line({ d, length, progress, index, name, color }: { d: string; length: number; progress: SharedValue<number>; index: number; name: LineIcon; color: string }) {
  const [start, end] = drawWindow(name, index);
  const animatedProps = useAnimatedProps(() => {
    const draw = phase(progress.value, start, end);
    return {
      strokeDashoffset: length * (1 - draw),
      opacity: 1,
    };
  });
  return <AnimatedPath d={d} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[length, length]} animatedProps={animatedProps}/>;
}

/** A tap draws the real icon contours; no page motion or looping decoration. */
export function DrawTabIcon({ name, replay, reduced, size = 22, color }: { name: TabIcon; replay: number; reduced: boolean; size?: number; color: string }) {
  const progress = useSharedValue(1);
  const [completedReplay, setCompletedReplay] = useState(0);
  const handledNeuroReplay = useRef(0);
  const latestReplay = useRef(replay);
  latestReplay.current = replay;
  const finishNeuro = useCallback((token: number) => {
    if (latestReplay.current === token) setCompletedReplay(token);
  }, []);
  useEffect(() => {
    cancelAnimation(progress);
    if (name === "neuro") {
      if (!replay || reduced) {
        handledNeuroReplay.current = replay;
        setCompletedReplay(replay);
        progress.value = 1;
        return;
      }
      if (handledNeuroReplay.current === replay) { progress.value = 1; return; }
      handledNeuroReplay.current = replay;
    }
    if (!replay || reduced) { progress.value = 1; return; }
    progress.value = 0;
    // A linear clock keeps the later stages readable instead of compressing
    // most of the drawing into the first frames of a global ease-out curve.
    progress.value = withTiming(1, { duration: durations[name], easing: Easing.linear, reduceMotion: ReduceMotion.System }, finished => {
      if (finished && name === "neuro") scheduleOnRN(finishNeuro, replay);
    });
    return () => cancelAnimation(progress);
  }, [name, replay, reduced, progress, finishNeuro]);
  const movement = useAnimatedStyle(() => {
    if (name === "home") {
      return { transform: [{ translateY: 1.25 * (1 - easeOut(phase(progress.value, 0, 0.9))) }] };
    }
    if (name === "book") {
      return { transform: [{ scaleX: 0.92 + 0.08 * easeOut(phase(progress.value, 0.1, 0.94)) }] };
    }
    return {};
  });
  if (name === "neuro") {
    return <View testID="tab-icon-neuro" style={{ width: size, height: size }} pointerEvents="none">
      <View testID="tab-icon-motion-neuro" style={StyleSheet.absoluteFill}><BrandedRevealMark size={size} progress={progress} active={!reduced && replay > 0 && completedReplay !== replay}/></View>
    </View>;
  }
  const paths = tabIconPaths[name];
  return <View testID={`tab-icon-${name}`} style={{ width: size, height: size }} pointerEvents="none">
    <Animated.View testID={`tab-icon-motion-${name}`} style={[StyleSheet.absoluteFill, movement]}>
      <Svg accessible={false} aria-hidden style={StyleSheet.absoluteFill} width={size} height={size} viewBox="0 0 24 24">
      {paths.map((path, index) => <Line key={index} d={path.d} length={path.length} progress={progress} index={index} name={name} color={color}/>)}
      </Svg>
    </Animated.View>
  </View>;
}
