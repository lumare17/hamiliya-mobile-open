/** Published offer, checked in the pricing UI on 22 October 2026.
 * Describes plan capacity, never remaining usage or the visitor's actual plan.
 * Protected operations and daily quota windows must be enforced by the service.
 */
export const servicePlans = {
  source: "https://hamiliya369.com/pricing",
  free: {
    dailyRequests: 1,
    chats: { hamiliya: 1, earthGuide: 1, chef: 0 },
    dailyCodePhotos: 0,
    voiceInput: false,
    voiceOutput: false,
    weeklyRecommendations: false,
  },
  premium: {
    dailyRequests: 35,
    chats: { hamiliya: 3, earthGuide: 3, chef: 3 },
    dailyCodePhotos: 9,
    voiceInput: true,
    voiceOutput: true,
    weeklyRecommendations: true,
  },
} as const;

export const planComparison = [
  {
    feature: "Запросы во всех чатах",
    free: "1 в сутки",
    premium: "35 в сутки",
  },
  { feature: "Нейро-Хамилия", free: "1 чат", premium: "3 чата" },
  { feature: "Нейро-Проводник Земли", free: "1 чат", premium: "3 чата" },
  { feature: "Нейро-Шеф-Повар", free: "—", premium: "3 чата" },
  { feature: "Музыка", free: "Открытые треки", premium: "Вся коллекция" },
  { feature: "Сакральный Атлас", free: "Открытые места", premium: "Все места" },
  { feature: "Новости", free: "Да", premium: "Да" },
  { feature: "Калькулятор матричных кодов", free: "Да", premium: "Да" },
  { feature: "Фото цифр · Хамилия Код", free: "—", premium: "До 9 в сутки" },
  { feature: "Озвучка ответов", free: "—", premium: "Да" },
  { feature: "Голосовой ввод", free: "—", premium: "Да" },
  { feature: "Рекомендации на неделю", free: "—", premium: "Да" },
] as const;
