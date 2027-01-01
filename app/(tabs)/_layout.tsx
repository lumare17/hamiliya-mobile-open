import { Tabs } from "expo-router";
import { colors as c } from "../../src/ui/theme";

// The shared app shell owns the bar, including when a stack page is open.
export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: c.paper },
        animation: "none",
        lazy: true,
      }}
      tabBar={() => null}
    >
      <Tabs.Screen name="index" options={{ title: "Главная" }} />
      <Tabs.Screen name="knowledge" options={{ title: "Знания" }} />
      <Tabs.Screen name="neuro" options={{ title: "Нейрохамилия" }} />
      <Tabs.Screen name="projects" options={{ title: "Проекты" }} />
      <Tabs.Screen name="me" options={{ title: "Профиль" }} />
    </Tabs>
  );
}
