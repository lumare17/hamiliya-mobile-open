import { View, StyleSheet } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Page, Type, Button, Icon } from "../src/ui/components";
import { colors as c, fonts as f } from "../src/ui/theme";
import { openLibrary } from "../src/navigation";

export default function Service() {
  const { kind = "codes" } = useLocalSearchParams<{ kind?: string }>();
  const gifts = kind === "gifts";
  const nutrition = kind === "nutrition";
  const title = gifts
    ? "Подарочные сертификаты"
    : nutrition
      ? "Хамилия Nutrition"
      : "Хамилия Код";
  return (
    <Page back title={title}>
      <View style={s.introduction}>
        <Icon name={gifts ? "heart" : "grid"} size={30} color={c.green} />
        <Type accessibilityRole="header" style={s.title}>
          {gifts
            ? "Подарочные сертификаты"
            : nutrition
              ? "Кулинарный помощник"
              : "Работа с цифровыми кодами"}
        </Type>
        <Type style={s.description}>
          {gifts
            ? "Сертификаты пока недоступны. Выбрать книги и другие материалы можно в разделе знаний."
            : nutrition
              ? "Нейро-Шеф-Повар пока недоступен. В разделе помощника собраны переходы к материалам приложения."
              : "Расчёт пока недоступен. В открытом курсе есть видео о временном коде, кодах и мантре."}
        </Type>
      </View>
      {!nutrition && (
        <View style={{ marginBottom: 14 }}>
          <Button disabled onPress={() => {}}>
            {gifts ? "Сертификаты пока недоступны" : "Расчёт пока недоступен"}
          </Button>
        </View>
      )}
      <Button
        secondary
        onPress={() => {
          if (gifts) openLibrary({ kind: "Книги" });
          else if (nutrition)
            router.push({ pathname: "/chat", params: { assistant: "chef" } });
          else router.push("/learning");
        }}
      >
        {gifts
          ? "Посмотреть книги"
          : nutrition
            ? "Открыть раздел помощника"
            : "Открыть курс"}
      </Button>
    </Page>
  );
}
const s = StyleSheet.create({
  introduction: { paddingVertical: 24, gap: 16, marginBottom: 10 },
  title: { fontFamily: f.bold, fontSize: 21, lineHeight: 29 },
  description: { color: c.muted, fontSize: 15, lineHeight: 25 },
});
