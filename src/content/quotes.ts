export type IrinaQuote = {
  id: string;
  text: string;
  topic: string;
  photoSource: number;
  photoPosition: "top center";
  photoAspectRatio: number;
};

// Original prompts for the open edition. Keep the route and bookmark IDs stable.
export const irinaQuotes: readonly IrinaQuote[] = [
  {
    id: "shared-information-field",
    topic: "Внимание",
    text: "Что сегодня привлекло ваше внимание по дороге домой?",
    photoSource: require("../../assets/images/irina-portrait.jpg"),
    photoPosition: "top center",
    photoAspectRatio: 1707 / 2560,
  },
  {
    id: "sharing-knowledge",
    topic: "Общение",
    text: "Каким открытием этой недели вы хотите поделиться с близкими?",
    photoSource: require("../../assets/images/irina-course-portrait.webp"),
    photoPosition: "top center",
    photoAspectRatio: 560 / 450,
  },
];

export const quoteReleaseDate = new Date("2026-10-22T00:00:00+03:00");

export function getMoscowDateKey(date: Date = new Date()): string {
  // Moscow has a fixed UTC+3 offset. UTC operations keep this identical in
  // Hermes, the web browser and static rendering, regardless of device locale.
  return new Date(date.getTime() + 3 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

export function getDailyQuote(date: Date = new Date()): IrinaQuote {
  const days = Math.floor(
    (Date.parse(`${getMoscowDateKey(date)}T00:00:00Z`) -
      Date.parse("2026-10-22T00:00:00Z")) /
      86_400_000,
  );
  const index =
    ((days % irinaQuotes.length) + irinaQuotes.length) % irinaQuotes.length;
  return irinaQuotes[index];
}

export function getQuoteById(id: string | undefined): IrinaQuote | undefined {
  return irinaQuotes.find((quote) => quote.id === id);
}

export function formatQuoteDate(date: Date = new Date()): string {
  const key = getMoscowDateKey(date);
  const months = [
    "января",
    "февраля",
    "марта",
    "апреля",
    "мая",
    "июня",
    "июля",
    "августа",
    "сентября",
    "октября",
    "ноября",
    "декабря",
  ];
  return `${Number(key.slice(8, 10))} ${months[Number(key.slice(5, 7)) - 1]}`;
}
