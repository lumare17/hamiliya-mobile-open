import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import {
  Page,
  Type,
  Tap,
  Icon,
  Section,
  type IconName,
} from "../../src/ui/components";
import { colors as c, fonts as f } from "../../src/ui/theme";
import { media } from "../../src/content/catalog";
import { destinations as d } from "../../src/content/destinations";
import { getWallpaper } from "../../src/content/wallpapers";
import { openLibrary, openProjectDestination } from "../../src/navigation";
const entries = [
  {
    title: "Книги",
    subtitle: "Ирина Чикунова",
    image: media.game,
    book: true,
    action: () => openLibrary({ kind: "Книги" }),
  },
  {
    title: "Одежда",
    subtitle: "Коллекция HAMILIYA",
    image: media.wear,
    action: () => router.push("/project/wear"),
  },
  {
    title: "Академия",
    subtitle: "Обучение",
    image: require("../../assets/images/academy-session.jpg"),
    action: () => router.push("/material/academy"),
  },
  {
    title: "Курсы и практики",
    subtitle: "Учебный кабинет",
    image: media.academy,
    action: () => router.push("/learning"),
  },
  {
    title: "Путешествия",
    subtitle: "Энерджитрипы",
    image: require("../../assets/images/journey-group.jpg"),
    action: () => router.push("/project/trips"),
  },
  {
    title: "Консультации",
    subtitle: "Информация и запись",
    image: media.irina,
    action: () => router.push("/project/consultations"),
  },
  {
    title: "Магазин академии",
    subtitle: "Скоро",
    image: require("../../assets/wallpaper-sources/academy-symbol-original.png"),
    book: true,
    action: () => router.push("/project/academy-shop"),
  },
  {
    title: "Стать волонтёром",
    subtitle: "Скоро",
    image: require("../../assets/wallpaper-sources/community-lake-original.jpg"),
    action: () => router.push("/project/volunteer"),
  },
  {
    title: "Обои",
    subtitle: "Фоны для телефона",
    image: getWallpaper("pearl-ribbon")!.thumbnail,
    action: () => router.push("/wallpapers"),
  },
];
export default function Projects() {
  const open = openProjectDestination;
  return (
    <Page title="Проекты Хамилии">
      <View style={styles.grid}>
        {entries.map((item) => (
          <Tap
            key={item.title}
            onPress={item.action}
            label={item.title}
            style={styles.card}
          >
            <View style={styles.art}>
              <Image
                source={item.image}
                contentFit={item.book ? "contain" : "cover"}
                contentPosition="top"
                style={[
                  { width: "100%", height: "100%" },
                  item.book && { width: "64%", height: "86%" },
                ]}
              />
            </View>
            <Type style={styles.name}>{item.title}</Type>
            <Type style={styles.description}>{item.subtitle}</Type>
          </Tap>
        ))}
      </View>
      <Section title="Нейрохамилия">
        <Tap
          label="Перейти в Нейрохамилию"
          onPress={() => router.push("/neuro")}
        >
          <View style={styles.neuro}>
            <Image
              source={media.symbol}
              style={{ width: 49, height: 49 }}
              contentFit="contain"
            />
            <View style={{ flex: 1 }}>
              <Type style={{ fontSize: 17, fontFamily: f.bold }}>
                Нейроассистенты Хамилии
              </Type>
              <Type style={{ color: c.muted, fontSize: 14, marginTop: 3 }}>
                Диалоги с нейроассистентами
              </Type>
            </View>
            <Icon name="arrow" size={21} />
          </View>
        </Tap>
        {[
          {
            title: "Сакральный Атлас",
            sub: "Места и маршруты",
            icon: "grid",
            url: d.sacredAtlas,
          },
          {
            title: "Нейро-Шеф-Повар",
            sub: "Инструмент Нейрохамилии",
            icon: "heart",
            url: d.neuro,
          },
          {
            title: "Хамилия Код",
            sub: "Инструмент Нейрохамилии",
            icon: "grid",
            url: d.neuro,
          },
          {
            title: "Музыка",
            sub: "Раздел Нейрохамилии",
            icon: "heart",
            url: d.music,
          },
          {
            title: "Новости Хамилии",
            sub: "Публикации проекта",
            icon: "bell",
            url: d.news,
          },
          {
            title: "Открытые знания",
            sub: "Информационный центр",
            icon: "book",
            url: d.knowledge,
          },
        ].map((item) => (
          <Tap
            key={item.title}
            label={item.title}
            onPress={() =>
              item.title === "Нейро-Шеф-Повар"
                ? router.push({
                    pathname: "/chat",
                    params: { assistant: "chef" },
                  })
                : item.title === "Хамилия Код"
                  ? router.push({
                      pathname: "/service",
                      params: { kind: "codes" },
                    })
                  : open(item.url)
            }
          >
            <View style={styles.row}>
              <View style={styles.rowIcon}>
                <Icon name={item.icon as IconName} size={23} color={c.green} />
              </View>
              <View style={{ flex: 1 }}>
                <Type style={{ fontFamily: f.bold, fontSize: 16 }}>
                  {item.title}
                </Type>
                <Type style={{ color: c.muted, fontSize: 13, marginTop: 2 }}>
                  {item.sub}
                </Type>
              </View>
              <Icon name="chevron" size={18} color={c.muted} />
            </View>
          </Tap>
        ))}
      </Section>
      <Section title="Другие направления">
        {[
          {
            title: "Подарочные сертификаты",
            url: "https://hamiliya-academy.ru/certificate",
          },
          {
            title: "Калькулятор цифровых значений",
            url: "https://hamiliya.global/calculate-digital-values/",
          },
          {
            title: "HAMILIYA NUTRITION",
            url: "https://t.me/hamiliya_nutrition",
          },
        ].map((item) => (
          <Tap
            key={item.title}
            label={item.title}
            onPress={() => open(item.url)}
          >
            <View style={styles.row}>
              <Type style={{ flex: 1, fontSize: 16, fontFamily: f.medium }}>
                {item.title}
              </Type>
              <Icon name="chevron" size={18} color={c.muted} />
            </View>
          </Tap>
        ))}
      </Section>
    </Page>
  );
}
const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 18, rowGap: 24 },
  card: { width: "46%", flexGrow: 1, maxWidth: "49%" },
  art: {
    width: "100%",
    aspectRatio: 1.15,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: c.white,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { fontFamily: f.bold, fontSize: 16, lineHeight: 23, marginTop: 10 },
  description: { fontSize: 13, lineHeight: 20, color: c.muted, marginTop: 3 },
  neuro: {
    padding: 18,
    borderRadius: 12,
    backgroundColor: c.white,
    flexDirection: "row",
    gap: 13,
    alignItems: "center",
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderColor: c.line,
  },
  rowIcon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
