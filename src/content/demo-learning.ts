/**
 * Published sequence from the official training page, checked 22 October 2026.
 * Video titles are verbatim YouTube oEmbed metadata from ХАМИЛИЯ 369.
 * Progress and notes belong to the prototype; no viewing time is inferred.
 */
export const demoCourse = {
  id: "love-life-training",
  title: "Тренировочный курс",
  topic: "Любовь — система жизни",
  description:
    "Семь частей урока со ссылками на YouTube. Делайте заметки и отмечайте пройденные части на своём устройстве.",
  sourceLabel: "Информационный центр Хамилии · «Тренировочный урок»",
  source: "https://info.hamiliya.global/instrukciya-video-primer",
} as const;
export const demoLessons = [
  {
    id: "introduction",
    title: "Учебный урок. Введение.",
    videoId: "UwojUjfWABo",
    type: "Видеоурок",
  },
  {
    id: "time-code",
    title: "Учебный урок. Временной код.",
    videoId: "Uk7AzGjcwCw",
    type: "Видеоурок",
  },
  {
    id: "codes-mantra",
    title: "Учебный урок. Коды и мантра.",
    videoId: "iEivu6eqfWs",
    type: "Видеоурок",
  },
  {
    id: "mantra-one",
    title: "Учебный урок. Коды и мантра. Часть 1.",
    videoId: "BRtv9yRZtIw",
    type: "Видеоурок",
  },
  {
    id: "mantra-two",
    title: "Учебный урок. Коды и мантра. Часть 2.",
    videoId: "1T7crdnKZTM",
    type: "Видеоурок",
  },
  {
    id: "key-codes",
    title: "Учебный урок. Код ключи.",
    videoId: "0HKzMBKhLU4",
    type: "Видеоурок",
  },
  {
    id: "completion",
    title: "Учебный урок. Завершение.",
    videoId: "8bXfkjWPMCE",
    type: "Видеоурок",
  },
] as const;
export type DemoLessonId = (typeof demoLessons)[number]["id"];
export const demoTimes = ["Утром", "Днём", "Вечером"] as const;
export const demoDays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"] as const;
export const previousLessonNames = {
  welcome: "Знакомство с обучением",
  practice: "Время для практики",
  reflection: "Заметки и возвращение",
} as const;
