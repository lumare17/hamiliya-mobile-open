import { useMemo, useState } from "react";
import { View, TextInput, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Page, Type, Tap, Icon, Empty } from "../src/ui/components";
import { colors as c, fonts as f } from "../src/ui/theme";
import { symbols } from "../src/content/catalog";

export default function Symbols() {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const words = query
      .toLocaleLowerCase("ru")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return symbols.filter((symbol) =>
      words.every((word) =>
        `${symbol.name} ${symbol.theme} ${symbol.text}`
          .toLocaleLowerCase("ru")
          .includes(word),
      ),
    );
  }, [query]);
  return (
    <Page back title="Символы">
      <View style={styles.search}>
        <Icon name="search" size={22} color={c.muted} />
        <TextInput
          accessibilityLabel="Поиск символа"
          placeholder="Название, тема или код"
          placeholderTextColor={c.muted}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
          style={styles.input}
        />
        {query.length > 0 && (
          <Tap label="Очистить поиск" onPress={() => setQuery("")}>
            <View style={styles.clear}>
              <Icon name="close" size={20} />
            </View>
          </Tap>
        )}
      </View>
      <Type style={styles.caption}>
        {query ? `Найдено: ${results.length}` : "Примеры из открытой версии"}
      </Type>
      {results.length ? (
        <View style={styles.grid}>
          {results.map((symbol) => (
            <Tap
              key={symbol.id}
              label={`Рассмотреть символ «${symbol.name}»`}
              onPress={() =>
                router.push({
                  pathname: "/symbol/[id]",
                  params: { id: symbol.id },
                })
              }
              style={styles.card}
            >
              <View style={styles.art}>
                <Image
                  source={symbol.image}
                  contentFit="contain"
                  style={styles.symbol}
                />
              </View>
              <Type style={styles.name}>{symbol.name}</Type>
              <Type style={styles.theme}>{symbol.theme}</Type>
            </Tap>
          ))}
        </View>
      ) : (
        <Empty
          title="Символ не найден"
          text="Измените запрос или откройте все символы."
          action="Все символы"
          onPress={() => setQuery("")}
        />
      )}
    </Page>
  );
}
const styles = StyleSheet.create({
  search: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 16,
    paddingRight: 4,
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 10,
    minHeight: 56,
    gap: 10,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 15,
    fontSize: 16,
    fontFamily: f.body,
    color: c.ink,
  },
  clear: {
    width: 44,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  caption: {
    marginTop: 24,
    marginBottom: 18,
    fontSize: 14,
    lineHeight: 22,
    color: c.muted,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 27 },
  card: { width: "47%", flexGrow: 1, maxWidth: "49%" },
  art: {
    aspectRatio: 0.93,
    backgroundColor: c.white,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 8,
    padding: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  symbol: { width: "100%", height: "100%" },
  name: { fontFamily: f.bold, fontSize: 16, lineHeight: 24, marginTop: 12 },
  theme: { fontSize: 14, lineHeight: 22, color: c.muted, marginTop: 3 },
});
