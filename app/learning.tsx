import { useCallback, useState } from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { Page, Type, Button, Section, Tap, Icon } from "../src/ui/components";
import { colors as c, fonts as f } from "../src/ui/theme";
import { media } from "../src/content/catalog";
import { useAppState } from "../src/state";
import {
  demoCourse,
  demoLessons,
  demoDays,
  demoTimes,
  previousLessonNames,
  type DemoLessonId,
} from "../src/content/demo-learning";
import {
  emptyDemoLearning,
  loadDemoLearning,
  updateDemoLearning,
  nextDemoLesson,
  type DemoLearning,
} from "../src/state/demo-learning";

export default function Learning() {
  const [state, setState] = useState(emptyDemoLearning);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const { feedback } = useAppState();
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setReady(false);
      loadDemoLearning()
        .then((value) => {
          if (active) {
            setState(value);
            setError("");
            setReady(true);
          }
        })
        .catch(() => {
          if (active)
            setError(
              "Не удалось загрузить прогресс. Попробуйте открыть раздел ещё раз.",
            );
        });
      return () => {
        active = false;
      };
    }, [reload]),
  );
  const openLesson = (id: DemoLessonId) => {
    feedback();
    router.push({ pathname: "/lesson", params: { id } });
  };
  const savePlan = async (update: (value: DemoLearning) => DemoLearning) => {
    setSaving(true);
    setError("");
    try {
      setState(await updateDemoLearning(update));
      feedback();
    } catch {
      setError("Не удалось сохранить план занятий. Попробуйте ещё раз.");
    } finally {
      setSaving(false);
    }
  };
  const count = state.completed.length;
  const percent = Math.round((count / demoLessons.length) * 100);
  const current = nextDemoLesson(state);
  const currentLesson = demoLessons.find((lesson) => lesson.id === current)!;
  return (
    <Page back title="Мои курсы и практики">
      <View style={styles.course}>
        <Image source={media.academy} contentFit="cover" style={styles.photo} />
        <View style={styles.courseBody}>
          <View style={styles.badge}>
            <Type style={styles.badgeText}>ОТКРЫТЫЙ КУРС</Type>
          </View>
          <Type display accessibilityRole="header" style={styles.title}>
            {demoCourse.title}
          </Type>
          <Type style={styles.topic}>{demoCourse.topic}</Type>
          <Type style={styles.muted}>{demoCourse.description}</Type>
          <View style={styles.progressLabel}>
            <Type style={styles.small}>
              {ready
                ? `${count} из ${demoLessons.length} частей пройдено`
                : "Загружаем прогресс…"}
            </Type>
            <Type style={[styles.small, { fontFamily: f.bold }]}>
              {ready ? `${percent}%` : ""}
            </Type>
          </View>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Прогресс тренировочного курса"
            accessibilityValue={{ min: 0, max: 100, now: percent }}
            style={styles.track}
          >
            <View style={[styles.fill, { width: `${percent}%` }]} />
          </View>
          <Button disabled={!ready} onPress={() => openLesson(current)}>
            {count === demoLessons.length
              ? "Повторить курс"
              : state.started
                ? "Продолжить курс"
                : "Начать курс"}
          </Button>
          {count < demoLessons.length && (
            <Type style={styles.continueText}>
              Далее: {currentLesson.title}
            </Type>
          )}
        </View>
      </View>
      {error ? (
        <View accessibilityRole="alert" style={styles.error}>
          <Type style={styles.small}>{error}</Type>
          <View style={{ marginTop: 12 }}>
            <Button secondary onPress={() => setReload((value) => value + 1)}>
              Повторить загрузку
            </Button>
          </View>
        </View>
      ) : null}
      <Section title="Программа">
        <Type style={[styles.muted, { marginBottom: 14 }]}>
          Семь видеочастей из официального тренировочного урока, в исходном
          порядке.
        </Type>
        <View style={styles.list}>
          {demoLessons.map((lesson, index) => {
            const done = state.completed.includes(lesson.id);
            return (
              <Tap
                key={lesson.id}
                disabled={!ready}
                label={`${index + 1}. ${lesson.title}${done ? ", пройден" : ""}`}
                onPress={() => openLesson(lesson.id)}
              >
                <View style={[styles.lessonRow, index > 0 && styles.border]}>
                  <View
                    style={[
                      styles.number,
                      done && { backgroundColor: c.green },
                    ]}
                  >
                    {done ? (
                      <Icon name="check" size={20} color={c.white} />
                    ) : (
                      <Type style={{ fontFamily: f.bold, color: c.green }}>
                        {index + 1}
                      </Type>
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Type style={styles.lessonTitle}>{lesson.title}</Type>
                    <Type style={styles.small}>
                      {done
                        ? "Пройдено"
                        : `Часть ${index + 1} · ${lesson.type}`}
                    </Type>
                  </View>
                  <Icon name="chevron" size={20} color={c.muted} />
                </View>
              </Tap>
            );
          })}
        </View>
      </Section>
      <Section
        title="План на неделю"
        action={editing ? "Готово" : "Изменить"}
        onPress={() => setEditing(!editing)}
      >
        <View style={styles.schedule}>
          <Type style={styles.lessonTitle}>
            {state.days.length
              ? state.days.map((day) => demoDays[day]).join(", ")
              : "Без выбранных дней"}{" "}
            · {state.time.toLowerCase()}
          </Type>
          {editing && (
            <>
              <Type style={[styles.small, { marginTop: 14, marginBottom: 10 }]}>
                Выберите удобные дни
              </Type>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 7 }}
              >
                {demoDays.map((day, index) => (
                  <Tap
                    key={day}
                    label={day}
                    selected={state.days.includes(index)}
                    disabled={!ready || saving}
                    onPress={() =>
                      void savePlan((value) => ({
                        ...value,
                        days: value.days.includes(index)
                          ? value.days.filter((item) => item !== index)
                          : [...value.days, index].sort(),
                      }))
                    }
                  >
                    <View
                      style={[
                        styles.day,
                        state.days.includes(index) && styles.choiceSelected,
                      ]}
                    >
                      <Type
                        style={[
                          styles.choiceText,
                          state.days.includes(index) && { color: c.white },
                        ]}
                      >
                        {day}
                      </Type>
                    </View>
                  </Tap>
                ))}
              </ScrollView>
              <View style={[styles.choices, { marginTop: 14 }]}>
                {demoTimes.map((time) => (
                  <Tap
                    key={time}
                    label={time}
                    selected={state.time === time}
                    disabled={!ready || saving}
                    onPress={() =>
                      void savePlan((value) => ({ ...value, time }))
                    }
                  >
                    <View
                      style={[
                        styles.time,
                        state.time === time && styles.choiceSelected,
                      ]}
                    >
                      <Type
                        style={[
                          styles.choiceText,
                          state.time === time && { color: c.white },
                        ]}
                      >
                        {time}
                      </Type>
                    </View>
                  </Tap>
                ))}
              </View>
            </>
          )}
          <Type style={[styles.small, { marginTop: 10 }]}>
            Ваш план сохраняется на устройстве. Уведомления не отправляются.
          </Type>
        </View>
      </Section>
      {Object.values(state.previousNotes).some((text) => text?.trim()) && (
        <Section title="Предыдущие заметки">
          <Type style={[styles.muted, { marginBottom: 14 }]}>
            Ваши прежние записи сохранены.
          </Type>
          {Object.entries(state.previousNotes)
            .filter(([, text]) => text?.trim())
            .map(([id, text]) => (
              <View key={id} style={styles.previousNote}>
                <Type style={styles.lessonTitle}>
                  {previousLessonNames[id as keyof typeof previousLessonNames]}
                </Type>
                <Type selectable style={{ marginTop: 10 }}>
                  {text}
                </Type>
              </View>
            ))}
        </Section>
      )}
      <Type style={styles.footer}>
        {demoCourse.sourceLabel}. Прогресс и заметки хранятся на этом
        устройстве.
      </Type>
    </Page>
  );
}
const styles = StyleSheet.create({
  course: { backgroundColor: c.white, borderRadius: 14, overflow: "hidden" },
  photo: { width: "100%", aspectRatio: 2.05 },
  courseBody: { padding: 20 },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: c.sand,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 5,
    marginBottom: 12,
  },
  badgeText: {
    fontSize: 12,
    lineHeight: 18,
    fontFamily: f.bold,
    letterSpacing: 0.5,
  },
  title: { fontSize: 25, lineHeight: 33, marginBottom: 10 },
  topic: {
    fontSize: 18,
    lineHeight: 27,
    fontFamily: f.medium,
    marginBottom: 12,
  },
  previousNote: {
    padding: 17,
    backgroundColor: c.white,
    borderRadius: 10,
    marginBottom: 12,
  },
  muted: { color: c.muted, fontSize: 15, lineHeight: 24 },
  small: { color: c.muted, fontSize: 13, lineHeight: 21 },
  progressLabel: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 24,
    marginBottom: 8,
  },
  track: {
    height: 5,
    borderRadius: 4,
    backgroundColor: c.sage,
    overflow: "hidden",
    marginBottom: 22,
  },
  fill: { height: "100%", backgroundColor: c.green },
  continueText: { color: c.muted, fontSize: 13, lineHeight: 21, marginTop: 10 },
  list: { backgroundColor: c.white, borderRadius: 12, overflow: "hidden" },
  lessonRow: {
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    minHeight: 88,
  },
  border: { borderTopWidth: 1, borderColor: c.line },
  number: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.sage,
  },
  lessonTitle: { fontSize: 16, lineHeight: 24, fontFamily: f.bold },
  schedule: { backgroundColor: c.white, padding: 18, borderRadius: 12 },
  choices: { flexDirection: "row", gap: 7, flexWrap: "wrap" },
  day: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.sage,
    paddingHorizontal: 8,
  },
  time: {
    minHeight: 48,
    borderRadius: 8,
    justifyContent: "center",
    backgroundColor: c.sage,
    paddingHorizontal: 14,
  },
  choiceSelected: { backgroundColor: c.green },
  choiceText: { fontSize: 14, lineHeight: 22, fontFamily: f.medium },
  error: {
    marginTop: 18,
    padding: 16,
    borderRadius: 8,
    backgroundColor: c.sand,
  },
  footer: { color: c.muted, fontSize: 13, lineHeight: 21, marginTop: 25 },
});
