import { useEffect, useState } from "react";
import { View, TextInput, ScrollView, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Page, Type, Tap, Icon, IconButton, Section, Empty } from "../../src/ui/components";
import { colors as c, fonts as f } from "../../src/ui/theme";
import { materials, type Material } from "../../src/content/catalog";
import { irinaQuotes, type IrinaQuote } from "../../src/content/quotes";
import { type DayVideo } from "../../src/content/video";
import { useDailyContent } from "../../src/use-daily-content";
import { useAppState } from "../../src/state";
const categories = ["Все", "Статьи", "Видео", "Вопросы"] as const;
type Category = (typeof categories)[number];
const articles = materials.filter(item => item.kind === "Статьи" && item.id !== "irina-quote");
const matches = (query: string, ...parts: string[]) => parts.join(" ").toLocaleLowerCase("ru").includes(query.trim().toLocaleLowerCase("ru"));
function ArticleRow({ item }: {
    item: Material;
}) {
    const { saved, toggleSaved, ready } = useAppState();
    return <View style={styles.row}>
    <Tap label={`Статья: ${item.title}`} style={styles.rowAction} onPress={() => router.push({ pathname: "/material/[id]", params: { id: item.id } })}>
      <View style={styles.rowContent}>
        <Image accessibilityLabel="" accessible={false} source={item.image} contentFit="cover" contentPosition="top center" style={styles.articleImage}/>
        <View style={styles.copy}><Type style={styles.rowTitle}>{item.title}</Type><Type style={styles.rowMeta}>{item.description}</Type></View>
      </View>
    </Tap>
    <IconButton disabled={!ready} name="bookmark" filled={saved.includes(item.id)} label={`${saved.includes(item.id) ? "Убрать из сохранённого" : "Сохранить"}: ${item.title}`} onPress={() => toggleSaved(item.id)} plain/>
  </View>;
}
function VideoRow({ video }: {
    video: DayVideo;
}) {
    return <Tap label={`Смотреть видео: ${video.fullTitle}`} onPress={() => router.push({ pathname: "/video", params: { id: video.id } })}>
    <View style={styles.videoRow}>
      <View style={styles.videoArt}>
        <Image accessibilityLabel="" accessible={false} source={{ uri: video.poster }} contentFit="cover" style={StyleSheet.absoluteFill}/>
        <View style={styles.play}><Icon name="play" color={c.white} size={17}/></View>
      </View>
      <View style={styles.copy}><Type style={styles.rowTitle}>{video.fullTitle}</Type><Type style={styles.rowMeta}>{video.channel}{video.duration ? ` · ${video.duration}` : ""}</Type></View>
    </View>
  </Tap>;
}
function QuoteRow({ quote }: {
    quote: IrinaQuote;
}) {
    const { saved, toggleSaved, ready } = useAppState();
    const savedId = `quote:${quote.id}`;
    return <View style={styles.quoteCard}>
    <Tap label={`Открыть вопрос. ${quote.text}`} onPress={() => router.push({ pathname: "/material/[id]", params: { id: "irina-quote", quote: quote.id } })}>
      <View style={styles.quoteHeading}>
        <Image accessibilityLabel="" accessible={false} source={quote.photoSource} contentFit="cover" contentPosition={quote.photoPosition} style={styles.quotePortrait}/>
        <View style={styles.copy}><Type style={styles.rowTitle}>{quote.topic}</Type><Type style={styles.rowMeta}>Вопрос для размышления</Type></View>
      </View>
      <Type style={styles.quoteText}>{quote.text}</Type>
    </Tap>
    <View style={styles.quoteFooter}>
      <Tap label={`Открыть вопрос по теме «${quote.topic}»`} style={styles.sourceAction} onPress={() => router.push({ pathname: "/material/[id]", params: { id: "irina-quote", quote: quote.id } })}><View style={styles.sourceLink}><Type style={styles.sourceText}>Открыть вопрос</Type><Icon name="arrow" color={c.green} size={18}/></View></Tap>
      <IconButton disabled={!ready} name="bookmark" filled={saved.includes(savedId)} label={`${saved.includes(savedId) ? "Убрать из сохранённого" : "Сохранить вопрос"}: ${quote.text}`} onPress={() => toggleSaved(savedId)} plain/>
    </View>
  </View>;
}
export default function Knowledge() {
    const params = useLocalSearchParams<{
        kind?: string;
        q?: string;
        request?: string;
    }>();
    const [category, setCategory] = useState<Category>("Все");
    const [query, setQuery] = useState("");
    const { feedback } = useAppState();
    const { videos } = useDailyContent();
    useEffect(() => {
        if (params.kind !== undefined || params.q !== undefined || params.request !== undefined) {
            setCategory(categories.includes(params.kind as Category) ? params.kind as Category : "Все");
            setQuery(typeof params.q === "string" ? params.q : "");
        }
    }, [params.kind, params.q, params.request]);
    const articleResults = (category === "Все" || category === "Статьи") ? articles.filter(item => matches(query, item.title, item.description, ...item.body)) : [];
    const videoResults = (category === "Все" || category === "Видео") ? videos.filter(item => matches(query, item.fullTitle, item.channel)) : [];
    const quoteResults = (category === "Все" || category === "Вопросы") ? irinaQuotes.filter(item => matches(query, item.text, item.topic)) : [];
    const visibleVideos = category === "Все" && !query.trim() ? videoResults.slice(0, 3) : videoResults;
    const hasResults = articleResults.length + videoResults.length + quoteResults.length > 0;
    return <Page title="Знания">
    <View style={styles.search}>
      <Icon name="search" size={22} color={c.muted}/>
      <TextInput accessibilityLabel="Поиск статей, видео и вопросов" placeholder="Найти статью, видео или вопрос" placeholderTextColor={c.muted} value={query} onChangeText={setQuery} returnKeyType="search" style={styles.input}/>
      {query.length > 0 && <Tap label="Очистить поиск" onPress={() => setQuery("")}><View style={styles.clear}><Icon name="close" size={20}/></View></Tap>}
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters} contentContainerStyle={styles.filterContent}>
      {categories.map(item => <Tap key={item} label={item} selected={category === item} onPress={() => { feedback(); setCategory(item); }}><View style={[styles.chip, category === item && styles.active]}><Type style={[styles.chipText, category === item && styles.activeText]}>{item}</Type></View></Tap>)}
    </ScrollView>
    {articleResults.length > 0 && <Section title="Статьи">{articleResults.map(item => <ArticleRow key={item.id} item={item}/>)}</Section>}
    {videoResults.length > 0 && <Section title="Видео" action={visibleVideos.length < videoResults.length ? "Все" : undefined} onPress={() => setCategory("Видео")}>{visibleVideos.map(item => <VideoRow key={item.id} video={item}/>)}</Section>}
    {quoteResults.length > 0 && <Section title="Вопросы">{quoteResults.map(item => <QuoteRow key={item.id} quote={item}/>)}</Section>}
    {!hasResults && <View style={styles.empty}><Empty title="Ничего не найдено" text="Попробуйте другое название или тему." action="Сбросить поиск" onPress={() => { setQuery(""); setCategory("Все"); }}/></View>}
  </Page>;
}
const styles = StyleSheet.create({
    search: { flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 16, paddingRight: 4, backgroundColor: c.white, borderWidth: 1, borderColor: c.line, minHeight: 56, borderRadius: 12 },
    input: { flex: 1, minWidth: 0, fontFamily: f.body, color: c.ink, fontSize: 16, minHeight: 56, paddingVertical: 14 },
    clear: { width: 44, height: 48, alignItems: "center", justifyContent: "center" },
    filters: { marginTop: 16, flexGrow: 0 },
    filterContent: { gap: 8 },
    chip: { minHeight: 48, paddingHorizontal: 18, paddingVertical: 12, backgroundColor: c.white, borderWidth: 1, borderColor: c.line, borderRadius: 24, justifyContent: "center" },
    active: { backgroundColor: c.green, borderColor: c.green },
    chipText: { fontSize: 14, fontFamily: f.medium },
    activeText: { color: c.white },
    row: { borderBottomWidth: 1, borderColor: c.line, paddingVertical: 16, flexDirection: "row", alignItems: "center", gap: 4 },
    rowAction: { flex: 1, minWidth: 0 },
    rowContent: { flexDirection: "row", alignItems: "center", gap: 14 },
    articleImage: { width: 64, height: 84, borderRadius: 8, backgroundColor: c.sage, flexShrink: 0 },
    copy: { flex: 1, minWidth: 0 },
    rowTitle: { fontFamily: f.bold, fontSize: 16, lineHeight: 24 },
    rowMeta: { color: c.muted, fontSize: 13, lineHeight: 20, marginTop: 5 },
    videoRow: { flexDirection: "row", alignItems: "center", gap: 14, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 16 },
    videoArt: { width: 112, aspectRatio: 16 / 9, borderRadius: 8, backgroundColor: c.sage, overflow: "hidden", alignItems: "center", justifyContent: "center", flexShrink: 0 },
    play: { width: 32, height: 32, borderRadius: 16, backgroundColor: "rgba(37,45,48,0.8)", alignItems: "center", justifyContent: "center" },
    quoteCard: { backgroundColor: c.white, borderRadius: 16, padding: 18, marginBottom: 14 },
    quoteHeading: { flexDirection: "row", alignItems: "center", gap: 12 },
    quotePortrait: { width: 48, height: 60, borderRadius: 8, backgroundColor: c.sage, flexShrink: 0 },
    quoteText: { fontFamily: f.quote, fontSize: 26, lineHeight: 32, marginTop: 16 },
    quoteFooter: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 14 },
    sourceAction: { flex: 1, minWidth: 0 },
    sourceLink: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
    sourceText: { fontSize: 13, lineHeight: 20, color: c.green, flexShrink: 1 },
    empty: { marginTop: 32 },
});
