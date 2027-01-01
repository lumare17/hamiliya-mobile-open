import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { cubicBezier, useReducedMotion } from "react-native-reanimated";
import { Icon, Type } from "./components";
import { colors as c, fonts as f } from "./theme";

export function AccessPlanGroup({
  title,
  preview,
  children,
  initiallyOpen = false,
  testID,
}: {
  title: string;
  preview: string;
  children: ReactNode;
  initiallyOpen?: boolean;
  testID: string;
}) {
  const [expanded, setExpanded] = useState(initiallyOpen);
  const reduced = useReducedMotion();
  return (
    <View style={s.group}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ expanded }}
        aria-expanded={expanded}
        testID={testID}
        onPress={() => setExpanded((value) => !value)}
        style={({ pressed }) => [s.summary, pressed && { opacity: 0.6 }]}
      >
        <View style={{ flex: 1 }}>
          <Type style={s.title}>{title}</Type>
          <Type style={s.preview}>{preview}</Type>
        </View>
        <Animated.View
          style={{
            transform: [{ rotate: expanded ? "-90deg" : "90deg" }],
            transitionProperty: "transform",
            transitionDuration: reduced ? "0ms" : "150ms",
            transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1),
          }}
        >
          <Icon name="chevron" size={17} color={c.muted} />
        </Animated.View>
      </Pressable>
      {expanded && <View style={s.content}>{children}</View>}
    </View>
  );
}

const s = StyleSheet.create({
  group: { borderTopWidth: 1, borderColor: c.line },
  summary: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
  },
  title: { fontFamily: f.bold, fontSize: 15, lineHeight: 23 },
  preview: { color: c.muted, fontSize: 12, lineHeight: 19, marginTop: 2 },
  content: { paddingBottom: 15 },
});
