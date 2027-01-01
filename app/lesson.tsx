import { useCallback, useRef, useState } from "react";
import { View, TextInput, StyleSheet, Modal } from "react-native";
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
  usePreventRemove,
} from "expo-router";
import { Page, Type, Button, Section, Icon, Tap } from "../src/ui/components";
import { VideoPlayer } from "../src/ui/video-player";
import { colors as c, fonts as f } from "../src/ui/theme";
import {
  demoCourse,
  demoLessons,
  type DemoLessonId,
} from "../src/content/demo-learning";
import {
  emptyDemoLearning,
  loadDemoLearning,
  updateDemoLearning,
} from "../src/state/demo-learning";
import { useAppState } from "../src/state";
import { useNavigationLeaveGuard } from "../src/navigation-shell";

export default function LessonRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const lesson = demoLessons.find((item) => item.id === id);
  if (!lesson)
    return (
      <Page back title="Урок не найден">
        <Type style={{ marginBottom: 20 }}>
          Выберите видео из программы тренировочного курса.
        </Type>
        <Button onPress={() => router.replace("/learning")}>К программе</Button>
      </Page>
    );
  return <Lesson key={lesson.id} id={lesson.id} />;
}
function Lesson({ id }: { id: DemoLessonId }) {
  const index = demoLessons.findIndex((item) => item.id === id);
  const lesson = demoLessons[index];
  const next = demoLessons[index + 1];
  const [state, setState] = useState(emptyDemoLearning);
  const [note, setNote] = useState("");
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNote, setSavedNote] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const saveLock = useRef(false);
  const dirtyRef = useRef(false);
  const pendingLeave = useRef<(() => void) | null>(null);
  const disablePrevention = usePreventRemove(dirty || saving, ({ repeat }) => {
    if (saveLock.current) return;
    pendingLeave.current = repeat;
    setConfirmLeave(true);
  });
  const requestLeave = (leave: () => void) => {
    if (saveLock.current) return;
    if (dirtyRef.current) {
      pendingLeave.current = leave;
      setConfirmLeave(true);
    } else {
      disablePrevention();
      leave();
    }
  };
  useNavigationLeaveGuard(requestLeave);
  const leaveForProgram = () => requestLeave(() => router.replace("/learning"));
  const finishLeave = (discard: boolean) => {
    if (saveLock.current) return;
    const leave = pendingLeave.current;
    pendingLeave.current = null;
    if (discard) {
      setNote(state.notes[id] ?? "");
      setSavedNote(Boolean(state.notes[id]));
    }
    dirtyRef.current = false;
    setDirty(false);
    setConfirmLeave(false);
    disablePrevention();
    leave?.();
  };
  const { feedback } = useAppState();
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setReady(false);
      setError("");
      loadDemoLearning()
        .then(async (value) => {
          if (!active) return;
          setState(value);
          if (!dirtyRef.current) {
            setNote(value.notes[id] ?? "");
            setSavedNote(Boolean(value.notes[id]));
            setDirty(false);
          }
          await updateDemoLearning((current) => ({
            ...current,
            current: id,
            started: true,
          }));
          if (active) setReady(true);
        })
        .catch(() => {
          if (active)
            setError("Не удалось загрузить записи. Попробуйте ещё раз.");
        });
      return () => {
        active = false;
      };
    }, [id, reload]),
  );
  const save = async (complete: boolean) => {
    if (!ready || saveLock.current) return false;
    saveLock.current = true;
    setSaving(true);
    setError("");
    try {
      const value = await updateDemoLearning((current) => ({
        ...current,
        current: complete && next ? next.id : id,
        started: true,
        notes: { ...current.notes, [id]: note },
        completed: complete
          ? [...new Set([...current.completed, id])]
          : current.completed,
      }));
      setState(value);
      setSavedNote(true);
      dirtyRef.current = false;
      setDirty(false);
      feedback();
      return true;
    } catch {
      setError("Не удалось сохранить изменения. Попробуйте ещё раз.");
      return false;
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };
  const completed = state.completed.includes(id);
  return (
    <Page
      back
      onBack={() =>
        requestLeave(() =>
          router.canGoBack() ? router.back() : router.replace("/learning"),
        )
      }
      title={lesson.title}
      subtitle={`Часть ${index + 1} из ${demoLessons.length}`}
      right={
        <Tap
          label="Вернуться к программе"
          disabled={saving}
          onPress={leaveForProgram}
        >
          <View style={s.topLink}>
            <Icon name="book" size={22} color={c.green} />
          </View>
        </Tap>
      }
    >
      <View style={s.courseLine}>
        <Type style={s.courseTitle}>
          {demoCourse.title} · {demoCourse.topic}
        </Type>
      </View>
      <VideoPlayer
        videoId={lesson.videoId}
        title={lesson.title}
        caption="ХАМИЛИЯ 369 · видео из официального тренировочного урока"
      />
      {id === "time-code" && (
        <View style={s.sourceNotice}>
          <Type style={s.caption}>
            На странице источника приведены две записи временного кода. Сверяйте
            код с видео. Расчёт временного кода пока недоступен.
          </Type>
        </View>
      )}
      <Section title="Мои заметки">
        <TextInput
          accessibilityLabel="Мои заметки к уроку"
          multiline
          value={note}
          onChangeText={(text) => {
            setNote(text);
            setSavedNote(false);
            dirtyRef.current = true;
            setDirty(true);
          }}
          placeholder="Записи по видео, свои вопросы и наблюдения…"
          placeholderTextColor={c.muted}
          maxLength={6000}
          editable={ready && !saving}
          textAlignVertical="top"
          style={s.note}
        />
        <View style={s.noteFooter}>
          <Type style={s.caption}>
            {dirty
              ? "Есть несохранённые изменения"
              : savedNote
                ? "Сохранено на этом устройстве"
                : "Записи сохраняются на этом устройстве"}
          </Type>
          <Tap
            label="Сохранить заметку"
            disabled={!ready || saving}
            onPress={() => void save(false)}
          >
            <View style={s.saveNote}>
              <Type style={s.saveNoteText}>
                {saving ? "Сохраняем…" : "Сохранить заметку"}
              </Type>
            </View>
          </Tap>
        </View>
      </Section>
      {error && (
        <View accessibilityRole="alert" style={s.error}>
          <Type style={{ fontSize: 14, lineHeight: 23 }}>{error}</Type>
          {!ready && (
            <View style={{ marginTop: 12 }}>
              <Button secondary onPress={() => setReload((value) => value + 1)}>
                Повторить загрузку
              </Button>
            </View>
          )}
        </View>
      )}
      <View style={s.actions}>
        {completed ? (
          <>
            <View style={s.success}>
              <Icon name="check" color={c.green} />
              <Type style={s.successText}>
                Вы отметили эту часть пройденной
              </Type>
            </View>
            <Type style={s.progressText}>
              Пройдено: {state.completed.length} из {demoLessons.length}
            </Type>
            {next ? (
              <Button
                disabled={saving}
                onPress={() =>
                  requestLeave(() =>
                    router.replace({
                      pathname: "/lesson",
                      params: { id: next.id },
                    }),
                  )
                }
              >
                Следующая часть
              </Button>
            ) : (
              <Button disabled={saving} onPress={leaveForProgram}>
                Вернуться к программе
              </Button>
            )}
          </>
        ) : (
          <Button
            icon="check"
            disabled={!ready || saving}
            onPress={() => void save(true)}
          >
            {saving ? "Сохраняем…" : "Отметить пройденным"}
          </Button>
        )}
        <View style={{ marginTop: 12 }}>
          <Button
            secondary
            icon="book"
            disabled={saving}
            onPress={leaveForProgram}
          >
            Программа курса
          </Button>
        </View>
        <Type style={s.footer}>
          Отметку о прохождении вы ставите сами. Заметки и прогресс хранятся на
          этом устройстве.
        </Type>
      </View>
      <Modal
        transparent
        visible={confirmLeave}
        animationType="none"
        onRequestClose={() => {
          if (!saveLock.current) {
            pendingLeave.current = null;
            setConfirmLeave(false);
          }
        }}
      >
        <View style={s.confirmCover}>
          <View style={s.confirmCard} accessibilityViewIsModal>
            <Type accessibilityRole="header" style={s.confirmTitle}>
              Сохранить заметку перед выходом?
            </Type>
            <Type style={s.confirmText}>
              В заметке есть изменения. Выберите, что с ними сделать.
            </Type>
            {!!error && (
              <View accessibilityRole="alert">
                <Type style={s.confirmError}>{error}</Type>
              </View>
            )}
            <View style={{ gap: 10, marginTop: 20 }}>
              <Button
                disabled={!ready || saving}
                icon="check"
                onPress={() => {
                  void save(false).then((saved) => {
                    if (saved) finishLeave(false);
                  });
                }}
              >
                {saving ? "Сохраняем…" : "Сохранить и выйти"}
              </Button>
              <Button
                secondary
                disabled={saving}
                onPress={() => finishLeave(true)}
              >
                Не сохранять
              </Button>
              <Button
                secondary
                icon="close"
                disabled={saving}
                onPress={() => {
                  pendingLeave.current = null;
                  setConfirmLeave(false);
                }}
              >
                Остаться
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </Page>
  );
}
const s = StyleSheet.create({
  confirmCover: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(37,45,48,0.35)",
  },
  confirmCard: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    borderRadius: 18,
    backgroundColor: c.paper,
    padding: 22,
  },
  confirmTitle: { fontFamily: f.bold, fontSize: 21, lineHeight: 29 },
  confirmText: { color: c.muted, fontSize: 15, lineHeight: 24, marginTop: 10 },
  confirmError: {
    color: "#943B36",
    fontSize: 14,
    lineHeight: 22,
    marginTop: 12,
  },
  topLink: {
    minHeight: 48,
    minWidth: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  courseLine: { marginBottom: 18 },
  courseTitle: { color: c.muted, fontSize: 14, lineHeight: 23 },
  caption: { color: c.muted, fontSize: 13, lineHeight: 21 },
  sourceNotice: {
    backgroundColor: c.sand,
    borderRadius: 8,
    padding: 14,
    marginTop: 14,
  },
  note: {
    minHeight: 154,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 10,
    backgroundColor: c.white,
    padding: 16,
    fontFamily: f.body,
    fontSize: 16,
    lineHeight: 25,
    color: c.ink,
  },
  noteFooter: { marginTop: 10, gap: 4 },
  saveNote: {
    minHeight: 48,
    justifyContent: "center",
    alignSelf: "flex-start",
    paddingRight: 16,
  },
  saveNoteText: { fontSize: 14, fontFamily: f.bold, color: c.green },
  actions: { marginTop: 28 },
  success: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: c.sage,
    padding: 16,
    borderRadius: 10,
  },
  successText: {
    color: c.green,
    fontFamily: f.bold,
    fontSize: 15,
    lineHeight: 24,
    flex: 1,
  },
  progressText: { fontSize: 14, color: c.muted, marginVertical: 13 },
  error: {
    backgroundColor: c.sand,
    borderRadius: 8,
    padding: 16,
    marginTop: 18,
  },
  footer: { color: c.muted, fontSize: 12, lineHeight: 20, marginTop: 18 },
});
