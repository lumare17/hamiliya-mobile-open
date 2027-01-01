import { useId } from "react";
import { Platform } from "react-native";
import Svg, { Circle, Defs, G, Image, Mask, RadialGradient, Rect, Stop } from "react-native-svg";
import Animated, { useAnimatedProps, type SharedValue } from "react-native-reanimated";
import { GoldSymbol } from "./GoldSymbol";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Reveal the existing alpha pixels, without drawing a second set of contours. */
export function BrandedRevealMark({ size, progress, active }: { size: number; progress: SharedValue<number>; active: boolean }) {
  const id = `revealMark${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const reveal = useAnimatedProps(() => ({
    // The inside edge travels from outside the mark to its centre. At 1 the
    // mask covers the entire viewBox, including the centre and all corners.
    strokeWidth: 424 * Math.min(1, Math.max(0, progress.value)),
  }));
  // Removing the extra mask at rest also removes its offscreen antialias pass.
  // The finished frame is the existing component, not an approximation of it.
  if (!active) return <GoldSymbol size={size} strength={1}/>;
  return <Svg width={size} height={size} viewBox="0 0 417 418" testID="gold-symbol" accessible={false} aria-hidden pointerEvents="none">
    <Defs>
      <Mask id={`${id}Alpha`} x={0} y={0} width={417} height={418} maskUnits="userSpaceOnUse" maskType="alpha">
        <Image href={Platform.OS === "web" ? "/launch-symbol.png" : require("../../assets/images/hamiliya-symbol.png")} width={417} height={418} preserveAspectRatio="xMidYMid meet"/>
      </Mask>
      <Mask id={`${id}Reveal`} x={0} y={0} width={417} height={418} maskUnits="userSpaceOnUse" maskType="alpha">
        <Rect width={417} height={418} fill="white" opacity={0.25}/>
        <AnimatedCircle testID="neuro-reveal-mask" cx={208.5} cy={209} r={210} fill="none" stroke="white" animatedProps={reveal}/>
      </Mask>
      <RadialGradient id={`${id}Gold`} cx="28%" cy="24%" r="82%">
        <Stop offset="0%" stopColor="#FFE9B1"/><Stop offset="42%" stopColor="#E7C577"/><Stop offset="72%" stopColor="#E9C47A"/><Stop offset="100%" stopColor="#D8B66D"/>
      </RadialGradient>
    </Defs>
    <G mask={`url(#${id}Reveal)`}>
      <Rect width={417} height={418} fill="#6F6658" mask={`url(#${id}Alpha)`}/>
      <Rect width={417} height={418} fill={`url(#${id}Gold)`} opacity={1} mask={`url(#${id}Alpha)`}/>
    </G>
  </Svg>;
}
