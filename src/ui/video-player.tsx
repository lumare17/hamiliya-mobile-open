import { createElement, useEffect, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import * as Application from "expo-application";
import { WebView } from "react-native-webview";
import { Tap, Type } from "./components";
import { colors as c, fonts as f } from "./theme";

export type VideoPlayerProps = {
  videoId: string;
  title: string;
  caption?: string;
};

/** Official YouTube player; no autoplay, copied media or external fallback. */
export function VideoPlayer({ videoId, title, caption }: VideoPlayerProps) {
  const [origin, setOrigin] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<"loading" | "loaded" | "slow" | "error">(
    "loading",
  );
  const valid = /^[A-Za-z0-9_-]{11}$/.test(videoId);
  useEffect(() => {
    setStatus("loading");
    if (Platform.OS === "web") {
      // Read only after mount so server and initial browser markup agree.
      setOrigin(window.location.origin);
    } else if (Application.applicationId) {
      // YouTube requires the installed application's actual identifier as Referer.
      // https://developers.google.com/youtube/terms/required-minimum-functionality
      setOrigin(`https://${Application.applicationId.toLowerCase()}`);
    } else {
      setStatus("error");
    }
    const timer = setTimeout(
      () => setStatus((value) => (value === "loading" ? "slow" : value)),
      15000,
    );
    return () => clearTimeout(timer);
  }, [videoId, attempt]);
  const src = origin
    ? `https://www.youtube.com/embed/${videoId}?rel=0&playsinline=1&origin=${encodeURIComponent(origin)}`
    : undefined;
  const reload = () => setAttempt((value) => value + 1);
  if (!valid)
    return (
      <View accessibilityRole="alert" style={s.notice}>
        <Type>Видео не найдено.</Type>
      </View>
    );
  return (
    <View>
      <View style={s.frame}>
        {!src ? (
          <View style={s.placeholder}>
            <Type style={s.loading}>Загружаем плеер…</Type>
          </View>
        ) : Platform.OS === "web" ? (
          createElement("iframe", {
            key: `${videoId}-${attempt}`,
            src,
            title,
            allow: "encrypted-media; picture-in-picture; fullscreen",
            allowFullScreen: true,
            referrerPolicy: "strict-origin-when-cross-origin",
            sandbox: "allow-scripts allow-same-origin allow-presentation",
            style: {
              width: "100%",
              height: "100%",
              minHeight: 200,
              border: 0,
              display: "block",
            },
            onLoad: () => setStatus("loaded"),
            onError: () => setStatus("error"),
          })
        ) : (
          <WebView
            key={`${videoId}-${attempt}`}
            source={{ uri: src, headers: { Referer: `${origin}/` } }}
            style={s.native}
            originWhitelist={["*"]}
            allowsInlineMediaPlayback
            allowsFullscreenVideo
            mediaPlaybackRequiresUserAction
            setSupportMultipleWindows={false}
            onOpenWindow={(): void => undefined}
            onShouldStartLoadWithRequest={(request) => {
              if (request.url === "about:blank") return true;
              try {
                const url = new URL(request.url);
                return (
                  url.protocol === "https:" &&
                  url.hostname === "www.youtube.com" &&
                  url.pathname === `/embed/${videoId}`
                );
              } catch {
                return false;
              }
            }}
            onLoad={() => setStatus("loaded")}
            onError={() => setStatus("error")}
            onHttpError={(event) => {
              if (
                event.nativeEvent.url.startsWith(
                  `https://www.youtube.com/embed/${videoId}`,
                )
              )
                setStatus("error");
            }}
          />
        )}
      </View>
      {(status === "slow" || status === "error") && (
        <View accessibilityRole="alert" style={s.notice}>
          <Type style={s.noticeText}>
            {status === "error"
              ? "Не удалось загрузить YouTube. Проверьте подключение и повторите загрузку."
              : "Плеер загружается дольше обычного. Можно повторить загрузку."}
          </Type>
        </View>
      )}
      <View style={s.footer}>
        <Type style={s.caption}>
          {caption ?? "YouTube · воспроизведение внутри приложения"}
        </Type>
        <Tap label="Перезагрузить видео" onPress={reload}>
          <View style={s.retry}>
            <Type style={s.retryText}>Перезагрузить видео</Type>
          </View>
        </Tap>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  frame: {
    width: "100%",
    aspectRatio: 16 / 9,
    minHeight: 200,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#18282D",
  },
  placeholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  loading: { fontSize: 14, lineHeight: 23, color: c.white },
  native: { flex: 1, backgroundColor: "#18282D" },
  footer: { marginTop: 10 },
  caption: { fontSize: 12, lineHeight: 20, color: c.muted },
  retry: {
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
    paddingRight: 16,
  },
  retryText: {
    fontSize: 13,
    lineHeight: 21,
    color: c.green,
    fontFamily: f.medium,
  },
  notice: {
    marginTop: 12,
    backgroundColor: c.sand,
    borderRadius: 8,
    padding: 14,
  },
  noticeText: { fontSize: 14, lineHeight: 23 },
});
