import { View, StyleSheet } from "react-native";
import { useEffect, useState } from "react";
import { Image } from "expo-image";
import { Page, Type, IconButton } from "./components";
import { colors as c, fonts as f } from "./theme";
import { useAppState } from "../state";
import { useLocalSearchParams } from "expo-router";
import { getDailyQuote, getQuoteById } from "../content/quotes";

export function IrinaQuote() {
  const { saved, toggleSaved, ready } = useAppState();
  const params = useLocalSearchParams<{ quote?: string }>();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const quote =
    getQuoteById(mounted ? params.quote : undefined) ??
    getQuoteById("sharing-knowledge") ??
    getDailyQuote();
  // Direct links without a question parameter keep the original bookmark ID.
  const bookmarkId = params.quote ? `quote:${quote.id}` : "irina-quote";
  return (
    <Page
      back
      right={
        <IconButton
          name="bookmark"
          disabled={!ready || !mounted}
          filled={saved.includes(bookmarkId)}
          label={
            saved.includes(bookmarkId)
              ? "Убрать вопрос из сохранённого"
              : "Сохранить вопрос"
          }
          onPress={() => toggleSaved(bookmarkId)}
        />
      }
    >
      <Type style={s.label}>ВОПРОСЫ ДЛЯ РАЗМЫШЛЕНИЯ</Type>
      <Type accessibilityRole="header" style={s.title}>
        {quote.topic}
      </Type>
      <Image
        source={quote.photoSource}
        contentFit="contain"
        accessible={false}
        style={[s.portrait, { aspectRatio: quote.photoAspectRatio }]}
      />
      <View style={s.quote}>
        <Type selectable style={s.words}>
          {mounted ? quote.text : "Загружаем вопрос…"}
        </Type>
      </View>
      <View style={s.source}>
        <Type style={s.sourceTitle}>Вопрос дня</Type>
        <Type style={s.credit}>
          На главной странице вопрос меняется каждый день. Нажмите на закладку,
          чтобы вернуться к нему из своей библиотеки.
        </Type>
      </View>
    </Page>
  );
}
const s = StyleSheet.create({
  label: {
    fontSize: 12,
    letterSpacing: 1.6,
    color: c.muted,
    fontFamily: f.bold,
    marginTop: 5,
  },
  title: {
    fontSize: 30,
    lineHeight: 39,
    fontFamily: f.bold,
    marginTop: 6,
    marginBottom: 24,
    letterSpacing: -0.7,
  },
  portrait: {
    width: "100%",
    aspectRatio: 1707 / 2560,
    borderRadius: 12,
    backgroundColor: "#E9E5E0",
  },
  quote: { paddingVertical: 28 },
  words: { fontFamily: f.quote, fontSize: 33, lineHeight: 40 },
  source: {
    borderTopWidth: 1,
    borderColor: c.line,
    paddingTop: 22,
    paddingBottom: 12,
  },
  sourceTitle: { fontSize: 17, fontFamily: f.bold, marginBottom: 8 },
  credit: { fontSize: 14, lineHeight: 23, color: c.muted, marginTop: 4 },
});
