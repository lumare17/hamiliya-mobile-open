// Sample product data from October 2026. Illustrations are placeholders.
export type WearProduct = {
  id: string;
  title: string;
  officialName: string;
  color: string;
  sku: string;
  description: string;
  sizes: readonly string[];
  image: number;
  additionalImages?: readonly number[];
  url: string;
};

export const wearProducts: readonly WearProduct[] = [
  {
    id: "kurtka-panaja",
    title: "Куртка «Панайя»",
    officialName: "Куртка Панайя",
    color: "Светло-серый",
    sku: "74.016",
    description: "Куртка светло-серого цвета. В составе ткани 70% шерсти и 30% полиэстера.",
    sizes: ["XS", "S", "M", "L"],
    image: require("../../assets/images/wear-panaya-light-grey.jpg"),
    additionalImages: [
      require("../../assets/images/wear-panaya-light-grey-02.jpg"),
    ],
    url: "https://hamiliya.global/apparel/product/kurtka-panaja",
  },
  {
    id: "longsliv-isida-olivkovyj",
    title: "Лонгслив «Исида»",
    officialName: "Лонгслив Исида Оливковый",
    color: "Оливковый",
    sku: "57.079",
    description: "Оливковый лонгслив из хлопкового футера. Крой прямой, края открытые.",
    sizes: ["XS", "S", "M", "L"],
    image: require("../../assets/images/wear-isida-olive.jpg"),
    url: "https://hamiliya.global/apparel/product/longsliv-isida-olivkovyj",
  },
  {
    id: "longsliv-alikotta-pudrovo-rozovyj-viskoza",
    title: "Лонгслив «Аликотта»",
    officialName: "Лонгслив Аликотта Пудрово-розовый Вискоза",
    color: "Пудрово-розовый",
    sku: "57.090",
    description: "Лонгслив свободного кроя из вискозы со спандексом.",
    sizes: ["Свободный крой"],
    image: require("../../assets/images/wear-alikotta-powder.jpg"),
    url: "https://hamiliya.global/apparel/product/longsliv-alikotta-pudrovo-rozovyj-viskoza",
  },
  {
    id: "plate-irinda-rozovyj",
    title: "Платье «Иринда»",
    officialName: "Платье Иринда Розовый",
    color: "Розовый",
    sku: "52.055",
    description: "Розовое платье из ткани на основе хлопка.",
    sizes: ["ONE SIZE · единый размер"],
    image: require("../../assets/images/wear-irinda-pink.jpg"),
    url: "https://hamiliya.global/apparel/product/plate-irinda-rozovyj",
  },
  {
    id: "bruki-dzatara-grafit",
    title: "Брюки «Джатара»",
    officialName: "Брюки Джатара Графит",
    color: "Графит",
    sku: "58.065",
    description: "Брюки из хлопка в графитовом оттенке.",
    sizes: ["Свободный крой"],
    image: require("../../assets/images/wear-dzhatara-graphite.jpg"),
    url: "https://hamiliya.global/apparel/product/bruki-dzatara-grafit",
  },
];

export const featuredWearProduct = wearProducts[0];

export const wearDayTimeZone = "Europe/Moscow";

export function getWearDayKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: wearDayTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((value) => value.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** Date-seeded FNV-1a: one stable Moscow-day choice, without random state/storage. */
export function getWearProductForDay(dayKey: string): WearProduct {
  let hash = 2166136261;
  for (const character of `hamiliya-wear-002:${dayKey}`) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return wearProducts[(hash >>> 0) % wearProducts.length];
}

export function formatWearDay(dayKey: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone: wearDayTimeZone,
    day: "numeric",
    month: "long",
  }).format(new Date(`${dayKey}T12:00:00+03:00`));
}
