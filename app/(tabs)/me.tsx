import { useCallback, useState, type ReactNode } from "react";
import { ActivityIndicator, Modal, Platform, ScrollView, View, Switch, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReducedMotion } from "react-native-reanimated";
import { Page, Type, Tap, Icon, IconButton, Empty, Button, type IconName } from "../../src/ui/components";
import { colors as c, fonts as f } from "../../src/ui/theme";
import { materials, symbols } from "../../src/content/catalog";
import { useAppState } from "../../src/state";
import { openLibrary } from "../../src/navigation";
import { useProfile } from "../../src/profile";
import { APP_VERSION } from "../../src/release";
import { irinaQuotes } from "../../src/content/quotes";
import { useMusicFavorites } from "../../src/music-favorites";
import { demoCourse, demoLessons, previousLessonNames } from "../../src/content/demo-learning";
import { emptyDemoLearning, loadDemoLearning, nextDemoLesson } from "../../src/state/demo-learning";

type Panel = "library" | "notes" | "settings";
function ProfilePanel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  return <Modal accessibilityLabel={title} visible animationType={reduced ? "none" : "slide"} presentationStyle={Platform.OS === "ios" ? "pageSheet" : "fullScreen"} onRequestClose={onClose}>
    <View accessibilityViewIsModal style={[styles.panel, { paddingTop: Math.max(insets.top, 18) }]}>
      <View style={styles.panelHeader}><View style={styles.panelToolbar}><IconButton name="close" label={`Закрыть: ${title}`} onPress={onClose} plain /></View><Type accessibilityRole="header" style={styles.panelTitle}>{title}</Type></View>
      <ScrollView testID="profile-panel-scroll" keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.panelBody, { paddingBottom: Math.max(insets.bottom, 24) + 24 }]}>{children}</ScrollView>
    </View>
  </Modal>;
}
function MenuRow({ title, detail, icon, onPress }: { title: string; detail: string; icon: IconName; onPress: () => void }) {
  return <Tap label={title} onPress={onPress}><View style={styles.menuRow}><View style={styles.menuIcon}><Icon name={icon} size={21} color={c.green}/></View><View style={{ flex: 1, minWidth: 0 }}><Type style={styles.menuTitle}>{title}</Type><Type style={styles.small}>{detail}</Type></View><Icon name="chevron" size={18}/></View></Tap>;
}
export default function Me() {
  const account = useProfile();
  const favorites = useMusicFavorites();
  const { saved, ready, storageError, haptics, setHaptics, clear, toggleSaved } = useAppState();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [notice, setNotice] = useState("");
  const [learning, setLearning] = useState(emptyDemoLearning);
  const [learningReady, setLearningReady] = useState(false);
  const [learningError, setLearningError] = useState(false);
  const [reload, setReload] = useState(0);
  useFocusEffect(useCallback(() => () => setPanel(null), []));
  useFocusEffect(useCallback(() => {
    let active = true;
    setLearningReady(false);
    setLearningError(false);
    void loadDemoLearning().then(value => { if (active) { setLearning(value); setLearningReady(true); } }).catch(() => { if (active) setLearningError(true); });
    return () => { active = false; };
  }, [reload]));
  const selected = materials.filter(item => saved.includes(item.id));
  const selectedSymbols = symbols.filter(item => saved.includes(`symbol:${item.id}`));
  const selectedQuotes = irinaQuotes.filter(quote => saved.includes(`quote:${quote.id}`));
  const savedCount = selected.length + selectedSymbols.length + selectedQuotes.length;
  const libraryBooks = materials.filter(item => item.kind === "Книги" && saved.includes(item.id));
  const covers = libraryBooks.slice(0, 2);
  const currentLesson = nextDemoLesson(learning);
  const notes = demoLessons.flatMap(lesson => learning.notes[lesson.id]?.trim() ? [{ id: lesson.id, title: lesson.title, text: learning.notes[lesson.id]! }] : []);
  const previousNotes = Object.entries(previousLessonNames).flatMap(([id, title]) => {
    const text = learning.previousNotes[id as keyof typeof previousLessonNames];
    return text?.trim() ? [{ id, title, text }] : [];
  });
  const noteCount = notes.length + previousNotes.length;
  const completeCount = learning.completed.length;
  const percent = Math.round(completeCount / demoLessons.length * 100);
  const courseAction = completeCount === demoLessons.length ? "Повторить курс" : learning.started ? "Продолжить курс" : "Начать курс";
  const closePanel = () => setPanel(null);
  const go = (path: "/learning" | "/about" | "/access") => { setPanel(null); router.push(path); };
  const openLesson = (id: (typeof demoLessons)[number]["id"]) => { setPanel(null); router.push({ pathname: "/lesson", params: { id } }); };
  const chooseBook = () => { setPanel(null); openLibrary({ kind: "Книги" }); };
  const reset = async () => {
    if (clearing || !ready) return;
    setClearing(true); setNotice("");
    try {
      const ok = await clear();
      if (ok) { setConfirm(false); setNotice("Сохранённое и настройки очищены."); }
      else setNotice("Не удалось очистить данные. Попробуйте ещё раз.");
    } catch { setNotice("Не удалось очистить данные. Попробуйте ещё раз."); }
    finally { setClearing(false); }
  };
  const learningStatus = learningError ? "Не удалось прочитать прогресс" : !learningReady ? "Загружаем прогресс…" : `${completeCount} из ${demoLessons.length} частей пройдено`;
  return <Page>
    <View style={styles.identity}>
      <View style={styles.avatar}>{account.profile ? <Type style={styles.initials}>{account.profile.name.split(" ").slice(0, 2).map(part => part[0]).join("").toLocaleUpperCase("ru")}</Type> : <Icon name="user" size={28} color={c.green}/>}</View>
      <View style={styles.identityCopy}><Type accessibilityRole="header" style={styles.profileName}>{account.profile?.name ?? (account.ready ? "Мой профиль" : "Загружаем профиль…")}</Type><Type style={styles.small}>{account.failed ? "Не удалось прочитать данные" : account.profile?.city || "На этом устройстве"}</Type></View>
    </View>
    <Button secondary icon="user" disabled={!account.ready} onPress={() => router.push("/profile")}>{account.failed ? "Открыть восстановление" : account.profile ? "Изменить данные" : "Заполнить профиль"}</Button>
    {storageError && <View accessibilityRole="alert" style={styles.notice}><Type style={styles.small}>Не удалось прочитать или записать сохранённое и настройки. Исходные данные не очищались.</Type></View>}
    <View testID="profile-library-layout" style={styles.libraryGrid}>
      <Tap label={`Моя библиотека. ${ready ? `${savedCount} сохранений` : "Загружаем"}`} onPress={() => setPanel("library")} style={{ alignSelf: "stretch" }}>
        <View style={styles.libraryTile}><View style={styles.libraryHeading}><View style={styles.libraryCopy}><Type style={styles.tileTitle}>Моя библиотека</Type><Type style={styles.small}>{ready ? savedCount ? `${savedCount} сохранений · книги, вопросы и материалы` : "Книги, вопросы и материалы" : "Загружаем сохранённое…"}</Type></View><Icon name="book" color={c.green} size={28}/></View>{covers.length > 0 && <View style={styles.covers}>{covers.map(book => <Image accessibilityLabel="" key={book.id} accessible={false} source={book.image} contentFit="contain" style={styles.cover}/>)}</View>}<View style={styles.tileFooter}><Type style={styles.textAction}>{savedCount || libraryBooks.length ? "К сохранённому" : "Открыть библиотеку"}</Type><Icon name="arrow" size={18} color={c.green}/></View></View>
      </Tap>
      <View style={styles.shortcuts}>
        <Tap label="Избранная музыка" onPress={() => router.push({ pathname: "/music", params: { filter: "favorites" } })} style={{ alignSelf: "stretch" }}><View style={styles.shortcut}><View style={styles.shortcutIcon}><Icon name="heart" color={c.green} size={23}/></View><View style={styles.shortcutCopy}><Type style={styles.shortcutTitle}>Музыка</Type><Type style={styles.shortcutMeta}>{favorites.error === "read" ? "Не удалось прочитать избранное" : favorites.error === "write" ? "Изменения пока не сохранены" : !favorites.ready ? "Загружаем…" : favorites.ids.length ? `Избранное · ${favorites.ids.length}` : "Избранное"}</Type></View><Icon name="chevron" color={c.green} size={18}/></View></Tap>
        <Tap label="Записи к урокам" onPress={() => setPanel("notes")} style={{ alignSelf: "stretch" }}><View style={styles.shortcut}><View style={styles.shortcutIcon}><Icon name="book" color={c.green} size={23}/></View><View style={styles.shortcutCopy}><Type style={styles.shortcutTitle}>Записи</Type><Type style={styles.shortcutMeta}>{learningReady && noteCount ? `К урокам · ${noteCount}` : "К урокам"}</Type></View><Icon name="chevron" color={c.green} size={18}/></View></Tap>
      </View>
    </View>
    <View style={styles.training}>
      <View style={styles.trainingHeader}><Type accessibilityRole="header" style={styles.tileTitle}>Моё обучение</Type><Type style={styles.trainingCount}>{learningReady ? `${completeCount}/${demoLessons.length}` : "—"}</Type></View>
      <Type style={styles.courseTitle}>{demoCourse.topic}</Type>
      <View accessibilityRole={learningReady ? "progressbar" : undefined} accessibilityLabel="Прогресс курса" accessibilityValue={learningReady ? { min: 0, max: 100, now: percent } : undefined} style={styles.steps}>{demoLessons.map(lesson => <View key={lesson.id} style={[styles.step, learningReady && learning.completed.includes(lesson.id) && styles.stepDone]}/>)}</View>
      <Type style={styles.small}>{learningStatus}</Type>
      {learningError ? <View accessibilityRole="alert" style={{ marginTop: 14 }}><Button secondary onPress={() => setReload(value => value + 1)}>Повторить загрузку</Button></View> : <View style={{ marginTop: 16 }}><Button disabled={!learningReady} onPress={() => openLesson(currentLesson)}>{courseAction}</Button></View>}
      <Tap label="Программа курса" onPress={() => go("/learning")}><View style={styles.programmeLink}><Type style={styles.textAction}>Программа курса</Type><Icon name="chevron" size={17} color={c.green}/></View></Tap>
    </View>
    <View style={styles.menu}>
      <MenuRow title="Подписка" detail="В демоверсии недоступна" icon="lock" onPress={() => go("/access")}/>
      <MenuRow title="Настройки" detail="Тактильный отклик и сохранённое" icon="grid" onPress={() => { setConfirm(false); setNotice(""); setPanel("settings"); }}/>
      <MenuRow title="О приложении" detail="Направления и обновления" icon="user" onPress={() => go("/about")}/>
    </View>
    {!!notice && !panel && <View accessibilityRole="alert" style={styles.notice}><Type style={styles.small}>{notice}</Type></View>}
    <Type style={styles.version}>{`ХАМИЛИЯ · ВЕРСИЯ ${APP_VERSION}`}</Type>
    {panel && <ProfilePanel title={panel === "library" ? "Моя библиотека" : panel === "notes" ? "Записи к урокам" : "Настройки"} onClose={closePanel}>
      {panel === "library" && <>
        <Type style={styles.panelIntro}>Сохранённое на этом устройстве</Type>{storageError && <View accessibilityRole="alert" style={styles.notice}><Type style={styles.small}>Не удалось прочитать или записать сохранённое. Исходные данные не очищались.</Type></View>}
        {!ready ? <View style={styles.loading}><ActivityIndicator color={c.green}/><Type style={styles.small}>Загружаем сохранённое…</Type></View> : <>
          {libraryBooks.length > 0 && <View style={styles.librarySection}><Type accessibilityRole="header" style={styles.sectionTitle}>Книги</Type>{libraryBooks.map(item => <Tap key={item.id} label={`Открыть карточку книги ${item.title}`} onPress={() => { closePanel(); router.push({ pathname: "/material/[id]", params: { id: item.id } }); }}><View style={styles.bookRow}><Image accessibilityLabel="" source={item.image} contentFit="contain" style={{ width: 50, height: 72 }}/><View style={{ flex: 1, minWidth: 0 }}><Type style={styles.menuTitle}>{item.title}</Type><Type style={styles.small}>Описание книги</Type></View><Icon name="chevron" size={18}/></View></Tap>)}</View>}
          {selected.filter(item => item.kind !== "Книги").length > 0 && <View style={styles.librarySection}><Type accessibilityRole="header" style={styles.sectionTitle}>Материалы</Type>{selected.filter(item => item.kind !== "Книги").map(item => <View key={item.id} style={styles.savedRow}><Tap style={{ flex: 1 }} label={`Открыть: ${item.title}`} onPress={() => { closePanel(); router.push({ pathname: "/material/[id]", params: { id: item.id } }); }}><View style={styles.bookRow}><Image accessibilityLabel="" source={item.image} contentFit="cover" style={{ width: 52, height: 58 }}/><View style={{ flex: 1, minWidth: 0 }}><Type style={styles.menuTitle}>{item.title}</Type><Type style={styles.small}>{item.kind}</Type></View></View></Tap><IconButton name="bookmark" filled disabled={!ready} label={`Убрать из сохранённого: ${item.title}`} onPress={() => toggleSaved(item.id)} plain/></View>)}</View>}
          {selectedQuotes.length > 0 && <View style={styles.librarySection}><Type accessibilityRole="header" style={styles.sectionTitle}>Вопросы</Type>{selectedQuotes.map(quote => <View key={quote.id} style={styles.savedRow}><Tap label={`Открыть вопрос. ${quote.text}`} style={{ flex: 1 }} onPress={() => { closePanel(); router.push({ pathname: "/material/[id]", params: { id: "irina-quote", quote: quote.id } }); }}><Type style={styles.quote}>{quote.text}</Type><Type style={styles.small}>{quote.topic}</Type></Tap><IconButton name="bookmark" filled label="Убрать сохранённый вопрос" onPress={() => toggleSaved(`quote:${quote.id}`)} plain/></View>)}</View>}
          {selectedSymbols.length > 0 && <View style={styles.librarySection}><Type accessibilityRole="header" style={styles.sectionTitle}>Символы</Type>{selectedSymbols.map(symbol => <View key={symbol.id} style={styles.savedRow}><Tap label={`Рассмотреть символ «${symbol.name}»`} style={{ flex: 1 }} onPress={() => { closePanel(); router.push({ pathname: "/symbol/[id]", params: { id: symbol.id } }); }}><View style={styles.bookRow}><Image accessibilityLabel="" source={symbol.image} contentFit="contain" style={{ width: 52, height: 58 }}/><View style={{ flex: 1, minWidth: 0 }}><Type style={styles.menuTitle}>{symbol.name}</Type><Type style={styles.small}>{symbol.theme}</Type></View></View></Tap><IconButton name="bookmark" filled label={`Убрать из сохранённого: ${symbol.name}`} onPress={() => toggleSaved(`symbol:${symbol.id}`)} plain/></View>)}</View>}
          {!storageError && savedCount === 0 && libraryBooks.length === 0 && <Empty title="Ваша библиотека" text="Сохраните книгу, вопрос или материал с помощью закладки. Они появятся здесь." action="Выбрать книгу" onPress={chooseBook}/>}
          {(storageError || savedCount > 0 || libraryBooks.length > 0) && <View style={{ marginTop: 24 }}><Button secondary onPress={chooseBook}>Каталог книг</Button></View>}
        </>}
      </>}
      {panel === "notes" && <>
        <Type style={styles.panelIntro}>Ваши мысли и вопросы из учебных уроков</Type>
        {learningError ? <View accessibilityRole="alert"><Type style={styles.small}>Не удалось прочитать записи. Исходные данные не изменены.</Type><Button secondary onPress={() => setReload(value => value + 1)}>Повторить загрузку</Button></View> : !learningReady ? <View style={styles.loading}><ActivityIndicator color={c.green}/><Type style={styles.small}>Загружаем записи…</Type></View> : noteCount ? <>{notes.map(note => <Tap key={note.id} label={`Открыть запись: ${note.title}`} onPress={() => openLesson(note.id)}><View style={styles.note}><Type style={styles.menuTitle}>{note.title}</Type><Type style={styles.noteBody}>{note.text.length > 200 ? `${note.text.slice(0, 200)}…` : note.text}</Type><View style={styles.tileFooter}><Type style={styles.textAction}>К записи в уроке</Type><Icon name="arrow" size={18} color={c.green}/></View></View></Tap>)}{previousNotes.length > 0 && <View style={styles.librarySection}><Type accessibilityRole="header" style={styles.sectionTitle}>Ранее сохранённые записи</Type>{previousNotes.map(note => <View key={note.id} style={styles.note}><Type style={styles.menuTitle}>{note.title}</Type><Type selectable style={styles.noteBody}>{note.text}</Type></View>)}</View>}</> : <Empty title="Пока нет записей" text="В каждом уроке можно сохранить свои мысли, вопросы и наблюдения." action="Открыть курс" onPress={() => go("/learning")}/>}
      </>}
      {panel === "settings" && <>
        <View style={styles.setting}><View style={{ flex: 1, minWidth: 0 }}><Type style={styles.menuTitle}>Тактильный отклик</Type><Type style={styles.small}>Лёгкое подтверждение нажатий</Type></View><View style={styles.switchTarget}><Switch accessibilityLabel="Тактильный отклик" hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }} value={haptics} disabled={!ready || clearing} onValueChange={setHaptics} trackColor={{ false: c.line, true: c.green }} thumbColor={c.white}/></View></View>
        <Type style={styles.panelIntro}>Сохранённое и настройки хранятся только на этом устройстве.</Type>
        {confirm ? <View style={styles.confirm}><Type accessibilityRole="header" style={styles.sectionTitle}>Очистить сохранённое и настройки?</Type><Type style={styles.small}>Список сохранённого будет удалён, а тактильный отклик включится по умолчанию. Избранная музыка, профиль и учебные заметки останутся. Вернуть список после очистки не получится.</Type><View style={{ marginTop: 20, gap: 10 }}><Button disabled={clearing || !ready} onPress={() => void reset()}>{clearing ? "Очищаем…" : "Очистить данные"}</Button><Button secondary disabled={clearing} onPress={() => { setConfirm(false); setNotice(""); }}>Отмена</Button></View></View> : <Tap disabled={!ready || clearing} label="Очистить материалы и настройки" onPress={() => { setConfirm(true); setNotice(""); }}><View style={styles.resetButton}><Type style={styles.resetText}>Очистить материалы и настройки</Type><Icon name="chevron" size={18} color={c.muted}/></View></Tap>}
        {!!notice && <View accessibilityRole="alert" style={styles.notice}><Type style={styles.small}>{notice}</Type></View>}
      </>}
    </ProfilePanel>}
  </Page>;
}
const styles = StyleSheet.create({
  identity: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 16, marginTop: 15, marginBottom: 22 },
  identityCopy: { flexGrow: 1, flexShrink: 1, flexBasis: 160, minWidth: 0, maxWidth: "100%" },
  avatar: { width: 58, height: 58, borderRadius: 29, backgroundColor: c.sage, alignItems: "center", justifyContent: "center" },
  initials: { fontSize: 23, fontFamily: f.bold, color: c.green },
  profileName: { fontSize: 29, lineHeight: 37, letterSpacing: -0.7, fontFamily: f.bold },
  small: { fontSize: 14, lineHeight: 22, color: c.muted, marginTop: 5 },
  libraryGrid: { marginTop: 28, flexDirection: "column", alignItems: "stretch", gap: 14 },
  libraryTile: { backgroundColor: c.white, borderRadius: 22, padding: 22, flex: 1, minHeight: 170 },
  libraryHeading: { flexDirection: "row", alignItems: "flex-start", gap: 15 },
  libraryCopy: { flex: 1, minWidth: 0 },
  tileTitle: { fontSize: 21, lineHeight: 29, fontFamily: f.bold, letterSpacing: -0.4 },
  covers: { flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "center", marginTop: 20, marginBottom: 18 },
  cover: { width: 66, height: 92 },
  tileFooter: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 18, paddingTop: 6 },
  textAction: { fontFamily: f.medium, fontSize: 14, lineHeight: 21, color: c.green, flexShrink: 1 },
  shortcuts: { gap: 0, backgroundColor: c.white, borderRadius: 20, paddingHorizontal: 18 },
  shortcut: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 18, flex: 1, minHeight: 86 },
  shortcutIcon: { width: 28, alignItems: "center" },
  shortcutCopy: { flex: 1, minWidth: 0 },
  shortcutTitle: { fontFamily: f.bold, fontSize: 17, lineHeight: 25 },
  shortcutMeta: { fontSize: 14, lineHeight: 22, color: c.muted, marginTop: 4 },
  training: { marginTop: 22, borderRadius: 22, padding: 22, backgroundColor: c.sage },
  trainingHeader: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10, justifyContent: "space-between" },
  trainingCount: { fontSize: 14, lineHeight: 22, color: c.green },
  courseTitle: { fontSize: 16, lineHeight: 25, fontFamily: f.medium, marginTop: 9 },
  steps: { flexDirection: "row", gap: 4, marginTop: 18, marginBottom: 6, minHeight: 5 },
  step: { flex: 1, height: 5, borderRadius: 3, backgroundColor: "#CEDAD8" },
  stepDone: { backgroundColor: c.green },
  programmeLink: { minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingTop: 6 },
  menu: { marginTop: 22 },
  menuRow: { minHeight: 84, paddingVertical: 17, borderBottomWidth: 1, borderColor: c.line, flexDirection: "row", alignItems: "center", gap: 13 },
  menuIcon: { width: 30, flexShrink: 0, alignItems: "center" },
  menuTitle: { fontSize: 16, lineHeight: 24, fontFamily: f.bold },
  version: { fontSize: 12, lineHeight: 20, color: c.muted, textAlign: "center", marginTop: 28, marginBottom: 4 },
  notice: { padding: 15, backgroundColor: c.sand, borderRadius: 12, marginTop: 18 },
  panel: { flex: 1, backgroundColor: c.paper },
  panelHeader: { minHeight: 104, paddingHorizontal: 20, paddingBottom: 18, gap: 8, borderBottomWidth: 1, borderColor: c.line },
  panelToolbar: { minHeight: 44, alignItems: "flex-end", justifyContent: "center" },
  panelTitle: { alignSelf: "stretch", minWidth: 0, flexShrink: 1, fontFamily: f.bold, fontSize: 24, lineHeight: 32, letterSpacing: -0.5 },
  panelBody: { paddingHorizontal: 20, paddingTop: 20 },
  panelIntro: { fontSize: 14, lineHeight: 23, color: c.muted, marginBottom: 20 },
  loading: { alignItems: "center", paddingVertical: 35, gap: 13 },
  librarySection: { marginBottom: 26 },
  sectionTitle: { fontSize: 20, lineHeight: 28, fontFamily: f.bold, marginBottom: 12 },
  bookRow: { paddingVertical: 14, borderBottomWidth: 1, borderColor: c.line, flexDirection: "row", gap: 14, alignItems: "center" },
  savedRow: { flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 16, borderBottomWidth: 1, borderColor: c.line },
  quote: { fontFamily: f.quote, fontSize: 23, lineHeight: 30 },
  note: { paddingVertical: 19, borderBottomWidth: 1, borderColor: c.line },
  noteBody: { fontSize: 16, lineHeight: 26, marginTop: 10 },
  setting: { minHeight: 88, paddingVertical: 16, borderBottomWidth: 1, borderColor: c.line, flexDirection: "row", alignItems: "center", gap: 18, marginBottom: 20 },
  switchTarget: { minWidth: 48, minHeight: 44, alignItems: "flex-end", justifyContent: "center" },
  resetButton: { minHeight: 60, paddingVertical: 17, flexDirection: "row", gap: 10, alignItems: "center" },
  resetText: { fontSize: 14, lineHeight: 22, color: c.muted, textDecorationLine: "underline", flex: 1 },
  confirm: { marginTop: 8, marginBottom: 16, paddingVertical: 18 },
});
