import { useEffect, useState } from "react";
import { StyleSheet, TextInput, View, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Page, Type, Tap, Icon, Empty } from "../src/ui/components";
import { colors as c, fonts as f } from "../src/ui/theme";
import { materials } from "../src/content/catalog";

/** Books keep a destination of their own when Knowledge is filtered to editorial content. */
export default function BookLibrary() {
  const params = useLocalSearchParams<{ q?: string; request?: string }>();
  const [query, setQuery] = useState("");
  const { width, fontScale } = useWindowDimensions();
  useEffect(() => setQuery(typeof params.q === "string" ? params.q : ""), [params.q, params.request]);
  const books = materials.filter(item => item.kind === "Книги" && `${item.title} ${item.description}`.toLocaleLowerCase("ru").includes(query.trim().toLocaleLowerCase("ru")));
  const columns = fontScale > 1.4 || width < 340 ? 1 : 2;
  return <Page title="Книги" subtitle="Ирина Чикунова">
    <View style={s.search}>
      <Icon name="search" color={c.muted}/>
      <TextInput accessibilityLabel="Поиск книг" placeholder="Название книги" placeholderTextColor={c.muted} value={query} onChangeText={setQuery} style={s.input}/>
      {!!query && <Tap label="Очистить поиск книг" onPress={() => setQuery("")}><View style={s.clear}><Icon name="close" size={20}/></View></Tap>}
    </View>
    <View testID="book-catalog" style={s.grid}>
      {books.map(book => <Tap key={book.id} label={`Открыть книгу ${book.title}`} onPress={() => router.push({ pathname: "/material/[id]", params: { id: book.id } })} style={{ width: columns === 1 ? "100%" : "47.5%" }}>
        <View style={[s.art, { backgroundColor: book.color }]}><Image accessibilityLabel="" source={book.image} contentFit="contain" style={s.cover}/></View>
        <Type style={s.title}>{book.title}</Type><Type style={s.author}>Ирина Чикунова</Type>
      </Tap>)}
    </View>
    {!books.length && <Empty title="Книга не найдена" text="Попробуйте другое название." action="Все книги" onPress={() => setQuery("")}/>}
  </Page>;
}
const s = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 16, paddingRight: 4, minHeight: 56, backgroundColor: c.white, borderColor: c.line, borderWidth: 1, borderRadius: 12 },
  input: { flex: 1, minWidth: 0, minHeight: 56, fontFamily: f.body, fontSize: 16, color: c.ink, paddingVertical: 14 },
  clear: { width: 44, height: 48, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 28, marginTop: 24 },
  art: { height: 230, borderRadius: 12, alignItems: "center", justifyContent: "center", padding: 16 },
  cover: { width: "100%", height: "100%" },
  title: { fontFamily: f.bold, fontSize: 16, lineHeight: 24, marginTop: 12 },
  author: { color: c.muted, fontSize: 13, lineHeight: 20, marginTop: 4 },
});
