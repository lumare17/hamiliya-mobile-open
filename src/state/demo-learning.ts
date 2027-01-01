import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  demoLessons,
  demoTimes,
  previousLessonNames,
  type DemoLessonId,
} from "../content/demo-learning";

const storageKey = "demo.lesson.v1";
const lessonIds: readonly string[] = demoLessons.map((lesson) => lesson.id);
export type PreviousLessonId = keyof typeof previousLessonNames;
export type DemoLearning = {
  completed: DemoLessonId[];
  current: DemoLessonId;
  started: boolean;
  notes: Partial<Record<DemoLessonId, string>>;
  previousNotes: Partial<Record<PreviousLessonId, string>>;
  days: number[];
  time: (typeof demoTimes)[number];
};
export const emptyDemoLearning = (): DemoLearning => ({
  completed: [],
  current: "introduction",
  started: false,
  notes: {},
  previousNotes: {},
  days: [0, 2, 4],
  time: "Вечером",
});
function isLesson(value: unknown): value is DemoLessonId {
  return typeof value === "string" && lessonIds.includes(value);
}
function note(value: unknown): string | undefined {
  return typeof value === "string" ? value.slice(0, 6000) : undefined;
}
function storedNotes(value: unknown): Record<string, string> {
  if (value === undefined) return {};
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.values(value).some((text) => typeof text !== "string")
  )
    throw new Error("Invalid learning notes");
  return value as Record<string, string>;
}
function decode(raw: string | null): DemoLearning {
  const base = emptyDemoLearning();
  if (!raw) return base;
  const value: unknown = JSON.parse(raw);
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Invalid learning state");
  const saved = value as Record<string, unknown>;
  if (Array.isArray(saved.completed))
    base.completed = [...new Set(saved.completed.filter(isLesson))];
  if (isLesson(saved.current)) base.current = saved.current;
  base.started =
    saved.started === true ||
    base.current !== "introduction" ||
    base.completed.length > 0;
  if (Array.isArray(saved.days))
    base.days = [
      ...new Set(
        saved.days.filter(
          (day): day is number => Number.isInteger(day) && day >= 0 && day < 7,
        ),
      ),
    ].sort();
  if (demoTimes.includes(saved.time as (typeof demoTimes)[number]))
    base.time = saved.time as DemoLearning["time"];
  // Fail before automatic lesson updates can overwrite recoverable source data.
  const notes = storedNotes(saved.notes);
  for (const id of lessonIds as DemoLessonId[]) {
    const text = note(notes[id]);
    if (text !== undefined) base.notes[id] = text;
  }
  // Preserve notes from the former three-step interface sample. Its completed
  // steps do not count as completion of the newly sourced seven video lessons.
  const previous = storedNotes(saved.previousNotes);
  for (const id of Object.keys(previousLessonNames) as PreviousLessonId[]) {
    const text = note(previous[id]) ?? note(notes[id]);
    if (text !== undefined) base.previousNotes[id] = text;
  }
  return base;
}
export async function loadDemoLearning(): Promise<DemoLearning> {
  return decode(await AsyncStorage.getItem(storageKey));
}
let pending: Promise<unknown> = Promise.resolve();
/** Serialize writes so notes, progress and schedule cannot overwrite each other. */
export function updateDemoLearning(
  update: (current: DemoLearning) => DemoLearning,
): Promise<DemoLearning> {
  const next = pending
    .catch(() => undefined)
    .then(async () => {
      const state = update(await loadDemoLearning());
      await AsyncStorage.setItem(storageKey, JSON.stringify(state));
      return state;
    });
  pending = next;
  return next;
}
export function nextDemoLesson(state: DemoLearning): DemoLessonId {
  if (!state.completed.includes(state.current)) return state.current;
  return (
    demoLessons.find((lesson) => !state.completed.includes(lesson.id))?.id ??
    "introduction"
  );
}
