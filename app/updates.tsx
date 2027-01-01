import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Page, Type, Tap, Icon, Button, Empty } from "../src/ui/components";
import { media } from "../src/content/catalog";
import { colors as c, fonts as f } from "../src/ui/theme";
import { APP_VERSION } from "../src/release";

const updates = [
  {
    id: "learning",
    tag: "ОБУЧЕНИЕ",
    title: "Курс, видео и личные заметки",
    image: media.academy,
    intro: "Смотрите уроки и возвращайтесь к обучению с нужного места.",
    body: [
      "В разделе «Мои курсы и практики» собраны семь видеочастей открытого тренировочного урока «Любовь — система жизни». Смотрите видео, записывайте мысли и отмечайте пройденные части.",
      "После завершения доступен следующий шаг. Заметки, прогресс и выбранный план занятий сохраняются на этом устройстве.",
    ],
    action: "Открыть обучение",
    path: "/learning",
  },
  {
    id: "atlas",
    tag: "МЕСТА",
    title: "Откройте подборку мест",
    image: require("../assets/images/journey-place.jpg"),
    intro: "Список мест, карточки и схема в одном разделе.",
    body: [
      "В подборке можно искать место по названию или региону, переключаться между списком и схемой и открывать подробную карточку.",
      "Здесь собраны географические справки об Алтае, Телецком озере и Кайласе. Авторский Атлас Нейрохамилии появится здесь позже.",
    ],
    action: "Открыть подборку",
    path: "/sacred-atlas",
  },
  {
    id: "saved",
    tag: "МАТЕРИАЛЫ",
    title: "Оставьте интересное под рукой",
    image: media.game,
    intro: "Сохраняйте книги и материалы, чтобы вернуться к ним позже.",
    body: [
      "В разделе «Знания» собраны книги, статьи и знакомство с Академией. Найдите нужную тему или выберите подходящий формат.",
      "Нажмите на закладку у материала. Сохранённое появится в разделе «Профиль» на этом устройстве.",
    ],
    action: "Открыть знания",
    path: "/knowledge",
  },
] as const;
export default function Updates() {
  const { article } = useLocalSearchParams<{ article?: string }>();
  const selected = updates.find((item) => item.id === article);
  if (article && !selected)
    return (
      <Page back title="Новости и обновления">
        <Empty
          title="Публикация не найдена"
          text="Вернитесь к ленте обновлений."
          action="К ленте"
          onPress={() => router.replace("/updates")}
        />
      </Page>
    );
  if (selected)
    return (
      <Page back title={selected.title}>
        <Type style={s.version}>{`Версия ${APP_VERSION}`}</Type>
        <Image source={selected.image} contentFit="cover" style={s.hero} />
        {selected.body.map((paragraph) => (
          <Type key={paragraph} style={s.paragraph}>
            {paragraph}
          </Type>
        ))}
        <View style={{ marginTop: 24 }}>
          <Button onPress={() => router.push(selected.path)}>
            {selected.action}
          </Button>
        </View>
        <View style={{ marginTop: 12 }}>
          <Button
            secondary
            icon="bell"
            onPress={() => router.replace("/updates")}
          >
            Все обновления
          </Button>
        </View>
      </Page>
    );
  return (
    <Page
      back
      title="Новости и обновления"
      subtitle="Материалы и возможности приложения"
    >
      <Type style={s.version}>{`Версия ${APP_VERSION}`}</Type>
      {updates.map((item) => (
        <Tap
          key={item.id}
          label={`Читать: ${item.title}`}
          onPress={() =>
            router.push({ pathname: "/updates", params: { article: item.id } })
          }
        >
          <View style={s.card}>
            <Image
              source={item.image}
              contentFit={item.id === "saved" ? "contain" : "cover"}
              style={s.photo}
            />
            <View style={s.cardBody}>
              <Type style={s.tag}>{item.tag}</Type>
              <Type style={s.title}>{item.title}</Type>
              <Type style={s.intro}>{item.intro}</Type>
              <View style={s.read}>
                <Type style={s.readText}>Читать</Type>
                <Icon name="arrow" size={19} color={c.green} />
              </View>
            </View>
          </View>
        </Tap>
      ))}
    </Page>
  );
}
const s = StyleSheet.create({
  version: { color: c.muted, fontSize: 12, lineHeight: 20, marginBottom: 16 },
  card: {
    backgroundColor: c.white,
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 20,
  },
  photo: { width: "100%", aspectRatio: 2, backgroundColor: c.sage },
  cardBody: { padding: 19 },
  tag: {
    color: c.muted,
    fontSize: 11,
    lineHeight: 18,
    fontFamily: f.bold,
    letterSpacing: 0.7,
  },
  title: { fontFamily: f.bold, fontSize: 21, lineHeight: 29, marginTop: 7 },
  intro: { fontSize: 15, lineHeight: 24, color: c.muted, marginTop: 8 },
  read: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
    minHeight: 30,
  },
  readText: {
    color: c.green,
    fontSize: 14,
    lineHeight: 22,
    fontFamily: f.bold,
  },
  hero: { width: "100%", aspectRatio: 1.75, borderRadius: 12, marginBottom: 7 },
  paragraph: { fontSize: 16, lineHeight: 27, marginTop: 18 },
});
