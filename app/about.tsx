import { View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Page, Type, Tap, Icon, Eyebrow } from "../src/ui/components";
import { colors as c, fonts as f } from "../src/ui/theme";
import { media } from "../src/content/catalog";
import { openProjectDestination } from "../src/navigation";
import { APP_VERSION, releaseChanges } from "../src/release";

const links = [
  {
    label: "Хамилия",
    note: "Официальный сайт",
    url: "https://hamiliya.global/",
  },
  {
    label: "Академия",
    note: "Об Академии и Ирине Чикуновой",
    url: "https://hamiliya.global/ob-akademii/",
  },
  {
    label: "Нейрохамилия",
    note: "О проекте",
    url: "https://hamiliya369.com/about",
  },
];
export default function About() {
  return (
    <Page back title="О приложении">
      <View style={styles.brand}>
        <Image
          source={media.symbol}
          contentFit="contain"
          style={{ width: 94, height: 94 }}
        />
        <Type style={styles.wordmark}>HAMILIYA OPEN</Type>
        <Eyebrow>ПРОЕКТЫ ХАМИЛИИ</Eyebrow>
      </View>
      <Type display accessibilityRole="header" style={styles.heading}>
        Хамилия
      </Type>
      <Type style={styles.paragraph}>
        В открытой версии используются демонстрационные иллюстрации и каталог
        2026 года. Условия на сайтах проектов могут отличаться.
      </Type>
      <View style={styles.version}>
        <Eyebrow>{`ВЕРСИЯ ${APP_VERSION}`}</Eyebrow>
        <Type style={styles.versionText}>
          Здесь собраны направления Хамилии, книги и справочник символов.
          Материалы можно сохранять на этом устройстве.
        </Type>
        <Type style={styles.versionText}>
          Профиль, учебный прогресс и избранная музыка сохраняются на этом
          устройстве. Общий аккаунт и синхронизация пока недоступны.
        </Type>
        <Type style={[styles.versionText, { fontFamily: f.bold }]}>
          В этом обновлении
        </Type>
        {releaseChanges.map((change) => (
          <Type key={change} style={styles.versionText}>
            {change}
          </Type>
        ))}
      </View>
      <Type display accessibilityRole="header" style={styles.subheading}>
        Направления
      </Type>
      {links.map((link) => (
        <Tap
          key={link.url}
          onPress={() => openProjectDestination(link.url)}
          label={`Открыть направление: ${link.label}`}
        >
          <View style={styles.link}>
            <View style={{ flex: 1 }}>
              <Type style={{ fontFamily: f.bold }}>{link.label}</Type>
              <Type style={styles.note}>{link.note}</Type>
            </View>
            <Icon name="chevron" size={19} />
          </View>
        </Tap>
      ))}
      <Type style={styles.footer}>
        Материалы и названия принадлежат их правообладателям.
      </Type>
    </Page>
  );
}
const styles = StyleSheet.create({
  brand: { alignItems: "center", paddingTop: 8, paddingBottom: 30, gap: 17 },
  wordmark: {
    fontFamily: f.medium,
    fontSize: 20,
    letterSpacing: 5,
    lineHeight: 29,
  },
  heading: { fontSize: 29, lineHeight: 37, marginBottom: 16 },
  paragraph: { fontSize: 15, lineHeight: 26 },
  version: {
    backgroundColor: c.sage,
    borderRadius: 17,
    padding: 20,
    marginTop: 27,
  },
  versionText: { fontSize: 14, lineHeight: 23, marginTop: 11 },
  subheading: { fontSize: 22, lineHeight: 29, marginTop: 31, marginBottom: 9 },
  link: {
    minHeight: 81,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderColor: c.line,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  note: { color: c.muted, fontSize: 14, lineHeight: 22, marginTop: 4 },
  error: {
    backgroundColor: c.sand,
    padding: 13,
    borderRadius: 12,
    marginTop: 17,
  },
  footer: { color: c.muted, fontSize: 10, lineHeight: 19, marginTop: 24 },
});
