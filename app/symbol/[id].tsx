import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import {
  Page,
  Type,
  Eyebrow,
  Button,
  Empty,
  Tap,
  Icon,
} from "../../src/ui/components";
import { colors as c } from "../../src/ui/theme";
import { symbols } from "../../src/content/catalog";
export function generateStaticParams() {
  return symbols.map(({ id }) => ({ id }));
}
import { useAppState } from "../../src/state";

export default function SymbolDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { saved, ready, toggleSaved } = useAppState();
  const symbol = symbols.find((item) => item.id === id);
  if (!symbol)
    return (
      <Page back title="Символы">
        <Empty
          title="Знак не найден"
          text="Возможно, ссылка изменилась. Все доступные символы собраны в справочнике."
          action="Все символы"
          onPress={() => router.replace("/atlas")}
        />
      </Page>
    );
  const savedId = `symbol:${symbol.id}`;
  const isSaved = saved.includes(savedId);
  return (
    <Page
      back
      right={
        <Tap
          disabled={!ready}
          selected={isSaved}
          label={
            isSaved
              ? `Убрать из сохранённого: ${symbol.name}`
              : `Сохранить символ: ${symbol.name}`
          }
          onPress={() => toggleSaved(savedId)}
        >
          <View style={styles.saveButton}>
            <Icon name="bookmark" filled={isSaved} color={c.green} />
          </View>
        </Tap>
      }
    >
      <Eyebrow>ПРИМЕРЫ СИМВОЛОВ</Eyebrow>
      <Type display accessibilityRole="header" style={styles.title}>
        {symbol.name}
      </Type>
      <Type style={styles.theme}>{symbol.theme}</Type>
      <View style={[styles.art, { backgroundColor: c.white }]}>
        <Image
          source={symbol.image}
          contentFit="contain"
          accessibilityLabel={`Иллюстрация к теме «${symbol.name}»`}
          style={styles.image}
        />
      </View>
      <Type display accessibilityRole="header" style={styles.subheading}>
        О символе
      </Type>
      <Type selectable style={styles.body}>
        {symbol.text}
      </Type>
      <View style={styles.source}>
        <Eyebrow>ОБ ИЛЛЮСТРАЦИИ</Eyebrow>
        <Type style={styles.sourceText}>
          Для открытой версии мы заменили знаки Хамилии абстрактными рисунками.
        </Type>
      </View>
      <Button
        secondary
        icon="spark"
        onPress={() =>
          router.push({
            pathname: "/(tabs)/neuro",
            params: { topic: symbol.name },
          })
        }
      >
        Продолжить в Нейрохамилии
      </Button>
      <Type style={styles.footnote}>
        Тема появится в поиске по материалам.
      </Type>
    </Page>
  );
}
const styles = StyleSheet.create({
  saveButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#ECEDE5",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 29, lineHeight: 37, marginTop: 12 },
  theme: { color: c.muted, marginTop: 8, marginBottom: 24 },
  art: {
    width: "100%",
    aspectRatio: 1.05,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    padding: 46,
  },
  image: { width: "100%", height: "100%" },
  subheading: { fontSize: 22, lineHeight: 29, marginTop: 29, marginBottom: 14 },
  body: { fontSize: 16, lineHeight: 28 },
  source: {
    borderTopWidth: 1,
    borderColor: c.line,
    marginTop: 28,
    paddingTop: 20,
    marginBottom: 29,
  },
  sourceText: { fontSize: 13, lineHeight: 21, color: c.muted, marginTop: 7 },
  footnote: { fontSize: 13, lineHeight: 21, color: c.muted, marginTop: 12 },
});
