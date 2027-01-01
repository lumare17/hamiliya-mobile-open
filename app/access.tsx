import { useState } from "react";
import { ScrollView, View, StyleSheet } from "react-native";
import { Page, Type, Tap, Button } from "../src/ui/components";
import { AccessPlanGroup } from "../src/ui/AccessPlanGroup";
import { colors as c, fonts as f } from "../src/ui/theme";
import { planComparison, servicePlans } from "../src/content/service-plans";

type Plan = "free" | "premium";
const groups = [
  {
    id: "chats",
    title: "Чаты с помощниками",
    rows: planComparison.slice(1, 4),
    free: "Два помощника · по 1 чату",
    premium: "По 3 чата у каждого",
  },
  {
    id: "media",
    title: "Музыка и Атлас",
    rows: planComparison.slice(4, 6),
    free: "Открытые треки и места",
    premium: "Вся коллекция и все места",
  },
  {
    id: "extra",
    title: "Дополнительные возможности",
    rows: planComparison.slice(6),
    free: "Новости и калькулятор кодов",
    premium: "Голос, фото цифр, рекомендации",
  },
] as const;

export default function Access() {
  // Comparing a plan never changes this device's demo rights or starts checkout.
  const [plan, setPlan] = useState<Plan>("premium");
  const viewed = servicePlans[plan];
  return (
    <Page back scroll={false}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
      >
        <Type display accessibilityRole="header" style={s.pageTitle}>
          Доступ к сервисам
        </Type>
        <View style={s.switch}>
          {(["free", "premium"] as const).map((value) => (
            <Tap
              key={value}
              selected={plan === value}
              label={
                value === "premium"
                  ? "Посмотреть условия Premium"
                  : "Посмотреть бесплатные условия"
              }
              onPress={() => setPlan(value)}
              style={{ flex: 1 }}
            >
              <View style={[s.option, plan === value && s.selectedOption]}>
                <Type style={[s.optionText, plan === value && s.selectedText]}>
                  {value === "premium" ? "Premium" : "Бесплатно"}
                </Type>
              </View>
            </Tap>
          ))}
        </View>
        <Type style={s.comparisonNote}>
          Пример тарифов за октябрь 2026 года. Подключить подписку в этой
          версии приложения нельзя.
        </Type>
        <View
          style={s.quota}
          accessible
          accessibilityLabel={`${viewed.dailyRequests} ${plan === "free" ? "запрос в сутки" : "запросов в сутки"}. Общий лимит для всех помощников.`}
        >
          <Type style={s.quotaNumber}>{viewed.dailyRequests}</Type>
          <View style={{ flex: 1 }}>
            <Type style={s.quotaTitle}>
              {plan === "free" ? "запрос в сутки" : "запросов в сутки"}
            </Type>
            <Type style={s.caption}>Общий лимит для всех помощников</Type>
          </View>
        </View>
        {groups.map((group) => (
          <AccessPlanGroup
            key={group.id}
            testID={`access-group-${group.id}`}
            title={group.title}
            preview={group[plan]}
            initiallyOpen={group.id === "chats"}
          >
            {group.rows.map((row) => (
              <View
                key={row.feature}
                style={s.row}
                accessible
                accessibilityLabel={`${row.feature}: ${row[plan]}`}
              >
                <Type style={s.feature}>{row.feature}</Type>
                <Type style={s.value}>{row[plan]}</Type>
              </View>
            ))}
            {group.id === "chats" && (
              <Type style={[s.note, { marginTop: 10 }]}>
                Запросы во всех чатах расходуют общий суточный лимит. Количество
                чатов указано отдельно.
              </Type>
            )}
            {group.id === "media" && (
              <View>
                <Type style={[s.note, { marginTop: 10 }]}>
                  Одна подписка для полной музыкальной коллекции, Нейрохамилии и
                  Сакрального Атласа.
                </Type>
                <View style={s.mediaNote}>
                  <Type style={s.mediaNoteText}>
                    В этой версии приложения можно посмотреть каталог и
                    добавить треки в избранное. Аудиозаписей в ней нет.
                  </Type>
                </View>
              </View>
            )}
          </AccessPlanGroup>
        ))}
        <View style={s.independent}>
          <Type style={s.heading}>Курсы и книги — отдельно</Type>
          <Type style={s.note}>
            Вы покупаете их отдельно. Окончание подписки на сервисы не закрывает
            купленную электронную книгу или оплаченный курс.
          </Type>
        </View>
        <Type style={s.source}>
          Условия: hamiliya369.com/pricing{"\n"}Проверено 22 октября 2026
        </Type>
      </ScrollView>
      <View style={s.footer}>
        <Type style={s.footerNote}>Подписка в приложении пока недоступна.</Type>
      </View>
    </Page>
  );
}

const s = StyleSheet.create({
  content: { paddingBottom: 18 },
  pageTitle: { fontSize: 30, lineHeight: 40, letterSpacing: -0.7 },
  demoLabel: {
    fontSize: 11,
    lineHeight: 18,
    color: c.plum,
    marginTop: 8,
    marginBottom: 18,
  },
  switch: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 11,
    backgroundColor: c.sage,
  },
  option: {
    minHeight: 44,
    paddingHorizontal: 6,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  selectedOption: { backgroundColor: c.white },
  optionText: {
    fontSize: 14,
    lineHeight: 22,
    fontFamily: f.medium,
    color: c.ink,
  },
  selectedText: { color: c.green, fontFamily: f.bold },
  comparisonNote: {
    fontSize: 11,
    lineHeight: 18,
    color: c.muted,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 17,
  },
  quota: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    borderRadius: 12,
    backgroundColor: c.white,
    marginBottom: 20,
  },
  quotaNumber: {
    fontSize: 43,
    lineHeight: 48,
    letterSpacing: -1.8,
    fontFamily: f.medium,
    color: c.green,
    fontVariant: ["tabular-nums"],
  },
  quotaTitle: { fontSize: 14, lineHeight: 21, fontFamily: f.bold },
  caption: { fontSize: 12, lineHeight: 19, color: c.muted, marginTop: 3 },
  row: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 16,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderColor: c.line,
  },
  feature: { flex: 1, fontSize: 13, lineHeight: 21 },
  value: {
    flexShrink: 1,
    maxWidth: "46%",
    fontSize: 13,
    lineHeight: 21,
    color: c.green,
    fontFamily: f.bold,
    textAlign: "right",
  },
  mediaNote: {
    padding: 11,
    borderRadius: 7,
    backgroundColor: c.lavender,
    marginTop: 8,
  },
  mediaNoteText: { fontSize: 12, lineHeight: 19, color: c.plum },
  independent: {
    marginTop: 22,
    paddingTop: 20,
    borderTopWidth: 1,
    borderColor: c.line,
  },
  heading: {
    fontSize: 14,
    lineHeight: 22,
    fontFamily: f.bold,
    marginBottom: 5,
  },
  note: { fontSize: 13, lineHeight: 21, color: c.muted },
  source: {
    fontSize: 11,
    lineHeight: 18,
    color: c.muted,
    marginTop: 15,
    marginBottom: 18,
  },
  footer: { borderTopWidth: 1, borderColor: c.line, paddingTop: 14 },
  footerNote: {
    fontSize: 11,
    lineHeight: 18,
    color: c.muted,
    textAlign: "center",
    marginTop: 8,
  },
});
