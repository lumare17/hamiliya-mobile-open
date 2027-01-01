import { useState } from "react";
import { Linking, View, StyleSheet, Platform } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Page, Type, Button, Empty } from "../src/ui/components";
import { colors as c, fonts as f } from "../src/ui/theme";
import { materials } from "../src/content/catalog";
import { bookEditions } from "../src/content/book-reading";

export default function Checkout() {
  const { product = "premium", book = "game" } = useLocalSearchParams<{
    product?: string;
    book?: string;
  }>();
  const item = materials.find(
    (entry) => entry.id === book && entry.kind === "Книги",
  );
  const edition = bookEditions[book];
  const [error, setError] = useState(false);
  const isBook = product === "ebook" || product === "paper";
  const valid =
    ["premium", "ebook", "paper", "apparel"].includes(product) &&
    (!isBook || Boolean(item));
  const supported =
    product === "premium" || (isBook && edition?.format === product);
  const available = supported && (Platform.OS === "web" || product === "paper");
  const title =
    product === "premium"
      ? "Premium"
      : product === "apparel"
        ? "Одежда HAMILIYA"
        : item?.title || "Книга";
  const url =
    product === "premium" ? "https://hamiliya369.com/pricing" : edition?.url;
  if (!valid)
    return (
      <Page back>
        <Empty
          title="Покупка не найдена"
          text="Выберите книгу или подписку в приложении."
          action="К проектам"
          onPress={() => router.replace("/projects")}
        />
      </Page>
    );
  return (
    <Page back title="Оформление">
      <View style={s.summary}>
        <Type accessibilityRole="header" style={s.heading}>
          {title}
        </Type>
        <Type style={s.body}>
          {available
            ? product === "premium"
              ? "Выберите тариф и способ оплаты на сайте Нейрохамилии."
              : product === "paper"
                ? "Закажите бумажную книгу и укажите адрес доставки на сайте Хамилии."
                : "Электронная книга доступна на сайте Хамилии. Чтение полной книги в приложении пока недоступно."
            : supported
              ? "Покупки в приложении пока недоступны."
              : product === "apparel"
                ? "Выберите вещь в каталоге одежды."
                : edition?.format === "paper"
                  ? "На сайте представлена бумажная версия этой книги."
                  : "На сайте представлена электронная версия этой книги."}
        </Type>
      </View>
      {available && url && (
        <Button
          icon="external"
          onPress={() => {
            setError(false);
            void Linking.openURL(url).catch(() => setError(true));
          }}
        >
          {product === "premium"
            ? "Выбрать тариф на сайте"
            : "Перейти к покупке на сайте"}
        </Button>
      )}
      {!available && (
        <Button
          secondary
          onPress={() =>
            product === "premium"
              ? router.replace("/access")
              : product === "apparel"
                ? router.replace({
                    pathname: "/project/[id]",
                    params: { id: "wear" },
                  })
                : router.replace({
                    pathname: "/material/[id]",
                    params: { id: book },
                  })
          }
        >
          {product === "premium"
            ? "О подписке"
            : product === "apparel"
              ? "Открыть каталог одежды"
              : "О книге"}
        </Button>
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
  summary: {
    paddingBottom: 24,
    marginBottom: 24,
    borderBottomWidth: 1,
    borderColor: c.line,
  },
  heading: { fontSize: 24, lineHeight: 32, fontFamily: f.bold },
  body: { fontSize: 16, lineHeight: 26, marginTop: 12 },
  caption: { fontSize: 14, lineHeight: 23, color: c.muted, marginTop: 16 },
});
