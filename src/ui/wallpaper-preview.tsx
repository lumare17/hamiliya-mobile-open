import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { useReducedMotion } from "react-native-reanimated";
import { Tap, Type } from "./components";
import { colors as c, fonts as f } from "./theme";
import { wallpapers } from "../content/wallpapers";

export type WallpaperItem = (typeof wallpapers)[number];

export function WallpaperThumbnail({
  item,
  onPress,
}: {
  item: WallpaperItem;
  onPress: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  return (
    <Tap
      testID={`wallpaper-card-${item.id}`}
      label={
        failed
          ? `Повторить загрузку: ${item.title}`
          : `Открыть обои: ${item.title}`
      }
      onPress={
        failed
          ? () => {
              setFailed(false);
              setAttempt((value) => value + 1);
            }
          : onPress
      }
    >
      <View style={s.thumbnail}>
        <Image
          key={attempt}
          source={item.thumbnail}
          contentFit="contain"
          cachePolicy="memory-disk"
          accessibilityLabel={item.title}
          onError={() => setFailed(true)}
          style={StyleSheet.absoluteFill}
        />
        {failed && (
          <View style={s.failure}>
            <Type style={s.failureText}>Не удалось загрузить</Type>
            <Type style={s.retry}>Повторить</Type>
          </View>
        )}
      </View>
      <Type style={s.caption}>{item.title}</Type>
      <Type style={s.collection}>{item.collection}</Type>
    </Tap>
  );
}

export function WallpaperPreview({
  item,
  clock,
}: {
  item: WallpaperItem;
  clock: boolean;
}) {
  const reduced = useReducedMotion();
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const color =
    "clockColor" in item && typeof item.clockColor === "string"
      ? item.clockColor
      : c.ink;
  return (
    <View style={s.preview} testID="wallpaper-preview">
      <Image
        key={attempt}
        source={item.image}
        placeholder={item.thumbnail}
        contentFit="contain"
        placeholderContentFit="contain"
        transition={reduced ? 0 : 140}
        accessibilityLabel={item.title}
        cachePolicy="memory-disk"
        onLoad={() => setState("ready")}
        onError={() => setState("error")}
        style={StyleSheet.absoluteFill}
      />
      {clock && state !== "error" && (
        <View
          style={s.clock}
          pointerEvents="none"
          accessibilityLabel="Пример часов на экране: 9:41"
        >
          <Type style={[s.clockTime, { color }]}>9:41</Type>
        </View>
      )}
      {state === "loading" && (
        <View
          style={s.loading}
          accessibilityRole="progressbar"
          accessibilityLabel="Загружаем обои"
        >
          <ActivityIndicator color={c.ink} />
        </View>
      )}
      {state === "error" && (
        <View style={s.failure}>
          <Type style={s.failureText}>Изображение не загрузилось</Type>
          <Tap
            label="Повторить загрузку обоев"
            onPress={() => {
              setState("loading");
              setAttempt((value) => value + 1);
            }}
          >
            <View style={s.retryTarget}>
              <Type style={s.retry}>Повторить</Type>
            </View>
          </Tap>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  thumbnail: {
    width: "100%",
    aspectRatio: 9 / 16,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: c.sage,
  },
  caption: { fontFamily: f.bold, fontSize: 15, lineHeight: 23, marginTop: 10 },
  collection: { fontSize: 12, lineHeight: 20, color: c.muted, marginTop: 2 },
  preview: {
    width: "100%",
    maxWidth: 280,
    alignSelf: "center",
    aspectRatio: 9 / 16,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: c.sage,
  },
  clock: {
    position: "absolute",
    top: "14%",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  clockTime: {
    fontFamily: f.medium,
    fontSize: 68,
    lineHeight: 84,
    letterSpacing: -3,
    textShadowColor: "rgba(255,255,255,0.12)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  loading: {
    position: "absolute",
    right: 12,
    bottom: 12,
    borderRadius: 20,
    padding: 9,
    backgroundColor: "rgba(247,247,244,0.88)",
  },
  failure: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
    padding: 15,
    backgroundColor: c.sage,
    gap: 8,
  },
  failureText: { fontSize: 14, lineHeight: 22, textAlign: "center" },
  retry: {
    fontFamily: f.bold,
    color: c.green,
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
  },
  retryTarget: {
    minHeight: 44,
    minWidth: 100,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
});
