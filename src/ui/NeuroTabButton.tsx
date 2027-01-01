import { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, { cubicBezier, useReducedMotion } from "react-native-reanimated";
import { Type } from "./components";
import { colors as c, fonts as f } from "./theme";
import { DrawTabIcon } from "./DrawTabIcon";

export function NeuroTabButton({
  selected,
  onPress,
  replay = 0,
  reduced: reducedOverride,
  expanded = false,
  onLabelLayout,
}: {
  selected: boolean;
  onPress: () => void;
  replay?: number;
  reduced?: boolean;
  expanded?: boolean;
  onLabelLayout?: (height: number) => void;
}) {
  const systemReduced = useReducedMotion();
  const reduced = reducedOverride ?? systemReduced;
  const [pressed, setPressed] = useState(false);
  const [keyboardPressed, setKeyboardPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Нейрохамилия"
      aria-pressed={selected}
      accessibilityState={{ selected }}
      testID="neuro-tab"
      hitSlop={2}
      pressRetentionOffset={16}
      onPressIn={(event) => {
        setKeyboardPressed(Platform.OS === "web" && "key" in event.nativeEvent);
        setPressed(true);
      }}
      onPressOut={() => setPressed(false)}
      onPress={onPress}
      style={[s.target, expanded && s.expandedTarget]}
    >
      <Animated.View
        style={[
          s.item,
          {
            transform: [
              { scale: pressed && !reduced && !keyboardPressed ? 0.975 : 1 },
            ],
            transitionProperty: "transform",
            transitionDuration: "120ms",
            transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1),
          },
        ]}
      >
        <View testID="neuro-tab-medallion" style={s.medallion}>
          <LinearGradient
            colors={
              selected
                ? [c.neuroLavender, c.neuroInk]
                : ["#B5A8D4", c.neuroLavender]
            }
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={s.background}
          />
          <Animated.View
            testID="neuro-tab-press"
            pointerEvents="none"
            style={[
              s.background,
              {
                backgroundColor: c.neuroInk,
                opacity: pressed ? 0.1 : 0,
                transitionProperty: "opacity",
                transitionDuration: reduced || keyboardPressed ? "0ms" : "80ms",
                transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1),
              },
            ]}
          />
          <View pointerEvents="none" style={s.ring} />
          <View pointerEvents="none" style={s.symbol}>
            <DrawTabIcon name="neuro" replay={replay} reduced={reduced} size={46} color="#E7C577" />
          </View>
        </View>
        <Type onLayout={event => onLabelLayout?.(event.nativeEvent.layout.height)} style={s.label}>Нейрохамилия</Type>
      </Animated.View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  target: { flex: 1.5, minWidth: 44, minHeight: 64 },
  expandedTarget: { flexGrow: 0, flexShrink: 0, flexBasis: "33.333%", minWidth: 44 },
  item: {
    minHeight: 64,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 8,
  },
  medallion: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: c.neuroLavender,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -20,
    overflow: "hidden",
    boxShadow: "0 3px 12px rgba(132, 121, 179, 0.25)",
  },
  background: { position: "absolute", inset: 0, borderRadius: 27 },
  ring: {
    position: "absolute",
    top: 2,
    right: 2,
    bottom: 2,
    left: 2,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.55)",
  },
  symbol: { width: 46, height: 46, zIndex: 1 },
  label: {
    maxWidth: "100%",
    textAlign: "center",
    fontSize: 10,
    lineHeight: 16,
    marginTop: 4,
    color: c.neuroInk,
    fontFamily: f.bold,
  },
});
