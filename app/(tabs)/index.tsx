import { useCallback, useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { Page, Type, Tap, Icon, Section } from "../../src/ui/components";
import { colors as c, fonts as f } from "../../src/ui/theme";
import { materials } from "../../src/content/catalog";
import { useAppState } from "../../src/state";
import { openLibrary } from "../../src/navigation";
import { musicTracks } from "../../src/content/music";
import { useDailyContent } from "../../src/use-daily-content";
import {
  loadDemoLearning,
  type DemoLearning,
} from "../../src/state/demo-learning";
import { demoLessons } from "../../src/content/demo-learning";
import { getWearDayKey, getWearProductForDay } from "../../src/content/wear";
import {
  formatQuoteDate,
  getDailyQuote,
  quoteReleaseDate,
} from "../../src/content/quotes";

export default function Home() {
  const { saved, toggleSaved, ready } = useAppState();
  const { width } = useWindowDimensions();
  const practiceArtSize = Math.min(164, Math.max(128, (Math.min(width, 560) - 40) * 0.44));
  const [practiceCopyHeight, setPracticeCopyHeight] = useState(0);
  const [musicCopyHeight, setMusicCopyHeight] = useState(0);
  const homeCardHeight = Math.max(128, Math.ceil(practiceCopyHeight), Math.ceil(musicCopyHeight + 24));
  const [learning, setLearning] = useState<DemoLearning | null>(null);
  const [learningStatus, setLearningStatus] = useState<"loading" | "ready" | "error">("loading");
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLearningStatus("loading");
      void loadDemoLearning()
        .then((value) => {
          if (active) {
            setLearning(value);
            setLearningStatus("ready");
          }
        })
        .catch(() => {
          if (active) {
            setLearning(null);
            setLearningStatus("error");
          }
        });
      return () => {
        active = false;
      };
    }, []),
  );
  const { date: today, video: dayVideo } = useDailyContent();
  const quote = getDailyQuote(today ?? quoteReleaseDate);
  const wear = getWearProductForDay(getWearDayKey(today ?? quoteReleaseDate));
  const savedQuoteId = `quote:${quote.id}`;
  const bookWidth = Math.min((width - 62) / 2, 200);
  const openQuote = () =>
    router.push({
      pathname: "/material/[id]",
      params: { id: "irina-quote", quote: quote.id },
    });
  return (
    <Page home>
      <View testID="home-quote" style={styles.quote}>
        <Image
          source={quote.photoSource}
          style={styles.portrait}
          contentFit="cover"
          contentPosition={quote.photoPosition}
          accessible={false}
        />
        <Tap
          style={styles.quoteBookmark}
          disabled={!ready}
          label={saved.includes(savedQuoteId) ? "Убрать вопрос из сохранённого" : "Сохранить вопрос"}
          onPress={() => toggleSaved(savedQuoteId)}
        >
          <View style={styles.save}>
            <Icon name="bookmark" size={20} filled={saved.includes(savedQuoteId)} />
          </View>
        </Tap>
        <Tap
          label={`Вопрос дня. ${quote.text} Открыть карточку`}
          onPress={openQuote}
        >
          <View style={styles.quoteBody}>
            <View style={styles.quoteHeading}>
              <Type style={styles.quoteLabel}>Вопрос дня</Type>
              {today && <Type style={styles.quoteDate}>{formatQuoteDate(today)}</Type>}
            </View>
            <Type style={styles.words}>{quote.text}</Type>
            <View style={styles.authorRow}>
              <Type style={styles.quoteAuthor}>{quote.topic}</Type>
              <Icon name="arrow" size={18} color={c.green} />
            </View>
          </View>
        </Tap>
      </View>
      <Tap
        testID="home-practices"
        onPress={() => router.push("/learning")}
        label="Мои Практики"
        style={{ marginTop: 36 + Math.max(0, practiceArtSize - 154) }}
      >
        <View style={[styles.learning, { paddingRight: practiceArtSize + 4, minHeight: homeCardHeight }]}>
          <View style={styles.learningCopy} onLayout={event => setPracticeCopyHeight(event.nativeEvent.layout.height)}>
            <Type style={styles.learningTitle}>Мои Практики</Type>
            <Type style={styles.learningProgress}>
              {learningStatus === "error" ? "Прогресс недоступен" : learningStatus === "loading" ? "Загружаем прогресс…" : `${learning?.completed.length ?? 0} из ${demoLessons.length} частей пройдено`}
            </Type>
            <View style={styles.learningAction}>
              <Type style={styles.learningActionText}>
                {learningStatus !== "ready" ? "Открыть" : learning?.completed.length === demoLessons.length ? "Повторить" : learning?.started ? "Продолжить" : "Начать"}
              </Type>
              <Icon name="arrow" color={c.white} size={17} />
            </View>
          </View>
          <Image
            source={require("../../assets/images/practices-illustration-020.png")}
            style={[styles.learningIllustration, { width: practiceArtSize, height: practiceArtSize }]}
            contentFit="contain"
            accessibilityLabel=""
            accessible={false}
          />
        </View>
      </Tap>
      <View testID="home-day-video" style={styles.videoSection}>
        <Type accessibilityRole="header" style={styles.fullBleedHeading}>Видео дня</Type>
        <Tap
          label={`Смотреть видео дня: ${dayVideo.title}`}
          onPress={() => router.push({ pathname: "/video", params: { id: dayVideo.id } })}
        >
          <View style={styles.videoCover}>
            <Image source={{ uri: dayVideo.poster }} contentFit="cover" style={StyleSheet.absoluteFill} accessibilityLabel="" />
            <View style={styles.videoPlay}><Icon name="play" size={25} color={c.white} /></View>
            {!!dayVideo.duration && <View style={styles.videoDuration}><Type style={{ color: c.white, fontSize: 13 }}>{dayVideo.duration}</Type></View>}
          </View>
          <View style={styles.videoCopy}>
            <Type style={styles.musicTitle}>{dayVideo.title}</Type>
            <Type style={styles.musicMeta}>Цивилизация Хамилия · YouTube</Type>
          </View>
        </Tap>
      </View>
      <Section title="Музыка" action="Все" onPress={() => router.push("/music")}>
        <Tap
          testID="home-music"
          label="Открыть каталог музыки без аудио"
          onPress={() => router.push("/music")}
        >
          <View style={[styles.musicRow, { minHeight: homeCardHeight }]}>
            <Image source={musicTracks[0].image} contentFit="cover" style={styles.musicCover} accessibilityLabel="" />
            <View style={{ flex: 1, minWidth: 0 }} onLayout={event => setMusicCopyHeight(event.nativeEvent.layout.height)}>
              <Type style={styles.musicTitle}>{musicTracks[0].title}</Type>
              <Type style={styles.musicMeta}>Каталог без аудио</Type>
            </View>
            <Icon name="chevron" size={22} color={c.green} />
          </View>
        </Tap>
      </Section>
      <Section
        title="Книги Ирины Чикуновой"
        action="Все"
        onPress={() => openLibrary({ kind: "Книги" })}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 16, paddingRight: 5 }}
        >
          {materials
            .filter((item) => item.kind === "Книги")
            .map((item) => (
              <Tap
                key={item.id}
                label={`Открыть карточку книги ${item.title}`}
                onPress={() =>
                  router.push({
                    pathname: "/material/[id]",
                    params: { id: item.id },
                  })
                }
                style={{ width: bookWidth }}
              >
                <View style={[styles.bookArt, { backgroundColor: item.color }]}>
                  <Image
                    source={item.image}
                    contentFit="contain"
                    style={{ width: bookWidth - 32, height: 176 }}
                  />
                </View>
                <Type style={styles.bookTitle}>{item.title}</Type>
                <Type style={styles.bookAuthor}>Ирина Чикунова</Type>
              </Tap>
            ))}
        </ScrollView>
      </Section>
      <View testID="home-academy" style={styles.academySection}>
        <Type accessibilityRole="header" style={styles.fullBleedHeading}>Академия</Type>
        <Tap label="Об Академии Хамилия" onPress={() => router.push("/material/academy")}>
          <View style={styles.feature}>
            <Image
              source={require("../../assets/images/academy-session.jpg")}
              style={styles.featureImage}
              contentFit="cover"
              accessibilityLabel=""
            />
            <View style={styles.featureText}>
              <Type style={{ fontFamily: f.bold, fontSize: 19 }}>Академия Хамилия</Type>
              <Type style={{ color: c.muted, fontSize: 15, lineHeight: 23, marginTop: 4 }}>Тренировочный курс и заметки</Type>
              <View style={styles.more}>
                <Type style={{ color: c.green, fontSize: 14 }}>Об Академии</Type>
                <Icon name="arrow" color={c.green} size={18} />
              </View>
            </View>
          </View>
        </Tap>
      </View>
      <Section
        title="Одежда HAMILIYA"
        action="Смотреть"
        onPress={() => router.push("/project/wear")}
      >
        <Tap
          label={`Посмотреть товар дня: ${wear.title}`}
          onPress={() =>
            router.push({
              pathname: "/project/[id]",
              params: { id: "wear", product: wear.id },
            })
          }
        >
          <View style={styles.wearCard}>
            <Image
              source={wear.image}
              contentFit="contain"
              style={styles.wearPhoto}
            />
            <View style={{ flex: 1, paddingRight: 16 }}>
              <Type
                style={{
                  fontSize: 13,
                  lineHeight: 20,
                  color: c.muted,
                  marginBottom: 6,
                }}
              >
                Товар дня
              </Type>
              <Type
                style={{ fontFamily: f.bold, fontSize: 17, lineHeight: 25 }}
              >
                {wear.title}
              </Type>
              <Type
                style={{
                  fontSize: 14,
                  lineHeight: 22,
                  color: c.muted,
                  marginTop: 4,
                }}
              >
                {wear.color}
              </Type>
              <View style={styles.more}>
                <Type style={{ fontSize: 15, color: c.green }}>Подробнее</Type>
                <Icon name="arrow" size={18} color={c.green} />
              </View>
            </View>
          </View>
        </Tap>
      </Section>
      <Tap
        label="Все проекты Хамилии"
        onPress={() => router.push("/projects")}
        style={{ marginTop: 24 }}
      >
        <View style={styles.allProjects}>
          <Type style={{ fontSize: 16, fontFamily: f.bold }}>
            Все проекты Хамилии
          </Type>
          <Icon name="arrow" />
        </View>
      </Tap>
    </Page>
  );
}
const styles = StyleSheet.create({
  quoteHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    flexWrap: "wrap",
    gap: 12,
  },
  quoteLabel: { fontFamily: f.bold, fontSize: 14, lineHeight: 20 },
  quoteDate: { color: c.muted, fontSize: 13, lineHeight: 20 },
  quote: { marginHorizontal: -20, backgroundColor: c.white },
  portrait: { width: "100%", aspectRatio: 1.47 },
  quoteBody: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 20 },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 9,
  },
  quoteAuthor: {
    flexShrink: 1,
    fontFamily: f.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.muted,
  },
  quoteBookmark: { position: "absolute", left: 10, top: 10 },
  save: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.white,
    alignItems: "center",
    justifyContent: "center",
  },
  words: { fontFamily: f.quote, fontSize: 25, lineHeight: 30 },
  bookArt: {
    height: 202,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  bookTitle: {
    fontFamily: f.bold,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 12,
  },
  bookAuthor: { color: c.muted, fontSize: 13, lineHeight: 20, marginTop: 3 },
  wearCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: c.white,
  },
  wearPhoto: { width: "42%", height: 190, backgroundColor: c.white },
  more: {
    minHeight: 44,
    flexDirection: "row",
    gap: 9,
    alignItems: "center",
    marginTop: 8,
  },
  learning: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: c.green,
    borderRadius: 16,
    minHeight: 128,
  },
  learningCopy: { flex: 1, minWidth: 0, paddingLeft: 18, paddingVertical: 14 },
  learningTitle: { fontFamily: f.bold, fontSize: 22, lineHeight: 29, color: c.white },
  learningProgress: { fontSize: 13, lineHeight: 20, color: "#E6F0F0", marginTop: 4 },
  learningAction: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  learningActionText: { flexShrink: 1, fontSize: 14, lineHeight: 20, fontFamily: f.medium, color: c.white },
  learningIllustration: { position: "absolute", right: 3, bottom: 4 },
  videoSection: { marginHorizontal: -20, marginTop: 28, backgroundColor: c.lavender },
  academySection: { marginHorizontal: -20, marginTop: 30, backgroundColor: c.white },
  fullBleedHeading: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 16, fontSize: 24, lineHeight: 32, fontFamily: f.bold, letterSpacing: -0.4 },
  videoCopy: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 22 },
  feature: { backgroundColor: c.white },
  featureImage: { width: "100%", aspectRatio: 1.6 },
  featureText: { padding: 20, paddingBottom: 10 },
  musicCover: { width: 72, height: 72, borderRadius: 8, flexShrink: 0 },
  musicRow: { flexDirection: "row", alignItems: "center", gap: 14, padding: 12, borderRadius: 16, backgroundColor: c.white },
  musicTitle: { fontFamily: f.bold, fontSize: 17, lineHeight: 24 },
  videoCover: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: c.green,
    alignItems: "center",
    justifyContent: "center",
  },
  videoPlay: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(37,45,48,0.78)",
  },
  videoDuration: {
    position: "absolute",
    right: 12,
    bottom: 10,
    backgroundColor: "rgba(37,45,48,0.8)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 5,
  },
  musicMeta: { fontSize: 13, lineHeight: 21, color: c.muted, marginTop: 4 },
  allProjects: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: c.line,
    paddingVertical: 21,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
