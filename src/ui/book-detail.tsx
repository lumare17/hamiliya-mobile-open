import { useEffect, useState } from "react";
import { View, StyleSheet, Linking, Platform } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Page, Type, Tap, Button, IconButton } from "./components";
import { colors as c, fonts as f } from "./theme";
import { type Material } from "../content/catalog";
import {
  bookEditions,
  bookExcerpts,
  type BookFormat,
} from "../content/book-reading";
import { useAppState } from "../state";

export function BookDetail({ item }: { item: Material }) {
  const { saved, toggleSaved, ready } = useAppState();
  const edition = bookEditions[item.id];
  const excerpt = bookExcerpts[item.id];
  const [format, setFormat] = useState<BookFormat>(edition?.format ?? "ebook");
  const [error, setError] = useState(false);
  useEffect(() => {
    setFormat(edition?.format ?? "ebook");
    setError(false);
  }, [item.id, edition?.format]);
  const available = edition?.format === format;
  const purchaseAvailable =
    available && (Platform.OS === "web" || format === "paper");
  const openBook = () => {
    if (!purchaseAvailable || !edition) return;
    setError(false);
    void Linking.openURL(edition.url).catch(() => setError(true));
  };
  return (
    <Page
      back
      right={
        <IconButton
          name="bookmark"
          label={
            saved.includes(item.id)
              ? "Убрать книгу из сохранённого"
              : "Сохранить книгу"
          }
          filled={saved.includes(item.id)}
          disabled={!ready}
          onPress={() => toggleSaved(item.id)}
        />
      }
    >
      <View style={[s.cover, { backgroundColor: item.color }]}>
        <Image
          source={item.image}
          accessible={false}
          contentFit="contain"
          style={s.coverImage}
        />
      </View>
      <Type accessibilityRole="header" style={s.title}>
        {item.title}
      </Type>
      <Type style={s.author}>Ирина Чикунова</Type>
      <Type style={s.description}>{item.description}</Type>
      {excerpt?.pages.length ? (
        <View style={s.sample}>
          <Button
            onPress={() =>
              router.push({ pathname: "/reader", params: { book: item.id } })
            }
          >
            Читать отрывок
          </Button>
        </View>
      ) : (
        <Type style={[s.caption, s.sample, { marginTop: 0 }]}>
          В этой версии приложения нет текста книги и отрывков.
        </Type>
      )}
      <View style={s.formats}>
        {(["ebook", "paper"] as const).map((value) => (
          <Tap
            key={value}
            label={value === "ebook" ? "Электронная книга" : "Бумажная книга"}
            selected={format === value}
            onPress={() => {
              setFormat(value);
              setError(false);
            }}
            style={{ flex: 1 }}
          >
            <View style={[s.format, format === value && s.chosen]}>
              <Type
                style={[s.formatText, format === value && { color: c.white }]}
              >
                {value === "ebook" ? "Электронная" : "Бумажная"}
              </Type>
            </View>
          </Tap>
        ))}
      </View>
      <Type style={s.caption}>
        {available
          ? !purchaseAvailable
            ? "Покупка электронной книги в приложении пока недоступна."
            : format === "ebook"
              ? "Покупка на сайте Хамилии."
              : "Заказ и доставка на сайте Хамилии."
          : format === "ebook"
            ? "В каталоге доступна бумажная версия."
            : "В каталоге доступна электронная версия."}
      </Type>
      {purchaseAvailable && (
        <View style={s.purchase}>
          <Button
            secondary={Boolean(excerpt)}
            icon="external"
            onPress={openBook}
          >
            {format === "ebook" ? "Купить на сайте" : "Заказать бумажную книгу"}
          </Button>
        </View>
      )}
      {error && (
        <View accessibilityRole="alert">
          <Type style={s.caption}>
            Не удалось открыть сайт. Проверьте подключение и повторите попытку.
          </Type>
        </View>
      )}
    </Page>
  );
}
const s = StyleSheet.create({
  cover: {
    height: 236,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  coverImage: { width: 156, height: 216 },
  title: { fontFamily: f.bold, fontSize: 28, lineHeight: 36, marginTop: 24 },
  author: { color: c.muted, fontSize: 14, lineHeight: 23, marginTop: 6 },
  description: {
    fontSize: 16,
    lineHeight: 26,
    marginTop: 16,
    marginBottom: 24,
  },
  sample: { marginBottom: 24 },
  formats: {
    flexDirection: "row",
    backgroundColor: c.sage,
    padding: 4,
    borderRadius: 10,
  },
  format: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 7,
  },
  formatText: { fontSize: 14, lineHeight: 23, fontFamily: f.medium },
  chosen: { backgroundColor: c.green },
  caption: { fontSize: 14, lineHeight: 23, color: c.muted, marginTop: 16 },
  purchase: { marginTop: 20 },
});
