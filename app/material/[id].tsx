import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import {
  Page,
  Type,
  Eyebrow,
  IconButton,
  Button,
  Empty,
} from "../../src/ui/components";
import { materials } from "../../src/content/catalog";
import { colors as c, fonts as f } from "../../src/ui/theme";
import { useAppState } from "../../src/state";
import { BookDetail } from "../../src/ui/book-detail";
import { IrinaQuote } from "../../src/ui/irina-quote";
export function generateStaticParams() {
  return materials.map(({ id }) => ({ id }));
}
export default function MaterialDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = materials.find((v) => v.id === id);
  const { saved, toggleSaved, ready } = useAppState();
  if (!item)
    return (
      <Page back>
        <Empty
          title="Материал не найден"
          text="Вернитесь в библиотеку и выберите другой материал."
          action="В библиотеку"
          onPress={() => router.replace("/knowledge")}
        />
      </Page>
    );
  if (item.kind === "Книги") return <BookDetail item={item} />;
  if (item.id === "irina-quote") return <IrinaQuote />;
  return (
    <Page
      back
      right={
        <IconButton
          disabled={!ready}
          name="bookmark"
          label={
            saved.includes(item.id)
              ? "Убрать из сохранённого"
              : "Сохранить материал"
          }
          filled={saved.includes(item.id)}
          onPress={() => toggleSaved(item.id)}
        />
      }
    >
      <View
        style={[
          styles.cover,
          {
            backgroundColor: item.color,
            ...(item.id === "about"
              ? { aspectRatio: 1707 / 2560 }
              : { height: 260 }),
          },
        ]}
      >
        <Image
          source={item.image}
          contentFit={item.id === "about" ? "contain" : "cover"}
          contentPosition={item.id === "about" ? "top" : "center"}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <View style={{ marginTop: 28 }}>
        <Eyebrow>{item.eyebrow}</Eyebrow>
        <Type
          display
          accessibilityRole="header"
          style={{ fontSize: 29, lineHeight: 37, marginTop: 12 }}
        >
          {item.title}
        </Type>
        <Type style={{ color: c.muted, marginTop: 14, marginBottom: 24 }}>
          {item.description}
        </Type>
        <View style={styles.label}>
          <Type style={{ fontSize: 13, fontFamily: f.bold, color: c.green }}>
            {item.access === "free"
              ? "ОТКРЫТЫЙ МАТЕРИАЛ"
              : "ОЗНАКОМИТЕЛЬНАЯ КАРТОЧКА"}
          </Type>
        </View>
        {item.body.map((p, i) => (
          <Type
            key={i}
            selectable
            style={{ fontSize: 15, lineHeight: 27, marginTop: 20 }}
          >
            {p}
          </Type>
        ))}
      </View>
      {item.id === "symbols" && (
        <View style={{ marginTop: 28 }}>
          <Button onPress={() => router.push("/atlas")}>
            Рассмотреть символы
          </Button>
        </View>
      )}
      {item.id === "academy" && (
        <View style={{ marginTop: 24 }}>
          <Button onPress={() => router.push("/learning")}>
            Курсы и практики
          </Button>
        </View>
      )}
      <View
        style={{
          borderTopWidth: 1,
          borderColor: c.line,
          paddingTop: 22,
          marginTop: 32,
        }}
      >
        <Eyebrow>ИСТОЧНИК</Eyebrow>
        <Type
          style={{
            fontSize: 13,
            color: c.muted,
            marginTop: 8,
            marginBottom: 16,
          }}
        >
          {item.sourceLabel}
        </Type>
        {item.kind !== "Статьи" && (
          <Type style={{ fontSize: 13, color: c.muted }}>
            Дата ознакомительного материала: 22 октября 2026. Условия доступа к
            полному содержанию пока не опубликованы в приложении.
          </Type>
        )}
      </View>
    </Page>
  );
}
const styles = StyleSheet.create({
  cover: {
    borderRadius: 16,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    paddingVertical: 9,
    paddingHorizontal: 13,
    borderRadius: 7,
    backgroundColor: c.sage,
    alignSelf: "flex-start",
  },
});
