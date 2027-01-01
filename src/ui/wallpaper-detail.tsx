import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Linking, Platform, StyleSheet, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { Page, Tap, Type, Button } from "./components";
import { WallpaperPreview, type WallpaperItem } from "./wallpaper-preview";
import {
  downloadWallpaperFile,
  prepareWallpaperFile,
  saveNativeWallpaper,
} from "./wallpaper-export";
import { PhotoPermissionError } from "../domain/photo-save";
import { colors as c, fonts as f } from "./theme";

export function WallpaperDetail({ item }: { item: WallpaperItem }) {
  const [clock, setClock] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [preparing, setPreparing] = useState(Platform.OS === "web");
  const [exporting, setExporting] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState(false);
  const [openSettings, setOpenSettings] = useState(false);
  const mounted = useRef(true);
  const focused = useRef(true);
  const exportingRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      return () => {
        focused.current = false;
      };
    }, []),
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const controller = new AbortController();
    let active = true;
    setPreparing(true);
    setError("");
    setNotice("");
    setFile(null);
    setCanShare(false);
    void prepareWallpaperFile(item, controller.signal)
      .then((prepared) => {
        if (!active) return;
        setFile(prepared);
        setCanShare(
          Boolean(
            typeof navigator.share === "function" &&
            typeof navigator.canShare === "function" &&
            navigator.canShare({ files: [prepared] }),
          ),
        );
      })
      .catch(() => {
        if (active)
          setError(
            "Не удалось подготовить файл. Проверьте интернет и попробуйте ещё раз.",
          );
      })
      .finally(() => {
        if (active) setPreparing(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [item, attempt]);

  const save = async (share = false) => {
    if (exportingRef.current || preparing || saved) return;
    exportingRef.current = true;
    setExporting(true);
    setError("");
    setNotice("");
    setOpenSettings(false);
    try {
      if (Platform.OS === "web") {
        if (!file) throw new Error("Wallpaper file not ready");
        if (share) await navigator.share({ files: [file], title: item.title });
        else {
          downloadWallpaperFile(file);
          if (mounted.current)
            setNotice("Файл передан браузеру. Он появится в загрузках.");
        }
      } else {
        const completed = await saveNativeWallpaper(
          item,
          () => mounted.current && focused.current,
        );
        if (completed && mounted.current && focused.current) {
          setSaved(true);
          setNotice("Сохранено в Фото.");
        }
      }
    } catch (failure) {
      const cancelled =
        failure instanceof Error && failure.name === "AbortError";
      if (mounted.current && !cancelled) {
        if (failure instanceof PhotoPermissionError) {
          setError("Чтобы сохранить обои, разрешите добавление фото.");
          setOpenSettings(!failure.canAskAgain);
        } else
          setError("Не удалось сохранить фото. Попробуйте ещё раз.");
      }
    } finally {
      exportingRef.current = false;
      if (mounted.current) setExporting(false);
    }
  };

  return (
    <Page back title={item.title}>
      <WallpaperPreview item={item} clock={clock} />
      <Tap
        label={clock ? "Скрыть часы на обоях" : "Показать часы на обоях"}
        selected={clock}
        onPress={() => setClock((value) => !value)}
        style={s.clockTarget}
      >
        <View style={s.clockToggle}>
          <Type style={s.clockLabel}>Примерить с часами</Type>
          <View style={[s.toggle, clock && s.toggleOn]}>
            <View style={[s.knob, clock && s.knobOn]} />
          </View>
        </View>
      </Tap>
      <Type style={s.meta}>
        {item.width} × {item.height} · JPG · {item.collection}
      </Type>
      <View style={s.actions}>
        <Button
          disabled={saved || preparing || exporting || (Platform.OS === "web" && !file)}
          onPress={() => {
            void save(Platform.OS === "web" && canShare);
          }}
          icon={saved ? "check" : "arrow"}
        >
          {preparing
            ? "Готовим файл…"
            : exporting
              ? Platform.OS === "web" ? "Открываем…" : "Сохраняем…"
              : saved
                ? "Сохранено в Фото"
              : Platform.OS === "web"
                ? canShare ? "Сохранить фото" : "Скачать фото"
                : "Сохранить в Фото"}
        </Button>
      </View>
      {preparing && (
        <View
          style={s.progress}
          accessibilityRole="progressbar"
          accessibilityLabel="Готовим файл обоев"
        >
          <ActivityIndicator size="small" color={c.green} />
          <Type style={s.help}>Загружаем изображение в полном размере.</Type>
        </View>
      )}
      {error !== "" && (
        <View style={s.message}>
          <Type style={s.error}>{error}</Type>
          {openSettings && (
            <Button secondary disabled={exporting} onPress={() => {
              void Linking.openSettings().catch(() => {
                if (mounted.current) setError("Откройте настройки телефона и разрешите добавление фото для Хамилии.");
              });
            }}>
              Открыть настройки
            </Button>
          )}
          <Tap
            label="Повторить подготовку обоев"
            disabled={preparing || exporting}
            onPress={() => {
              if (Platform.OS === "web" && !file)
                setAttempt((value) => value + 1);
              else void save(Platform.OS === "web" && canShare);
            }}
          >
            <View style={s.retryTarget}>
              <Type style={s.retry}>Повторить</Type>
            </View>
          </Tap>
        </View>
      )}
      {notice !== "" && <Type style={s.notice}>{notice}</Type>}
      <Type style={s.help}>
        {clock
          ? "Часы видны только здесь. В скачанном изображении их нет. "
          : ""}
        {Platform.OS === "web"
          ? canShare
            ? "В меню телефона выберите «Сохранить изображение». Браузер не может добавить фото без этого действия."
            : "Файл появится в загрузках браузера. На телефоне откройте его и сохраните изображение."
          : "Обои сохраняются в медиатеку. Установить их можно в настройках телефона."}
      </Type>
    </Page>
  );
}

const s = StyleSheet.create({
  clockTarget: { marginTop: 16, minHeight: 48 },
  clockToggle: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
  },
  clockLabel: { fontFamily: f.medium, fontSize: 15, lineHeight: 23, flex: 1 },
  toggle: {
    width: 44,
    height: 28,
    borderRadius: 14,
    padding: 3,
    backgroundColor: "#D8DEDD",
    justifyContent: "center",
  },
  toggleOn: { backgroundColor: c.green },
  knob: { width: 22, height: 22, borderRadius: 11, backgroundColor: c.white },
  knobOn: { alignSelf: "flex-end" },
  meta: { fontSize: 13, lineHeight: 21, color: c.muted, marginTop: 10 },
  actions: { gap: 10, marginTop: 20, marginBottom: 14 },
  progress: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  help: { fontSize: 13, lineHeight: 22, color: c.muted, flexShrink: 1 },
  message: {
    backgroundColor: c.sage,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  error: { fontSize: 14, lineHeight: 23 },
  retryTarget: {
    minHeight: 44,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  retry: { color: c.green, fontFamily: f.bold, fontSize: 14, lineHeight: 22 },
  notice: { color: c.green, fontSize: 14, lineHeight: 23, marginBottom: 14 },
});
