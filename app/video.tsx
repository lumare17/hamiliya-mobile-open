import { View, StyleSheet } from "react-native";
import { Page, Type } from "../src/ui/components";
import { colors as c, fonts as f } from "../src/ui/theme";
import { VideoPlayer } from "../src/ui/video-player";
import { getVideoById } from "../src/content/video";
import { useDailyContent } from "../src/use-daily-content";
import { useLocalSearchParams } from "expo-router";

export default function VideoDay() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const daily = useDailyContent();
  const dayVideo = getVideoById(id, daily.videos) ?? daily.video;
  return (
    <Page back title="Видео дня">
      <VideoPlayer videoId={dayVideo.id} title={dayVideo.fullTitle} />
      <View style={s.body}>
        <Type style={s.channel}>
          {dayVideo.channel}
          {dayVideo.duration ? ` · ${dayVideo.duration}` : ""}
        </Type>
        <Type accessibilityRole="header" style={s.title}>
          {dayVideo.fullTitle}
        </Type>
        <Type style={s.source}>Официальный YouTube-канал @Hamiliya369</Type>
        <Type style={s.note}>
          Смотрите здесь, в приложении. Для воспроизведения нужен интернет.
        </Type>
      </View>
    </Page>
  );
}
const s = StyleSheet.create({
  body: { marginTop: 22 },
  channel: { fontSize: 14, lineHeight: 23, color: c.muted },
  title: { fontSize: 23, lineHeight: 32, fontFamily: f.bold, marginTop: 10 },
  source: { fontSize: 14, lineHeight: 23, color: c.muted, marginTop: 22 },
  note: { fontSize: 14, lineHeight: 23, color: c.muted, marginTop: 10 },
});
