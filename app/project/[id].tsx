import { useEffect, useRef, useState } from "react";
import { View, StyleSheet, TextInput } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import {
  Page,
  Type,
  Empty,
  Button,
  Section,
  Icon,
} from "../../src/ui/components";
import { media } from "../../src/content/catalog";
import { colors as c, fonts as f } from "../../src/ui/theme";
import { useAppState } from "../../src/state";
import { WearProduct } from "../../src/components/WearProduct";
const projects = {
  wear: { title: "Одежда HAMILIYA", image: media.wear },
  trips: {
    title: "Путешествия",
    image: require("../../assets/images/journey-group.jpg"),
  },
  consultations: { title: "Консультации", image: media.irina },
  "sacred-atlas": {
    title: "Сакральный Атлас",
    image: require("../../assets/images/journey-place.jpg"),
  },
  atlas: {
    title: "Сакральный Атлас",
    image: require("../../assets/images/journey-place.jpg"),
  },
  "academy-shop": { title: "Магазин академии", image: media.game },
  volunteer: { title: "Стать волонтёром", image: media.academy },
};
export function generateStaticParams() {
  return Object.keys(projects).map((id) => ({ id }));
}
function Interest({ kind }: { kind: "trips" | "consultations" }) {
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const readVersion = useRef(0);
  const { feedback } = useAppState();
  const key = `demo.project.interest.v1.${kind}`;
  const load = () => {
    const version = ++readVersion.current;
    setReady(false);
    setError("");
    void AsyncStorage.getItem(key)
      .then((value) => {
        if (readVersion.current !== version) return;
        setText(value?.slice(0, 2000) ?? "");
        setSaved(Boolean(value));
        setReady(true);
      })
      .catch(() => {
        if (readVersion.current === version)
          setError("Не удалось загрузить заметку. Попробуйте ещё раз.");
      });
  };
  useEffect(() => {
    load();
    return () => {
      readVersion.current += 1;
    };
  }, [key]);
  const save = async () => {
    if (!ready || saving || !text.trim()) return;
    setSaving(true);
    setError("");
    try {
      await AsyncStorage.setItem(key, text.trim());
      setSaved(true);
      feedback();
    } catch {
      setError("Не удалось сохранить заметку. Попробуйте ещё раз.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <Section
      title={kind === "trips" ? "Что вам интересно?" : "Тема консультации"}
    >
      <Type style={s.caption}>Личная заметка на этом устройстве</Type>
      <TextInput
        value={text}
        onChangeText={(value) => {
          setText(value);
          setSaved(false);
        }}
        multiline
        maxLength={2000}
        editable={ready && !saving}
        textAlignVertical="top"
        accessibilityLabel={
          kind === "trips"
            ? "Мой интерес к путешествиям"
            : "Моя тема консультации"
        }
        placeholder={
          kind === "trips"
            ? "Место, формат поездки или мой вопрос…"
            : "О чём я хочу поговорить…"
        }
        placeholderTextColor={c.muted}
        style={s.input}
      />
      {saved && (
        <View style={s.saved}>
          <Icon name="check" size={20} color={c.green} />
          <Type style={s.savedText}>
            Сохранено в ваших планах на этом устройстве
          </Type>
        </View>
      )}
      {error ? (
        <View accessibilityRole="alert" style={s.error}>
          <Type style={s.caption}>{error}</Type>
          {!ready && (
            <View style={{ marginTop: 12 }}>
              <Button secondary onPress={load}>
                Попробовать ещё раз
              </Button>
            </View>
          )}
        </View>
      ) : null}
      <View style={{ marginTop: 17 }}>
        <Button
          icon="bookmark"
          disabled={!ready || saving || !text.trim()}
          onPress={() => void save()}
        >
          {saving
            ? "Сохраняем…"
            : saved
              ? "Сохранить изменения"
              : "Сохранить в мои планы"}
        </Button>
      </View>
    </Section>
  );
}
export default function ProjectDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const project =
    typeof id === "string" && Object.hasOwn(projects, id)
      ? projects[id as keyof typeof projects]
      : undefined;
  if (!project)
    return (
      <Page back>
        <Empty
          title="Проект не найден"
          text="Выберите направление в разделе «Проекты»."
          action="К проектам"
          onPress={() => router.replace("/projects")}
        />
      </Page>
    );
  const atlas = id === "sacred-atlas" || id === "atlas";
  if (id === "academy-shop" || id === "volunteer")
    return (
      <Page back title={project.title}>
        <Type style={{ color: c.muted }}>Скоро</Type>
      </Page>
    );
  if (id === "wear")
    return (
      <Page back title={project.title}>
        <WearProduct />
      </Page>
    );
  return (
    <Page back title={project.title}>
      <Image
        source={project.image}
        contentFit="cover"
        contentPosition={id === "consultations" ? "top" : "center"}
        style={s.photo}
      />
      {atlas ? (
        <>
          <Type style={s.body}>
            Места, описания и карта собраны в одном разделе. Можно открыть место
            из списка или выбрать его на схеме.
          </Type>

          <Button onPress={() => router.push("/sacred-atlas")}>
            Исследовать Атлас
          </Button>
          <Section title="Об Атласе">
            <Type>
              Три справки о местах доступны бесплатно. Авторский Атлас
              Нейрохамилии появится здесь позже.
            </Type>
          </Section>
        </>
      ) : id === "trips" ? (
        <>
          <Type style={s.body}>
            Энерджитрипы — направление Академии Хамилия. В материалах проекта
            представлены групповые поездки и фотографии участников.
          </Type>
          <View style={s.info}>
            <Type style={s.infoTitle}>Знакомство с направлением</Type>
            <Type style={s.infoText}>
              Сохраните место, которое вам интересно, или вопрос о путешествиях.
              Здесь нет набора на конкретную поездку, дат и бронирования.
            </Type>
          </View>
          <Interest kind="trips" />
          <Section title="Посмотреть места">
            <Button
              secondary
              icon="grid"
              onPress={() => router.push("/sacred-atlas")}
            >
              Открыть Атлас
            </Button>
          </Section>
        </>
      ) : (
        <>
          <Type style={s.body}>
            Консультации с Хамилией — отдельное направление проекта. Можно
            заранее сформулировать вопрос и сохранить его для себя.
          </Type>
          <View style={s.info}>
            <Type style={s.infoTitle}>Начните с темы</Type>
            <Type style={s.infoText}>
              Запишите, что вы хотели бы обсудить. Заметка сохранится на этом
              устройстве. Запись на консультацию пока недоступна.
            </Type>
          </View>
          <Interest kind="consultations" />
        </>
      )}
    </Page>
  );
}
const s = StyleSheet.create({
  photo: { width: "100%", aspectRatio: 1.5, borderRadius: 12 },
  body: { marginTop: 23, marginBottom: 23, fontSize: 16, lineHeight: 27 },
  caption: { fontSize: 13, lineHeight: 21, color: c.muted },
  info: { backgroundColor: c.white, padding: 20, borderRadius: 12 },
  infoTitle: {
    fontSize: 18,
    lineHeight: 27,
    fontFamily: f.bold,
    marginBottom: 8,
  },
  infoText: { fontSize: 15, lineHeight: 25, color: c.muted },
  input: {
    minHeight: 150,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.white,
    borderRadius: 10,
    padding: 16,
    fontSize: 16,
    lineHeight: 26,
    color: c.ink,
    fontFamily: f.body,
  },
  saved: {
    marginTop: 16,
    padding: 14,
    backgroundColor: c.sage,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  savedText: { flex: 1, color: c.green, fontSize: 14, lineHeight: 23 },
  error: {
    marginTop: 15,
    padding: 15,
    borderRadius: 8,
    backgroundColor: c.sand,
  },
});
