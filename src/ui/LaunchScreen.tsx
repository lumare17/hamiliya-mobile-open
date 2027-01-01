import { StyleSheet, Text, View } from "react-native";
import { useEffect, useState } from "react";
import Animated, { cubicBezier, useReducedMotion } from "react-native-reanimated";
import { colors as c } from "./theme";
import { GoldSymbol } from "./GoldSymbol";
import { LAUNCH_DURATION_MS } from "../domain/launch";

// The root controls the launch interval.
export function LaunchScreen({ onLayout }: { onLayout?: () => void }) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <View
      style={s.screen}
      onLayout={onLayout}
      accessibilityLabel="Загрузка приложения Хамилия"
      accessibilityRole="progressbar"
    >
      <View style={s.symbol}>
        <GoldSymbol size={112} />
        <Animated.View
          testID="launch-mark-light"
          pointerEvents="none"
          style={[
            s.light,
            mounted && !reduced
              ? {
                  animationName: {
                    "0%": { opacity: 0 },
                    "45%": { opacity: 1 },
                    "100%": { opacity: 0 },
                  },
                  animationDuration: LAUNCH_DURATION_MS,
                  animationTimingFunction: cubicBezier(0.77, 0, 0.175, 1),
                  animationIterationCount: 1,
                  animationFillMode: "both",
                }
              : { opacity: 0 },
          ]}
        >
          <GoldSymbol size={112} light />
        </Animated.View>
      </View>
      <Text style={s.wordmark}>HAMILIYA OPEN</Text>
    </View>
  );
}
const s = StyleSheet.create({
  screen: {
    flex: 1,
    minHeight: "100%",
    backgroundColor: c.paper,
    alignItems: "center",
    justifyContent: "center",
  },
  symbol: {
    width: 160,
    height: 160,
    alignItems: "center",
    justifyContent: "center",
  },
  light: { position: "absolute", width: 112, height: 112, opacity: 0 },
  wordmark: { marginTop: 27, color: c.ink, fontSize: 21, letterSpacing: 5 },
});
