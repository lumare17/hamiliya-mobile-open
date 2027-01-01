// Public names and links only. Illustrations and prompts are demo content.
export type Material = {
  id: string;
  title: string;
  eyebrow: string;
  kind: "Статьи" | "Книги" | "Курсы";
  access: "free" | "preview";
  image: number;
  color: string;
  description: string;
  body: string[];
  source: string;
  sourceLabel: string;
};
export const media = {
  symbol: require("../../assets/images/hamiliya-symbol.png"),
  irina: require("../../assets/images/irina-portrait.jpg"),
  wear: require("../../assets/images/wear.jpg"),
  academy: require("../../assets/images/academy-practice.jpg"),
  game: require("../../assets/images/book-game-of-life.jpg"),
  codes: require("../../assets/images/book-digital-codes.jpg"),
  absolute: require("../../assets/images/book-absolute.jpg"),
};
export const materials: Material[] = [
  {
    id: "about",
    title: "О проектах Хамилии",
    eyebrow: "НАЧАТЬ ЗДЕСЬ",
    kind: "Статьи",
    access: "free",
    image: media.irina,
    color: "#E6EBDD",
    description: "Книги, Академия, одежда и Нейрохамилия.",
    body: [
      "В каталоге можно посмотреть описания книг Ирины Чикуновой, пройти тренировочный курс и сохранить понравившиеся материалы.",
      "В открытой версии приложения вместо фотографий и обложек используются условные иллюстрации.",
    ],
    source: "https://hamiliya.global/ob-akademii/",
    sourceLabel: "Об Академии · hamiliya.global",
  },
  {
    id: "game",
    title: "Игра в жизнь",
    eyebrow: "КНИГА ИРИНЫ ЧИКУНОВОЙ",
    kind: "Книги",
    access: "preview",
    image: media.game,
    color: "#ECE5D7",
    description: "Инструкция, которую нам забывают выдать при рождении.",
    body: [
      "Книга Ирины Чикуновой «Игра в жизнь. Инструкция, которую нам забывают выдать при рождении».",
      "В открытой версии доступны только сведения о книге.",
    ],
    source: "https://hamiliya.global/books/",
    sourceLabel: "Официальный каталог Хамилии",
  },
  {
    id: "symbols",
    title: "Символы Хамилии",
    eyebrow: "СПРАВОЧНИК СИМВОЛОВ",
    kind: "Статьи",
    access: "free",
    image: require("../../assets/images/symbol-whole.png"),
    color: "#E9E1EE",
    description: "Знакомство со знаками, которые встречаются в коллекции.",
    body: [
      "В справочнике четыре карточки. В открытой версии приложения для них созданы условные иллюстрации.",
      "Выберите тему и нажмите на закладку, чтобы сохранить карточку в своей библиотеке.",
    ],
    source: "https://hamiliya.global/",
    sourceLabel: "Хамилия · hamiliya.global",
  },
  {
    id: "codes",
    title: "Цифровые коды",
    eyebrow: "БИБЛИОТЕКА ХАМИЛИИ",
    kind: "Книги",
    access: "preview",
    image: media.codes,
    color: "#DEE7EC",
    description: "Авторская книга Ирины Чикуновой.",
    body: [
      "«Цифровые коды» — книга Ирины Чикуновой, представленная в официальном каталоге Хамилии.",
      "В открытой версии доступны только сведения о книге. Карточку можно сохранить.",
    ],
    source: "https://hamiliya.global/books/",
    sourceLabel: "Официальный каталог Хамилии",
  },
  {
    id: "academy",
    title: "Академия Хамилия",
    eyebrow: "ОБРАЗОВАНИЕ",
    kind: "Курсы",
    access: "preview",
    image: media.academy,
    color: "#E7E9DC",
    description: "Тренировочный курс и заметки к урокам.",
    body: [
      "Академия Хамилия — образовательный проект Ирины Чикуновой.",
      "Откройте тренировочный курс, чтобы посмотреть список уроков и добавить заметки. Прогресс сохраняется на вашем устройстве.",
    ],
    source: "https://hamiliya.global/ob-akademii/",
    sourceLabel: "Об Академии · hamiliya.global",
  },
  {
    id: "absolute",
    title: "Устройство Абсолюта",
    eyebrow: "КНИГА ИРИНЫ ЧИКУНОВОЙ",
    kind: "Книги",
    access: "preview",
    image: media.absolute,
    color: "#E7E0EA",
    description: "Цивилизация Хамилия. Первая книга серии.",
    body: [
      "Книга «Цивилизация Хамилия. Устройство Абсолюта» представлена в официальных материалах Хамилии.",
      "В открытой версии доступны только сведения о книге.",
    ],
    source: "https://hamiliya.global/books/",
    sourceLabel: "Официальный каталог Хамилии",
  },
  {
    id: "irina-quote",
    title: "Вопросы для размышления",
    eyebrow: "ДЕМО",
    kind: "Статьи",
    access: "free",
    image: media.irina,
    color: "#E6EBDD",
    description: "Вопрос дня и закладки.",
    body: [
      "На главной странице каждый день появляется вопрос. Добавьте его в закладки, чтобы вернуться к нему позже.",
    ],
    source: "",
    sourceLabel: "Открытая версия приложения",
  },
];
export const symbols = [
  {
    id: "whole",
    name: "Я есть всё",
    theme: "Внутренняя опора",
    image: require("../../assets/images/symbol-whole.png"),
    color: "#E6EBDD",
    text: "Вспомните ситуацию, когда собственный опыт помог вам принять решение.",
  },
  {
    id: "love",
    name: "Любовь — LOVE",
    theme: "Внимание и забота",
    image: require("../../assets/images/symbol-love.png"),
    color: "#EBDDE2",
    text: "Как сегодня можно проявить заботу о близком человеке?",
  },
  {
    id: "partnership",
    name: "Партнёрство",
    theme: "Равный диалог",
    image: require("../../assets/images/symbol-partnership.png"),
    color: "#E3E8EC",
    text: "Что помогает вам услышать собеседника, даже если вы с ним не согласны?",
  },
  {
    id: "femininity",
    name: "Женственность",
    theme: "Свой ритм",
    image: require("../../assets/images/symbol-femininity.png"),
    color: "#EAE3EF",
    text: "Вспомните занятие, для которого вам хочется освободить больше времени.",
  },
];
export function searchMaterials(query: string, kind = "Всё") {
  const normalize = (text: string) =>
    text.toLocaleLowerCase("ru").replace(/ё/g, "е");
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  return materials.filter((item) => {
    const atlas =
      item.id === "symbols"
        ? symbols
            .map((symbol) => `${symbol.name} ${symbol.theme} ${symbol.text}`)
            .join(" ")
        : "";
    const corpus = normalize(
      `${item.title} ${item.description} ${item.eyebrow} ${item.body.join(" ")} ${atlas}`,
    );
    return (
      (kind === "Всё" || item.kind === kind) &&
      words.every((word) => corpus.includes(word))
    );
  });
}
