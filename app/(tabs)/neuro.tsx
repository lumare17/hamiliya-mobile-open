import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import {
  Page,
  Type,
  Tap,
  Icon,
  Section,
  Button,
} from "../../src/ui/components";
import { colors as c, fonts as f } from "../../src/ui/theme";
import { media } from "../../src/content/catalog";
import { neuroAssistants } from "../../src/content/neuro-assistants";

export default function Neuro() {
  return (
    <Page title="Нейрохамилия">
      <View style={styles.service}>
        <View style={styles.identity}>
          <Image
            source={media.symbol}
            contentFit="contain"
            style={styles.symbol}
          />
        </View>
        <Type accessibilityRole="header" style={styles.serviceTitle}>
          Ответы на ваши вопросы
        </Type>
        <Type style={styles.description}>
          Задавайте вопросы нейроассистенту и уточняйте ответы в беседе. В основе
          ответов — специализированная база знаний Нейрохамилии.
        </Type>
        <View style={styles.quota}>
          <View style={{ flex: 1 }}>
            <Type style={styles.quotaTitle}>
              Ответы в приложении пока недоступны
            </Type>
            <Type style={styles.caption}>Подключаем сервис</Type>
          </View>
        </View>
        <Tap
          label="Бесплатный доступ и Premium"
          onPress={() => router.push("/access")}
        >
          <View style={styles.accessButton}>
            <Type style={styles.accessLabel}>Бесплатно и Premium</Type>
            <Icon name="chevron" color={c.green} size={20} />
          </View>
        </Tap>
      </View>
      <Section title="Выберите помощника">
        {neuroAssistants.map((assistant) => (
          <Tap
            key={assistant.id}
            label={`${assistant.title}. ${assistant.role}.${assistant.premium ? " Premium." : ""} О помощнике`}
            onPress={() =>
              router.push({
                pathname: "/chat",
                params: { assistant: assistant.id },
              })
            }
          >
            <View style={styles.assistant}>
              <View style={styles.assistantIcon}>
                <Icon name={assistant.icon} color={c.green} size={24} />
              </View>
              <View style={{ flex: 1 }}>
                <Type style={styles.assistantTitle}>{assistant.title}</Type>
                <Type style={styles.assistantDescription}>
                  {assistant.role}
                </Type>
                {assistant.premium && (
                  <Type style={styles.premium}>Premium</Type>
                )}
              </View>
              <Icon name="chevron" color={c.green} size={20} />
            </View>
          </Tap>
        ))}
      </Section>
      <Section title="Музыка">
        <Tap label="Открыть каталог музыки без аудио" onPress={() => router.push("/music")}>
          <View style={styles.musicRow}>
            <View style={styles.assistantIcon}>
              <Icon name="music" color={c.green} size={24} />
            </View>
            <View style={{ flex: 1 }}>
              <Type style={styles.assistantTitle}>Медитативная музыка</Type>
              <Type style={styles.assistantDescription}>
                Каталог и избранное без воспроизведения
              </Type>
            </View>
            <Icon name="chevron" color={c.green} size={20} />
          </View>
        </Tap>
      </Section>
      <Section title="Места для изучения">
        <View style={styles.atlas}>
          <Image
            source={require("../../assets/images/journey-place.jpg")}
            style={{ width: "100%", aspectRatio: 1.65 }}
            contentFit="cover"
          />
          <View style={{ padding: 18 }}>
            <Type style={styles.assistantTitle}>Исследовать места</Type>
            <Type style={[styles.assistantDescription, { marginTop: 5 }]}>
              Алтай, Телецкое озеро и Кайлас: географические справки.
            </Type>
            <Type style={styles.serviceNote}>
              Авторский Сакральный Атлас Нейрохамилии подключим позже.
            </Type>
            <View style={{ marginTop: 16 }}>
              <Button secondary onPress={() => router.push("/sacred-atlas")}>
                Открыть подборку
              </Button>
            </View>
          </View>
        </View>
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  service: { padding: 22, borderRadius: 14, backgroundColor: c.white },
  identity: { flexDirection: "row", alignItems: "center", gap: 14 },
  symbol: { width: 46, height: 46 },
  serviceTitle: {
    fontSize: 22,
    lineHeight: 29,
    fontFamily: f.bold,
    marginTop: 20,
  },
  description: { color: c.muted, marginTop: 8, lineHeight: 25 },
  serviceNote: { color: c.muted, fontSize: 12, lineHeight: 20, marginTop: 12 },
  quota: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderColor: c.line,
    paddingTop: 17,
    marginTop: 21,
    gap: 8,
  },
  quotaTitle: { fontSize: 14, fontFamily: f.bold },
  caption: { color: c.muted, fontSize: 13, lineHeight: 21 },
  accessButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 10,
  },
  accessLabel: { fontFamily: f.bold, fontSize: 14, color: c.green },
  assistant: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 19,
    borderBottomWidth: 1,
    borderColor: c.line,
  },
  assistantIcon: {
    width: 46,
    height: 46,
    backgroundColor: c.sage,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  assistantTitle: { fontSize: 16, lineHeight: 24, fontFamily: f.bold },
  assistantDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: c.muted,
    marginTop: 4,
  },
  premium: {
    color: c.plum,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
    fontFamily: f.medium,
  },
  atlas: { backgroundColor: c.white, borderRadius: 13, overflow: "hidden" },
  musicRow: {
    backgroundColor: c.white,
    borderRadius: 12,
    padding: 18,
    gap: 14,
    flexDirection: "row",
    alignItems: "center",
  },
});
