/**
 * Roles read in the official service on 22 October 2026;
 * assistant names and access rechecked on 25 October 2026.
 * Example questions are prompts to explain each role, never recorded AI answers.
 * This catalogue does not connect the service or grant access to a conversation.
 */
export const neuroAssistants = [
  {
    id: "hamiliya",
    title: "Нейро-Хамилия",
    role: "Проводник галактических знаний",
    description:
      "Примеры вопросов о Хамилии и её материалах.",
    icon: "spark",
    premium: false,
    examples: [
      "С чего начать знакомство со знаниями Хамилии?",
      "Помоги разобраться в теме матричных кодов.",
    ],
  },
  {
    id: "earthGuide",
    title: "Нейро-Проводник Земли",
    role: "Хранитель знаний Земли",
    description:
      "Примеры вопросов о Земле и сакральных местах.",
    icon: "grid",
    premium: false,
    examples: [
      "Расскажи о сакральных местах.",
      "С чего начать изучение знаний Земли?",
    ],
  },
  {
    id: "chef",
    title: "Нейро-Шеф-Повар",
    role: "Кулинарный помощник",
    description: "Примеры вопросов о продуктах и рецептах.",
    icon: "heart",
    premium: true,
    examples: [
      "Что приготовить из продуктов, которые есть дома?",
      "Подскажи рецепт ужина без мяса.",
    ],
  },
] as const;

export function findNeuroAssistant(id: unknown) {
  return (
    neuroAssistants.find((assistant) => assistant.id === id) ?? neuroAssistants[0]
  );
}
