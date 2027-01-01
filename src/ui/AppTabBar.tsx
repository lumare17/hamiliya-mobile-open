import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, View, StyleSheet, useWindowDimensions } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { router, useSegments, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Type, Tap, type IconName } from "./components";
import { NeuroTabButton } from "./NeuroTabButton";
import { DrawTabIcon } from "./DrawTabIcon";
import { colors as c, fonts as f } from "./theme";
import { useAppState } from "../state";
import { useShellNavigation } from "../navigation-shell";

const tabs: { name: string; title: string; icon: IconName; href: Href }[] = [
  { name: "index", title: "Главная", icon: "home", href: "/(tabs)" },
  {
    name: "knowledge",
    title: "Знания",
    icon: "book",
    href: "/(tabs)/knowledge",
  },
  {
    name: "neuro",
    title: "Нейрохамилия",
    icon: "spark",
    href: "/(tabs)/neuro",
  },
  {
    name: "projects",
    title: "Проекты",
    icon: "grid",
    href: "/(tabs)/projects",
  },
  { name: "me", title: "Профиль", icon: "user", href: "/(tabs)/me" },
];

export function AppTabBar() {
  const { fontScale, width } = useWindowDimensions();
  const [largeLabels, setLargeLabels] = useState(false);
  const expanded = largeLabels || fontScale > 1.4;
  useEffect(() => setLargeLabels(false), [fontScale, width]);
  const initialReduced = useReducedMotion();
  const [reduced, setReduced] = useState(initialReduced);
  const [replays, setReplays] = useState<Record<string, number>>({});
  useEffect(() => {
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => subscription.remove();
  }, []);
  const insets = useSafeAreaInsets();
  const segments = useSegments() as string[];
  const inTabs = segments[0] === "(tabs)";
  const current = inTabs ? segments[1] || "index" : undefined;
  const lastTab = useRef<string | undefined>(undefined);
  if (current) lastTab.current = current;
  const route = segments[0] || "index";
  const fallback = ["profile", "access"].includes(route)
    ? "me"
    : ["chat", "sacred-atlas", "service"].includes(route)
      ? "neuro"
      : ["project", "music", "wallpapers", "wallpaper"].includes(route)
        ? "projects"
        : "knowledge";
  const selectedTab = current || lastTab.current || fallback;
  const requestNavigation = useShellNavigation();
  const { feedback } = useAppState();
  return (
    <View
      testID="app-tab-bar"
      style={[s.outer, { paddingBottom: Math.max(insets.bottom, 10) }]}
    >
      <View style={[s.bar, expanded && s.expandedBar]}>
        {tabs.map((tab) => {
          const selected = selectedTab === tab.name;
          const onPress = () => {
            const draw = () => setReplays(counts => ({ ...counts, [tab.name]: (counts[tab.name] ?? 0) + 1 }));
            if (inTabs && selected) { draw(); feedback(); return; }
            requestNavigation(() => {
              draw();
              feedback();
              // Remove internal stack pages instead of piling them behind peer tabs.
              if (inTabs) router.navigate(tab.href);
              else router.dismissTo(tab.href);
            });
          };
          if (tab.name === "neuro")
            return (
              <NeuroTabButton
                key={tab.name}
                selected={selected}
                replay={replays[tab.name] ?? 0}
                reduced={reduced}
                expanded={expanded}
                onLabelLayout={height => {
                  if (height > 32) setLargeLabels(true);
                  else if (height <= 16.1) setLargeLabels(false);
                }}
                onPress={onPress}
              />
            );
          return (
            <Tap
              key={tab.name}
              label={tab.title}
              selected={selected}
              onPress={onPress}
              style={expanded ? s.expandedTarget : s.target}
            >
              <View style={s.item}>
                <DrawTabIcon
                  name={tab.icon as "home" | "book" | "grid" | "user"}
                  replay={replays[tab.name] ?? 0}
                  reduced={reduced}
                  size={22}
                  color={selected ? c.green : c.muted}
                />
                <Type
                  style={{
                    maxWidth: "100%",
                    textAlign: "center",
                    fontSize: 11,
                    lineHeight: 16,
                    marginTop: 6,
                    color: selected ? c.green : c.muted,
                    fontFamily: selected ? f.bold : f.medium,
                  }}
                >
                  {tab.title}
                </Type>
                {selected && <View style={s.dot} />}
              </View>
            </Tap>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  outer: {
    backgroundColor: c.white,
    borderTopWidth: 1,
    borderColor: c.line,
    paddingTop: 7,
  },
  bar: {
    flexDirection: "row",
    maxWidth: 560,
    width: "100%",
    alignSelf: "center",
    alignItems: "flex-end",
    paddingHorizontal: 10,
  },
  target: { flex: 1, minWidth: 0 },
  expandedBar: { flexWrap: "wrap", justifyContent: "center", rowGap: 20 },
  expandedTarget: { flexGrow: 0, flexShrink: 0, flexBasis: "33.333%", minWidth: 44 },
  item: {
    minHeight: 64,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 8,
  },
  dot: {
    position: "absolute",
    bottom: 1,
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: c.green,
  },
});
