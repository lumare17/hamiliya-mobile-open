import { useEffect, useRef, useState, type ElementRef } from "react";
import { View, ScrollView, Pressable, StyleSheet } from "react-native";
import { Image } from "expo-image";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useLocalSearchParams } from "expo-router";
import { Page, Type, Tap, Icon, Button, Empty } from "../src/ui/components";
import { colors as c, fonts as f } from "../src/ui/theme";
import { materials } from "../src/content/catalog";
import { bookExcerpts } from "../src/content/book-reading";
import {
  initialReaderPosition,
  parseReaderPosition,
  type ReaderPosition,
} from "../src/domain/reader-position";

export default function Reader() {
  const { book = "game" } = useLocalSearchParams<{ book?: string }>();
  return <BookReader key={book} book={book} />;
}
function BookReader({ book }: { book: string }) {
  const item = materials.find(
    (entry) => entry.id === book && entry.kind === "Книги",
  );
  const document = bookExcerpts[book];
  const pages = document?.pages ?? [];
  const [position, setPosition] = useState<ReaderPosition>({
    ...initialReaderPosition,
  });
  const { page, bookmark, size, night, zoom } = position;
  const [toc, setToc] = useState(false);
  const [notice, setNotice] = useState("");
  const [positionReady, setPositionReady] = useState(false);
  const [positionFailed, setPositionFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [imageAttempt, setImageAttempt] = useState(0);
  const [imageStatus, setImageStatus] = useState<
    "loading" | "loaded" | "error"
  >("loading");
  const [sheetWidth, setSheetWidth] = useState(280);
  const writes = useRef(Promise.resolve());
  const pictureScroll = useRef<ElementRef<typeof ScrollView>>(null);
  // A different edition has different pagination. Legacy demo.reader.* data and
  // all existing library entitlements stay untouched.
  const storageKey = document ? `hamiliya.reader.${book}.${document.id}` : null;
  useEffect(() => {
    let alive = true;
    setPosition({ ...initialReaderPosition });
    setNotice("");
    setToc(false);
    setPositionReady(false);
    setPositionFailed(false);
    setSaveFailed(false);
    if (!storageKey || !pages.length) return;
    void AsyncStorage.getItem(storageKey)
      .then((raw) => {
        const restored = parseReaderPosition(raw, pages.length);
        if (alive) {
          setPosition(restored);
          setPositionReady(true);
        }
      })
      .catch(() => {
        if (alive) setPositionFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [storageKey, pages.length, reload]);
  useEffect(() => {
    pictureScroll.current?.scrollTo({ x: 0, animated: false });
  }, [page, imageAttempt]);
  const persist = (next: ReaderPosition) => {
    if (!positionReady || !storageKey) return;
    writes.current = writes.current
      .then(() => AsyncStorage.setItem(storageKey, JSON.stringify(next)))
      .then(() => setSaveFailed(false))
      .catch(() => setSaveFailed(true));
  };
  const change = (patch: Partial<ReaderPosition>, message = "") => {
    if (!positionReady && !positionFailed) return;
    const next = { ...position, ...patch };
    setPosition(next);
    if (message) setNotice(message);
    persist(next);
  };
  const turn = (next: number) => {
    if (next < 0 || next >= pages.length) return;
    setToc(false);
    if (next === page) return;
    setImageStatus("loading");
    setNotice("");
    change({ page: next });
  };
  const mark = () => {
    const next = bookmark === page ? null : page;
    change(
      { bookmark: next },
      positionFailed
        ? "Закладка изменена только в этом сеансе."
        : next === null
          ? "Закладка удалена"
          : "Закладка поставлена",
    );
  };
  const ready = positionReady || positionFailed;
  const current = pages[page];
  if (!item)
    return (
      <Page back>
        <Empty
          title="Книга не найдена"
          text="Выберите книгу в библиотеке."
          action="К книгам"
          onPress={() =>
            router.replace({
              pathname: "/library",
            })
          }
        />
      </Page>
    );
  if (!document || !current)
    return (
      <Page back title={item.title}>
        <Empty
          title="Нет отрывка для чтения"
          text="В этой версии приложения доступно только описание книги."
          action="О книге"
          onPress={() =>
            router.replace({
              pathname: "/material/[id]",
              params: { id: item.id },
            })
          }
        />
      </Page>
    );
  const navigation = (
    <View style={s.navigation}>
      <Tap
        label="Предыдущая страница"
        disabled={!ready || page === 0}
        onPress={() => turn(page - 1)}
      >
        <View style={s.tool}>
          <Icon name="back" />
        </View>
      </Tap>
      <Type style={s.pageNumber}>
        {page + 1} из {pages.length}
      </Type>
      <Tap
        label="Следующая страница"
        disabled={!ready || page === pages.length - 1}
        onPress={() => turn(page + 1)}
      >
        <View style={s.tool}>
          <Icon name="arrow" />
        </View>
      </Tap>
    </View>
  );
  return (
    <Page back title={item.title}>
      <Type style={s.source}>{document.sourceLabel}</Type>
      {positionFailed && (
        <View accessibilityRole="alert" style={s.readError}>
          <Type style={s.readErrorTitle}>
            Не удалось загрузить место чтения
          </Type>
          <Type style={s.readErrorText}>
            Позиция и закладки сохранятся только в этом сеансе. Прежние данные
            на устройстве не изменены.
          </Type>
          <View style={{ marginTop: 12 }}>
            <Button secondary onPress={() => setReload((value) => value + 1)}>
              Повторить загрузку
            </Button>
          </View>
        </View>
      )}
      <View style={s.tools}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Страницы отрывка"
          accessibilityState={{ expanded: toc }}
          aria-expanded={toc}
          onPress={() => setToc(!toc)}
          style={({ pressed }) => [
            s.contentsButton,
            { opacity: pressed ? 0.76 : 1 },
          ]}
        >
          <Icon name="book" size={20} />
          <Type style={s.toolLabel}>Страницы</Type>
        </Pressable>
        <Tap
          label={night ? "Выключить вечерний режим" : "Включить вечерний режим"}
          selected={night}
          disabled={!ready}
          onPress={() => change({ night: !night })}
        >
          <View style={s.tool}>
            <Icon name="moon" color={night ? c.green : c.muted} />
          </View>
        </Tap>
        <Tap
          label={bookmark === page ? "Удалить закладку" : "Поставить закладку"}
          selected={bookmark === page}
          disabled={!ready}
          onPress={mark}
        >
          <View style={s.tool}>
            <Icon name="bookmark" filled={bookmark === page} />
          </View>
        </Tap>
      </View>
      {toc && (
        <View style={s.toc}>
          {bookmark !== null && (
            <Tap
              label={`К закладке: страница ${bookmark + 1}`}
              disabled={!ready}
              onPress={() => turn(bookmark)}
            >
              <View style={s.bookmarkRow}>
                <Icon name="bookmark" filled color={c.green} size={20} />
                <Type style={s.bookmarkText}>К закладке · {bookmark + 1}</Type>
              </View>
            </Tap>
          )}
          <View style={s.pageGrid}>
            {pages.map((entry, index) => (
              <Tap
                key={entry.title}
                label={entry.title}
                selected={page === index}
                disabled={!ready}
                onPress={() => turn(index)}
              >
                <View
                  style={[
                    s.pageChoice,
                    page === index && { backgroundColor: c.green },
                  ]}
                >
                  <Type
                    style={[
                      s.pageChoiceText,
                      page === index && { color: c.white },
                    ]}
                  >
                    {index + 1}
                  </Type>
                </View>
              </Tap>
            ))}
          </View>
        </View>
      )}
      <View style={s.scaleRow}>
        <Type style={s.scaleLabel}>
          {current.image ? "Масштаб" : "Размер текста"}
        </Type>
        <View style={s.scaleControls}>
          <Tap
            label={current.image ? "Уменьшить масштаб" : "Уменьшить шрифт"}
            disabled={!ready || (current.image ? zoom === 1 : size === 16)}
            onPress={() =>
              change(
                current.image
                  ? { zoom: Math.max(1, zoom - 0.25) }
                  : { size: Math.max(16, size - 2) },
              )
            }
          >
            <View style={s.tool}>
              <Type style={s.scaleText}>А−</Type>
            </View>
          </Tap>
          <Type style={s.scaleValue}>
            {current.image ? `${zoom * 100}%` : size}
          </Type>
          <Tap
            label={current.image ? "Увеличить масштаб" : "Увеличить шрифт"}
            disabled={!ready || (current.image ? zoom === 2 : size === 28)}
            onPress={() =>
              change(
                current.image
                  ? { zoom: Math.min(2, zoom + 0.25) }
                  : { size: Math.min(28, size + 2) },
              )
            }
          >
            <View style={s.tool}>
              <Type style={s.scaleText}>А+</Type>
            </View>
          </Tap>
        </View>
      </View>
      {navigation}
      <View
        style={[s.sheet, night && { backgroundColor: c.ink }]}
        onLayout={(event) =>
          setSheetWidth(Math.max(1, event.nativeEvent.layout.width))
        }
      >
        {current.image ? (
          <>
            <ScrollView
              ref={pictureScroll}
              horizontal
              showsHorizontalScrollIndicator={zoom > 1}
              style={{ width: "100%" }}
            >
              <Image
                key={`${page}-${imageAttempt}`}
                source={{ uri: current.image }}
                accessibilityLabel={`${item.title}, ${current.title.toLowerCase()}, скан страницы АСТ`}
                contentFit="contain"
                style={{
                  width: sheetWidth * zoom,
                  height: (sheetWidth * zoom * 1241) / 768,
                }}
                onLoad={() => setImageStatus("loaded")}
                onError={() => setImageStatus("error")}
              />
            </ScrollView>
            {night && (
              <View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, s.nightVeil]}
              />
            )}
            {imageStatus === "loading" && (
              <View accessibilityRole="progressbar" style={s.imageStatus}>
                <Type style={s.caption}>Загружаем страницу…</Type>
              </View>
            )}
            {imageStatus === "error" && (
              <View accessibilityRole="alert" style={s.imageStatus}>
                <Type style={s.caption}>
                  Не удалось загрузить страницу. Проверьте подключение.
                </Type>
                <View style={{ marginTop: 12 }}>
                  <Button
                    secondary
                    onPress={() => {
                      setImageStatus("loading");
                      setImageAttempt((value) => value + 1);
                    }}
                  >
                    Повторить загрузку
                  </Button>
                </View>
              </View>
            )}
          </>
        ) : (
          <View style={s.textPage}>
            <Type
              accessibilityRole="header"
              style={[s.chapter, night && { color: c.white }]}
            >
              {current.title}
            </Type>
            {(current.paragraphs ?? []).map((paragraph, index) => (
              <Type
                key={index}
                selectable
                style={{
                  fontFamily: f.quote,
                  fontSize: size + 3,
                  lineHeight: size * 1.6,
                  color: night ? c.white : c.ink,
                  marginBottom: 24,
                }}
              >
                {paragraph}
              </Type>
            ))}
          </View>
        )}
      </View>
      {navigation}
      {notice && (
        <View accessibilityLiveRegion="polite">
          <Type style={s.notice}>{notice}</Type>
        </View>
      )}
      {saveFailed && (
        <View accessibilityRole="alert" style={s.readError}>
          <Type style={s.readErrorText}>
            Не удалось сохранить изменения. Они доступны в этом сеансе.
          </Type>
          <View style={{ marginTop: 12 }}>
            <Button secondary onPress={() => persist(position)}>
              Сохранить изменения
            </Button>
          </View>
        </View>
      )}
      <Type style={s.caption}>
        {current.image
          ? "Издательский отрывок представлен сканами страниц. При увеличении страницу можно прокручивать в сторону."
          : ""}
      </Type>
      <View style={s.about}>
        <Button
          secondary
          onPress={() =>
            router.push({ pathname: "/material/[id]", params: { id: item.id } })
          }
        >
          О книге
        </Button>
      </View>
    </Page>
  );
}
const s = StyleSheet.create({
  source: { fontSize: 14, lineHeight: 23, color: c.muted, marginBottom: 20 },
  tools: { flexDirection: "row", alignItems: "center", gap: 8 },
  contentsButton: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: c.sage,
  },
  toolLabel: { fontSize: 14, lineHeight: 23, fontFamily: f.medium },
  tool: {
    minWidth: 48,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: c.sage,
  },
  scaleRow: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  scaleLabel: { fontSize: 14, lineHeight: 23, color: c.muted },
  scaleControls: { flexDirection: "row", alignItems: "center", gap: 8 },
  scaleText: { fontSize: 17, fontFamily: f.medium },
  scaleValue: {
    fontSize: 13,
    lineHeight: 22,
    color: c.muted,
    minWidth: 44,
    textAlign: "center",
  },
  navigation: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: 16,
  },
  pageNumber: { fontSize: 14, lineHeight: 23, color: c.muted },
  toc: {
    marginTop: 12,
    padding: 12,
    backgroundColor: c.white,
    borderRadius: 12,
  },
  bookmarkRow: {
    minHeight: 48,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    marginBottom: 8,
  },
  bookmarkText: {
    fontSize: 14,
    lineHeight: 23,
    color: c.green,
    fontFamily: f.bold,
  },
  pageGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pageChoice: {
    width: 48,
    minHeight: 48,
    borderRadius: 8,
    backgroundColor: c.sage,
    alignItems: "center",
    justifyContent: "center",
  },
  pageChoiceText: { fontSize: 15, lineHeight: 24 },
  sheet: { backgroundColor: c.white, borderRadius: 12, overflow: "hidden" },
  textPage: { padding: 24 },
  chapter: {
    fontFamily: f.bold,
    fontSize: 22,
    lineHeight: 31,
    marginBottom: 24,
  },
  nightVeil: { backgroundColor: c.ink, opacity: 0.2 },
  imageStatus: {
    position: "absolute",
    top: 20,
    left: 12,
    right: 12,
    padding: 16,
    borderRadius: 12,
    backgroundColor: c.white,
  },
  readError: {
    backgroundColor: c.sand,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  readErrorTitle: { fontFamily: f.bold, fontSize: 16, lineHeight: 25 },
  readErrorText: { fontSize: 14, lineHeight: 23, marginTop: 8 },
  caption: { fontSize: 13, lineHeight: 22, color: c.muted },
  notice: { fontSize: 14, lineHeight: 23, color: c.green, marginBottom: 12 },
  about: { marginTop: 24 },
});
