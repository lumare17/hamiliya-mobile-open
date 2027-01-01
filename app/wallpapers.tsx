import { View, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Page, Type } from "../src/ui/components";
import { WallpaperThumbnail } from "../src/ui/wallpaper-preview";
import { colors as c } from "../src/ui/theme";
import { wallpapers } from "../src/content/wallpapers";

const groups = [
  {
    id: "glass-porcelain",
    title: "Стекло и фарфор",
    items: wallpapers.filter((item) => item.collection !== "Пространство"),
  },
  {
    id: "space",
    title: "Пространство",
    items: wallpapers.filter((item) => item.collection === "Пространство"),
  },
];

export default function Wallpapers() {
  return (
    <Page
      back
      title="Обои"
      subtitle="Фоны для вашего телефона."
    >
      <View style={s.count}>
        <Type style={s.countText}>
          {wallpapers.length} обоев
        </Type>
        <Type style={s.countText}>1080 × 1920</Type>
      </View>
      <View testID="wallpaper-grid">
        {groups.map((group) => (
          <View key={group.id} style={s.section}>
            <View style={s.sectionHeader}>
              <Type accessibilityRole="header" style={s.sectionTitle}>
                {group.title}
              </Type>
              <Type style={s.countText}>{group.items.length} обоев</Type>
            </View>
            <View style={s.grid} testID={`wallpaper-grid-${group.id}`}>
              {group.items.map((item) => (
                <View key={item.id} style={s.cell}>
                  <WallpaperThumbnail
                    item={item}
                    onPress={() =>
                      router.push({
                        pathname: "/wallpaper/[id]",
                        params: { id: item.id },
                      })
                    }
                  />
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>
    </Page>
  );
}

const s = StyleSheet.create({
  count: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 18,
    marginBottom: 16,
  },
  countText: { fontSize: 13, lineHeight: 21, color: c.muted },
  section: { marginBottom: 32 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 16,
  },
  sectionTitle: { flexShrink: 1, fontSize: 20, lineHeight: 28 },
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: "4%", rowGap: 24 },
  cell: { width: "48%" },
});
