import { View, StyleSheet } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Page, Type, Icon, Section, Button } from "../src/ui/components";
import { colors as c, fonts as f } from "../src/ui/theme";
import { findNeuroAssistant } from "../src/content/neuro-assistants";

export default function Chat() {
  const { assistant: requestedAssistant } = useLocalSearchParams<{
    assistant?: string;
  }>();
  const assistant = findNeuroAssistant(requestedAssistant);

  return (
    <Page back title={assistant.title}>
      <View style={s.intro}>
        <View style={s.identity}>
          <View style={s.icon}>
            <Icon name={assistant.icon} size={28} color={c.green} />
          </View>
          {assistant.premium && <Type style={s.premium}>Premium</Type>}
        </View>
        <Type accessibilityRole="header" style={s.title}>
          {assistant.role}
        </Type>
        <Type style={s.description}>{assistant.description}</Type>
      </View>

      <Section title="Как устроена беседа">
        <Type style={s.body}>
          Вы задаёте вопрос и получаете развёрнутый ответ на основе базы знаний.
          Продолжайте разговор, чтобы уточнить ответ и разобраться в теме.
        </Type>
        <Type style={s.caption}>
          Нейрохамилия предназначена для информации и обучения.
        </Type>
      </Section>

      <Section title="Примеры вопросов">
        {assistant.examples.map((question) => (
          <View key={question} style={s.question}>
            <Type style={s.questionText}>{question}</Type>
          </View>
        ))}
      </Section>

      <View style={s.notice}>
        <Type style={s.noticeTitle}>Ответы в приложении пока недоступны</Type>
        <Type style={s.caption}>Подключаем сервис</Type>
      </View>
      <Button secondary onPress={() => router.push("/access")}>
        Бесплатно и Premium
      </Button>
    </Page>
  );
}

const s = StyleSheet.create({
  intro: { paddingTop: 10 },
  identity: { flexDirection: "row", alignItems: "center", gap: 12 },
  icon: {
    width: 56,
    height: 56,
    borderRadius: 15,
    backgroundColor: c.sage,
    alignItems: "center",
    justifyContent: "center",
  },
  premium: {
    color: c.plum,
    backgroundColor: c.lavender,
    fontSize: 12,
    fontFamily: f.bold,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 7,
  },
  title: {
    fontFamily: f.bold,
    fontSize: 25,
    lineHeight: 34,
    letterSpacing: -0.4,
    marginTop: 19,
  },
  description: { color: c.muted, fontSize: 16, lineHeight: 26, marginTop: 10 },
  body: { fontSize: 15, lineHeight: 25 },
  caption: { color: c.muted, fontSize: 13, lineHeight: 22, marginTop: 8 },
  question: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: c.white,
    marginBottom: 10,
  },
  questionText: { fontSize: 15, lineHeight: 24 },
  notice: {
    marginTop: 22,
    marginBottom: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderColor: c.line,
  },
  noticeTitle: { fontFamily: f.bold, fontSize: 14, lineHeight: 22 },
});
