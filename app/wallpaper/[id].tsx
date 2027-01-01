import { useLocalSearchParams, router } from "expo-router";
import { Page, Empty } from "../../src/ui/components";
import { WallpaperDetail } from "../../src/ui/wallpaper-detail";
import { getWallpaper, wallpapers } from "../../src/content/wallpapers";

export function generateStaticParams() {
  return wallpapers.map(({ id }) => ({ id }));
}

export default function WallpaperPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = getWallpaper(id);
  if (!item)
    return (
      <Page back>
        <Empty
          title="Обои не найдены"
          text="Выберите другое изображение из коллекции."
          action="К обоям"
          onPress={() => router.replace("/wallpapers")}
        />
      </Page>
    );
  return <WallpaperDetail key={item.id} item={item} />;
}
