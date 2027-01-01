import { router } from "expo-router";
import { Empty, Page } from "../src/ui/components";
export default function NotFound() {
  return (
    <Page back>
      <Empty
        title="Страница не найдена"
        text="Проверьте ссылку или вернитесь на главную."
        action="На главную"
        onPress={() => router.replace("/")}
      />
    </Page>
  );
}
