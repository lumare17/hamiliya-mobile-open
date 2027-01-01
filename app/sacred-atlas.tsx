import { useState } from "react";
import { View, TextInput, StyleSheet, ScrollView } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import Svg, { Path, Circle } from "react-native-svg";
import {
  Page,
  Type,
  Tap,
  Icon,
  Button,
  Section,
  Empty,
} from "../src/ui/components";
import { colors as c, fonts as f } from "../src/ui/theme";

// Public geographic references; the authored Neurohamiliya Atlas is separate.
// Geography: https://whc.unesco.org/en/list/768/ and
// https://lib.icimod.org/records/h4kw3-xsh64 (checked 22 October 2026).
const places = [
  {
    id: "altai",
    name: "Алтай",
    region: "Россия · Южная Сибирь",
    type: "Горы",
    preview: "Горный регион и природные территории.",
    text: "Алтай — горный регион Южной Сибири. Часть его природных территорий объединена в объект Всемирного наследия ЮНЕСКО «Золотые горы Алтая».",
    source:
      "Географическая справка: UNESCO World Heritage Centre, Golden Mountains of Altai.",
    color: c.sage,
    x: 24,
    y: 30,
  },
  {
    id: "teletskoye",
    name: "Телецкое озеро",
    region: "Россия · Республика Алтай",
    type: "Озеро",
    preview: "Озеро среди гор Алтая.",
    text: "Алтайский заповедник и охранная зона Телецкого озера входят в объект Всемирного наследия ЮНЕСКО «Золотые горы Алтая».",
    source:
      "Географическая справка: UNESCO World Heritage Centre, Golden Mountains of Altai.",
    color: c.blue,
    x: 67,
    y: 40,
  },
  {
    id: "kailash",
    name: "Кайлас",
    region: "Китай · Тибет",
    type: "Гора",
    preview: "Гора и культурный ландшафт Тибета.",
    text: "Кайлас находится на юго-западе Тибета, в Китае. Гора и соседнее озеро Манасаровар связаны с паломническими традициями нескольких религий.",
    source:
      "Географическая справка: ICIMOD, Guidelines for Travelling Responsibly in the Kailash Sacred Landscape.",
    color: c.lavender,
    x: 48,
    y: 74,
  },
] as const;
type Place = (typeof places)[number];

function PlaceArt({
  place,
  compact = false,
}: {
  place: Place;
  compact?: boolean;
}) {
  const lake = place.id === "teletskoye";
  return (
    <View
      style={[
        styles.art,
        { backgroundColor: place.color },
        compact && { width: 76, height: 80, borderRadius: 8 },
      ]}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 320 160"
        preserveAspectRatio="xMidYMid slice"
      >
        <Circle cx={237} cy={41} r={18} fill={c.white} opacity={0.85} />
        <Path
          d="M-12 145 70 50 122 105 193 20 285 126 336 71V190H-12Z"
          fill={c.green}
          opacity={0.14}
        />
        <Path
          d="m-10 160 105-86 59 61 59-45 124 80Z"
          fill={c.green}
          opacity={0.25}
        />
        <Path
          d="m166 55 27-35 28 33-24-9-12 11Z"
          fill={c.white}
          opacity={0.85}
        />
        {lake && (
          <Path
            d="M5 142c51-27 83-13 130-21 53-11 102-4 188 17v32H0Z"
            fill="#9FBBC7"
          />
        )}
      </Svg>
    </View>
  );
}
function MapScheme({
  selected,
  onSelect,
  items = places,
}: {
  selected?: string;
  onSelect: (place: Place) => void;
  items?: readonly Place[];
}) {
  return (
    <>
      <View style={styles.map}>
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 360 280"
          preserveAspectRatio="none"
        >
          <Path
            d="M-30 100C70 15 80 129 175 46s157-35 220 6M-20 147C52 51 103 179 197 91s144-25 198 8M-18 199C55 100 128 215 215 141s119-9 180-2M-10 249C81 157 153 267 246 195s112 9 149 6"
            fill="none"
            stroke="#C6D2CE"
            strokeWidth={1.4}
          />
          <Path
            d="M80-20c-36 66 47 94 17 157S29 213 78 303M255-20c53 61-18 126 8 172s33 83 17 151"
            fill="none"
            stroke="#D6DFDC"
            strokeWidth={15}
          />
        </Svg>
        {items.map((place) => {
          return (
            <Tap
              key={place.id}
              label={place.name}
              onPress={() => onSelect(place)}
              style={{
                position: "absolute",
                left: `${place.x}%`,
                top: `${place.y}%`,
                transform: [{ translateX: -25 }, { translateY: -24 }],
              }}
            >
              <View style={styles.markerGroup}>
                <View
                  style={[
                    styles.marker,
                    selected === place.id && {
                      borderColor: c.white,
                      borderWidth: 3,
                    },
                  ]}
                >
                  <Icon name="grid" size={18} color={c.white} />
                </View>
                <View style={styles.mapLabel}>
                  <Type style={styles.mapLabelText}>{place.name}</Type>
                </View>
              </View>
            </Tap>
          );
        })}
      </View>
      <Type style={styles.mapCaption}>
        Схема расположения. Положение меток условное, для навигации не
        используется.
      </Type>
    </>
  );
}
export default function SacredAtlas() {
  const { place: placeId } = useLocalSearchParams<{ place?: string }>();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Все");
  const [mode, setMode] = useState("Список");
  const selected = places.find((place) => place.id === placeId);
  const open = (place: Place) =>
    router.push({ pathname: "/sacred-atlas", params: { place: place.id } });
  if (placeId && !selected)
    return (
      <Page back title="Подборка мест">
        <Empty
          title="Место не найдено"
          text="Вернитесь к подборке мест."
          action="К местам"
          onPress={() => router.replace("/sacred-atlas")}
        />
      </Page>
    );
  if (selected) {
    return (
      <Page back title={selected.name} subtitle={selected.region}>
        <PlaceArt place={selected} />
        <View style={styles.detailMeta}>
          <Type style={styles.tag}>{selected.type}</Type>
          <Type style={styles.tag}>Географическая справка</Type>
        </View>
        <Type style={styles.detailText}>{selected.text}</Type>
        <Type style={styles.source}>{selected.source}</Type>
        <Section title="Схема расположения">
          <MapScheme selected={selected.id} onSelect={open} />
        </Section>
        <View style={{ marginTop: 24 }}>
          <Button
            secondary
            icon="grid"
            onPress={() => router.replace("/sacred-atlas")}
          >
            Все места
          </Button>
        </View>
      </Page>
    );
  }
  const normalized = query.trim().toLocaleLowerCase("ru").replace(/ё/g, "е");
  const filtered = places.filter((place) => {
    const matches = `${place.name} ${place.region} ${place.type}`
      .toLocaleLowerCase("ru")
      .replace(/ё/g, "е")
      .includes(normalized);
    return (
      matches &&
      (filter === "Все" ||
        (filter === "Горы" ? place.type !== "Озеро" : place.type === "Озеро"))
    );
  });
  return (
    <Page back title="Подборка мест" subtitle="Географические справки">
      <Type style={[styles.footer, { marginTop: 0, marginBottom: 18 }]}>
        Авторский Атлас Нейрохамилии появится здесь позже.
      </Type>
      <View style={styles.search}>
        <Icon name="search" color={c.muted} size={20} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Название или регион"
          placeholderTextColor={c.muted}
          accessibilityLabel="Поиск места"
          style={styles.input}
        />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filters}
      >
        {["Все", "Горы", "Озёра"].map((item) => (
          <Tap
            key={item}
            label={item}
            selected={filter === item}
            onPress={() => setFilter(item)}
          >
            <View
              style={[styles.filter, filter === item && styles.activeFilter]}
            >
              <Type
                style={[
                  styles.filterText,
                  filter === item && { color: c.white },
                ]}
              >
                {item}
              </Type>
            </View>
          </Tap>
        ))}
      </ScrollView>
      <View style={styles.modeRow}>
        <Type style={styles.result}>Найдено: {filtered.length}</Type>
        <View style={styles.modes}>
          {["Список", "Схема"].map((item) => (
            <Tap
              key={item}
              label={item}
              selected={mode === item}
              onPress={() => setMode(item)}
            >
              <View
                style={[
                  styles.mode,
                  mode === item && { backgroundColor: c.white },
                ]}
              >
                <Type
                  style={[styles.modeText, mode === item && { color: c.ink }]}
                >
                  {item}
                </Type>
              </View>
            </Tap>
          ))}
        </View>
      </View>
      {mode === "Схема" && (
        <View style={{ marginBottom: 20 }}>
          <MapScheme onSelect={open} items={filtered} />
        </View>
      )}
      {filtered.length ? (
        <View style={styles.list}>
          {filtered.map((place, index) => (
            <Tap
              key={place.id}
              label={`Открыть ${place.name}`}
              onPress={() => open(place)}
            >
              <View
                style={[
                  styles.row,
                  index > 0 && { borderTopWidth: 1, borderColor: c.line },
                ]}
              >
                <PlaceArt place={place} compact />
                <View style={{ flex: 1 }}>
                  <Type style={styles.placeTitle}>{place.name}</Type>
                  <Type style={styles.placeRegion}>{place.region}</Type>
                  <Type style={styles.placeAccess}>{place.type}</Type>
                </View>
                <Icon name="chevron" color={c.green} size={20} />
              </View>
            </Tap>
          ))}
        </View>
      ) : (
        <Empty
          title="Место не найдено"
          text="Попробуйте другое название или выберите все места."
          action="Сбросить поиск"
          onPress={() => {
            setQuery("");
            setFilter("Все");
          }}
        />
      )}
      <Type style={styles.footer}>
        Три места: Алтай, Телецкое озеро и Кайлас. Источники указаны в
        карточках.
      </Type>
    </Page>
  );
}
const styles = StyleSheet.create({
  search: {
    backgroundColor: c.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.line,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    gap: 10,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    paddingVertical: 12,
    fontSize: 16,
    lineHeight: 24,
    fontFamily: f.body,
    color: c.ink,
  },
  filters: { gap: 8, paddingVertical: 17 },
  filter: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: c.line,
  },
  activeFilter: { backgroundColor: c.green, borderColor: c.green },
  filterText: { fontSize: 14, lineHeight: 22, fontFamily: f.medium },
  modeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 17,
    flexWrap: "wrap",
  },
  result: { color: c.muted, fontSize: 13, lineHeight: 21 },
  modes: {
    flexDirection: "row",
    borderRadius: 8,
    padding: 3,
    backgroundColor: c.sage,
  },
  mode: {
    minHeight: 48,
    minWidth: 71,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  modeText: {
    color: c.muted,
    fontSize: 13,
    lineHeight: 20,
    fontFamily: f.medium,
  },
  list: { backgroundColor: c.white, borderRadius: 12, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 13, padding: 15 },
  art: { width: "100%", aspectRatio: 2, borderRadius: 12, overflow: "hidden" },
  placeTitle: { fontFamily: f.bold, fontSize: 16, lineHeight: 24 },
  placeRegion: { color: c.muted, fontSize: 13, lineHeight: 21, marginTop: 3 },
  placeAccess: {
    color: c.green,
    fontFamily: f.medium,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },
  map: {
    height: 284,
    width: "100%",
    backgroundColor: "#E8EEEB",
    borderRadius: 12,
    overflow: "hidden",
  },
  markerGroup: { alignItems: "center", minWidth: 50, minHeight: 48 },
  marker: {
    backgroundColor: c.green,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  mapLabel: {
    backgroundColor: c.white,
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 5,
  },
  mapLabelText: { fontSize: 12, lineHeight: 19, fontFamily: f.bold },
  mapCaption: { fontSize: 12, lineHeight: 20, color: c.muted, marginTop: 10 },
  detailMeta: {
    flexDirection: "row",
    gap: 10,
    marginTop: 15,
    flexWrap: "wrap",
  },
  tag: {
    color: c.green,
    fontSize: 13,
    lineHeight: 21,
    backgroundColor: c.sage,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 5,
  },
  detailText: { marginTop: 21, fontSize: 16, lineHeight: 27 },
  source: { fontSize: 12, lineHeight: 20, color: c.muted, marginTop: 15 },
  locked: {
    backgroundColor: c.sage,
    borderRadius: 12,
    padding: 20,
    marginTop: 23,
  },
  lockTitle: {
    fontSize: 21,
    lineHeight: 29,
    fontFamily: f.bold,
    marginTop: 14,
  },
  lockText: {
    color: c.muted,
    fontSize: 15,
    lineHeight: 24,
    marginTop: 8,
    marginBottom: 20,
  },
  footer: { color: c.muted, fontSize: 13, lineHeight: 21, marginTop: 24 },
});
