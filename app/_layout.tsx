import { createElement, useCallback, useEffect, useRef, useState } from "react";
import { View, StyleSheet, Platform } from "react-native";
import { Stack, type ErrorBoundaryProps } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { AppState } from "../src/state";
import { colors as c } from "../src/ui/theme";
import { Type, Button } from "../src/ui/components";
import { useReducedMotion } from "react-native-reanimated";
import { DemoProvider } from "../src/demo/context";
import { ProfileProvider } from "../src/profile";
import { LaunchScreen } from "../src/ui/LaunchScreen";
import { remainingLaunchTime, resolveLaunchStart } from "../src/domain/launch";
import { NavigationShellProvider } from "../src/navigation-shell";
import { AppTabBar } from "../src/ui/AppTabBar";

declare global {
  interface Window {
    __hamiliyaLaunchStartedAt?: number;
  }
}

const launchNow = () =>
  typeof performance === "undefined" ? Date.now() : performance.now();

if (Platform.OS !== "web")
  void SplashScreen.preventAutoHideAsync().catch(() => {});
export default function Layout() {
  const [loaded, error] = useFonts({
    Manrope_400Regular: require("@expo-google-fonts/manrope/400Regular/Manrope_400Regular.ttf"),
    Manrope_500Medium: require("@expo-google-fonts/manrope/500Medium/Manrope_500Medium.ttf"),
    Manrope_600SemiBold: require("@expo-google-fonts/manrope/600SemiBold/Manrope_600SemiBold.ttf"),
    CormorantGaramond_500Medium: require("@expo-google-fonts/cormorant-garamond/500Medium/CormorantGaramond_500Medium.ttf"),
    CormorantGaramond_500Medium_Italic: require("@expo-google-fonts/cormorant-garamond/500Medium_Italic/CormorantGaramond_500Medium_Italic.ttf"),
  });
  const reduced = useReducedMotion();
  const firstLayout = useRef(false);
  const startRef = useRef<number | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [minimumElapsed, setMinimumElapsed] = useState(false);
  const [clientMounted, setClientMounted] = useState(false);
  const [contentLaidOut, setContentLaidOut] = useState(false);
  const fontsReady = Boolean(loaded || error);
  const launchVisible = !minimumElapsed || !fontsReady || !contentLaidOut;
  const beginLaunch = useCallback(() => {
    if (startRef.current !== null) return;
    const now = launchNow();
    const start =
      Platform.OS === "web"
        ? resolveLaunchStart(window.__hamiliyaLaunchStartedAt, now)
        : now;
    if (Platform.OS === "web") window.__hamiliyaLaunchStartedAt = start;
    startRef.current = start;
    setStartedAt(start);
  }, []);
  const onLaunchLayout = useCallback(() => {
    if (firstLayout.current) return;
    firstLayout.current = true;
    beginLaunch();
    if (Platform.OS !== "web") void SplashScreen.hideAsync().catch(() => {});
  }, [beginLaunch]);

  useEffect(() => {
    setClientMounted(true);
    if (Platform.OS === "web") beginLaunch();
  }, [beginLaunch]);
  useEffect(() => {
    if (startedAt === null) return;
    const remaining = remainingLaunchTime(startedAt, launchNow());
    if (remaining === 0) {
      setMinimumElapsed(true);
      return;
    }
    const timer = setTimeout(() => setMinimumElapsed(true), remaining);
    return () => clearTimeout(timer);
  }, [startedAt]);
  useEffect(() => {
    if (Platform.OS === "web" && !launchVisible)
      document.getElementById("hamiliya-launch")?.remove();
  }, [launchVisible]);

  // Prepare the real screen under the cover, so the deadline does not start
  // mounting the whole navigation tree. SSR and the first client render agree.
  const content =
    clientMounted && fontsReady ? (
      <View style={styles.content} onLayout={() => setContentLaidOut(true)}>
        <SafeAreaProvider>
          <AppState>
            <ProfileProvider>
              <DemoProvider>
                <NavigationShellProvider>
                  <StatusBar style="dark" />
                  <View style={styles.navigator}>
                    <Stack
                      screenOptions={{
                        headerShown: false,
                        contentStyle: { backgroundColor: c.paper },
                        animation: reduced ? "fade" : "default",
                      }}
                    >
                      <Stack.Screen name="(tabs)" />
                      <Stack.Screen name="material/[id]" />
                      <Stack.Screen name="atlas" />
                      <Stack.Screen name="symbol/[id]" />
                      <Stack.Screen name="updates" />
                      <Stack.Screen name="about" />
                    </Stack>
                  </View>
                  <AppTabBar />
                </NavigationShellProvider>
              </DemoProvider>
            </ProfileProvider>
          </AppState>
        </SafeAreaProvider>
      </View>
    ) : null;

  return (
    <GestureHandlerRootView style={styles.content}>
      {Platform.OS === "web" ? (
        createElement(
          "div",
          {
            id: "hamiliya-app-content",
            inert: launchVisible,
            "aria-hidden": launchVisible,
            style: { display: "flex", flex: 1, minHeight: 0 },
          },
          content,
        )
      ) : (
        <View
          testID="hamiliya-app-content"
          style={styles.content}
          pointerEvents={launchVisible ? "none" : "auto"}
          accessibilityElementsHidden={launchVisible}
          importantForAccessibility={
            launchVisible ? "no-hide-descendants" : "auto"
          }
        >
          {content}
        </View>
      )}
      {launchVisible && (
        <View
          style={styles.cover}
          // The HTML cover already announces loading before JavaScript starts.
          aria-hidden={Platform.OS === "web"}
          accessibilityElementsHidden={Platform.OS === "web"}
          importantForAccessibility={
            Platform.OS === "web" ? "no-hide-descendants" : "auto"
          }
        >
          <LaunchScreen onLayout={onLaunchLayout} />
        </View>
      )}
    </GestureHandlerRootView>
  );
}
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <View style={[styles.splash, { padding: 28, gap: 24 }]}>
      <Type display style={{ textAlign: "center" }}>
        Не удалось открыть экран
      </Type>
      <Type style={{ textAlign: "center" }}>
        Попробуйте загрузить его ещё раз.
      </Type>
      <Button
        onPress={() => {
          void retry();
        }}
      >
        Повторить
      </Button>
    </View>
  );
}
const styles = StyleSheet.create({
  navigator: { flex: 1, minHeight: 0 },
  content: { flex: 1, backgroundColor: c.paper },
  cover: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 100,
  },
  splash: {
    flex: 1,
    backgroundColor: c.paper,
    alignItems: "center",
    justifyContent: "center",
  },
});
