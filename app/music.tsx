import {
  createElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { Platform, View, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import {
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
} from "expo-audio";
import Slider from "@react-native-community/slider";
import { Page, Type, Tap, Icon, Button } from "../src/ui/components";
import { colors as c, fonts as f } from "../src/ui/theme";
import { musicTracks, type MusicTrack } from "../src/content/music";
import { MusicTransportIcon } from "../src/ui/MusicTransportIcon";
import { useMusicFavorites } from "../src/music-favorites";

const time = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
type MusicFilter = "all" | "favorites";
type PlayableTrack = MusicTrack & { audio: number; premium: false };
function isPlayable(track: MusicTrack | undefined): track is PlayableTrack {
  return track !== undefined && track.audio !== null && !track.premium;
}
const playableIndexes = musicTracks
  .map((_, index) => index)
  .filter((index) => isPlayable(musicTracks[index]));
function Player({
  track,
  next,
  reload,
  favorite,
  favoritesReady,
  toggleFavorite,
}: {
  track: PlayableTrack;
  next: (direction: number) => void;
  reload: () => void;
  favorite: boolean;
  favoritesReady: boolean;
  toggleFavorite: () => void;
}) {
  const player = useAudioPlayer(track.audio, {
    updateInterval: 500,
    // Load the full file on web so seeking also works before the PWA cache is ready.
    downloadFirst: Platform.OS === "web",
  });
  const status = useAudioPlayerStatus(player);
  const [failure, setFailure] = useState("");
  const [scrubbing, setScrubbing] = useState<number | null>(null);
  const seekVersion = useRef(0);
  const hasError = Boolean(status.error || failure);
  const duration =
    status.isLoaded && Number.isFinite(status.duration) && status.duration > 0
      ? status.duration
      : track.durationSeconds;
  const current = Math.min(
    Math.max(Number.isFinite(status.currentTime) ? status.currentTime : 0, 0),
    duration,
  );
  const position = scrubbing ?? current;
  useEffect(() => {
    if (Platform.OS !== "web") {
      void setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
      }).catch(() =>
        setFailure(
          "Не удалось подготовить звук. Попробуйте загрузить композицию ещё раз.",
        ),
      );
    }
  }, []);
  useFocusEffect(
    useCallback(
      () => () => {
        try {
          player.pause();
        } catch {
          /* Player may already be released on unmount. */
        }
      },
      [player],
    ),
  );
  const seek = async (seconds: number) => {
    if (!status.isLoaded || hasError || !Number.isFinite(seconds)) return;
    const target = Math.min(Math.max(seconds, 0), duration);
    const version = ++seekVersion.current;
    setScrubbing(target);
    try {
      await player.seekTo(target);
      if (seekVersion.current === version) setFailure("");
    } catch {
      if (seekVersion.current === version)
        setFailure(
          "Не удалось перемотать композицию. Попробуйте загрузить её ещё раз.",
        );
    } finally {
      if (seekVersion.current === version) setScrubbing(null);
    }
  };
  const play = () => {
    setFailure("");
    try {
      if (status.playing) player.pause();
      else if (status.isLoaded && !status.isBuffering && !status.error) {
        if (status.didJustFinish || current >= duration) {
          void player
            .seekTo(0)
            .catch(() =>
              setFailure(
                "Не удалось начать композицию заново. Попробуйте ещё раз.",
              ),
            );
        }
        // Keep play synchronous with the user's tap, including replay on the web.
        player.play();
      }
    } catch {
      setFailure(
        "Звук не запустился. Попробуйте загрузить композицию ещё раз.",
      );
    }
  };
  return (
    <View style={s.player}>
      {track.image ? (
        <Image source={track.image} style={s.hero} contentFit="contain" />
      ) : (
        <View style={[s.hero, s.placeholder]}>
          <Icon name="music" size={42} color={c.green} />
        </View>
      )}
      <View>
        <View style={[s.line, { marginTop: 15 }]}>
          <View style={{ flex: 1 }}>
            <Type style={s.playerTitle}>{track.title}</Type>
            <Type style={s.meta}>Доступно бесплатно</Type>
          </View>
          <Tap
            selected={favorite}
            disabled={!favoritesReady}
            label={
              favorite
                ? `Убрать «${track.title}» из избранного`
                : `Добавить «${track.title}» в избранное`
            }
            onPress={toggleFavorite}
          >
            <View style={s.control}>
              <Icon name="heart" filled={favorite} color={c.green} />
            </View>
          </Tap>
        </View>
        {Platform.OS === "web" ? (
          createElement("input", {
            type: "range",
            tabIndex: 0,
            "aria-label": "Позиция воспроизведения",
            "aria-valuetext": `${time(position)} из ${time(duration)}`,
            min: 0,
            max: duration,
            step: 0.1,
            value: position,
            disabled: !status.isLoaded || hasError,
            onChange: (event: ChangeEvent<HTMLInputElement>) =>
              void seek(Number(event.currentTarget.value)),
            style: {
              width: "100%",
              height: 44,
              margin: "6px 0 0",
              accentColor: c.green,
              cursor: status.isLoaded && !hasError ? "pointer" : "default",
            },
          })
        ) : (
          <Slider
            accessibilityLabel="Позиция воспроизведения"
            style={{ width: "100%", height: 44, marginTop: 6 }}
            minimumValue={0}
            maximumValue={duration}
            value={position}
            disabled={!status.isLoaded || hasError}
            minimumTrackTintColor={c.green}
            maximumTrackTintColor={c.line}
            thumbTintColor={c.green}
            step={0.1}
            onSlidingStart={setScrubbing}
            onValueChange={setScrubbing}
            onSlidingComplete={(seconds) => void seek(seconds)}
          />
        )}
        <View
          style={[s.line, { justifyContent: "space-between", marginTop: -3 }]}
        >
          <Type style={s.time}>{time(position)}</Type>
          <Type style={s.time}>−{time(Math.max(0, duration - position))}</Type>
        </View>
        <View
          style={[s.line, { justifyContent: "center", gap: 30, marginTop: 12 }]}
        >
          <Tap
            label="Предыдущая композиция"
            disabled={playableIndexes.length < 2}
            onPress={() => next(-1)}
          >
            <View style={s.control}>
              <MusicTransportIcon direction="previous" />
            </View>
          </Tap>
          <Tap
            label={
              status.playing ? "Приостановить музыку" : "Воспроизвести музыку"
            }
            disabled={
              !status.playing &&
              (!status.isLoaded || status.isBuffering || hasError)
            }
            onPress={play}
          >
            <View style={s.play}>
              <Icon
                name={status.playing ? "pause" : "play"}
                size={27}
                color={c.white}
              />
            </View>
          </Tap>
          <Tap
            label="Следующая композиция"
            disabled={playableIndexes.length < 2}
            onPress={() => next(1)}
          >
            <View style={s.control}>
              <MusicTransportIcon direction="next" />
            </View>
          </Tap>
        </View>
        {hasError ? (
          <View accessibilityRole="alert" style={{ marginTop: 12 }}>
            <Type style={s.meta}>
              {failure || "Композиция не загрузилась. Попробуйте ещё раз."}
            </Type>
            <View style={{ marginTop: 12 }}>
              <Button secondary onPress={reload}>
                Загрузить ещё раз
              </Button>
            </View>
          </View>
        ) : !status.isLoaded || status.isBuffering ? (
          <Type style={[s.meta, { textAlign: "center", marginTop: 12 }]}>
            {status.isBuffering ? "Загружаем звук…" : "Загружаем композицию…"}
          </Type>
        ) : null}
      </View>
    </View>
  );
}
export default function Music() {
  const { filter: requestedFilter } = useLocalSearchParams<{
    filter?: string;
  }>();
  const [filter, setFilter] = useState<MusicFilter>(
    requestedFilter === "favorites" ? "favorites" : "all",
  );
  const favorites = useMusicFavorites();
  const [selected, setSelected] = useState(playableIndexes[0] ?? 0);
  const [attempt, setAttempt] = useState(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useFocusEffect(
    useCallback(() => {
      setFilter(requestedFilter === "favorites" ? "favorites" : "all");
    }, [requestedFilter]),
  );
  const choose = (index: number) => {
    if (!isPlayable(musicTracks[index])) return;
    setSelected(index);
    setAttempt(0);
  };
  const next = (direction: number) => {
    if (!playableIndexes.length) return;
    const position = playableIndexes.indexOf(selected);
    setSelected(
      playableIndexes[
        (position + direction + playableIndexes.length) % playableIndexes.length
      ],
    );
    setAttempt(0);
  };
  const track = musicTracks[selected];
  const visible = musicTracks
    .map((item, index) => ({ ...item, index }))
    .filter((item) => filter === "all" || favorites.ids.includes(item.id));
  const favoritesAvailable = favorites.ready && favorites.error !== "read";
  return (
    <Page back>
      <Type display accessibilityRole="header" style={s.heading}>
        Музыка
      </Type>
      <Type style={s.explanation}>
        {playableIndexes.length
          ? "Авторская музыка Нейрохамилии"
          : "В этой версии нет аудиозаписей. Нажмите на сердце, чтобы сохранить название трека в избранном."}
      </Type>
      {mounted && isPlayable(track) && (
        <Player
          key={`${track.id}-${attempt}`}
          track={track}
          next={next}
          reload={() => setAttempt((value) => value + 1)}
          favorite={favorites.ids.includes(track.id)}
          favoritesReady={favoritesAvailable}
          toggleFavorite={() => void favorites.toggle(track.id)}
        />
      )}
      <View style={s.filters}>
        {(
          [
            ["all", `Все · ${musicTracks.length}`],
            ["favorites", "Избранное"],
          ] as const
        ).map(([value, label]) => (
          <Tap
            key={value}
            style={s.filterTarget}
            selected={filter === value}
            label={label}
            onPress={() => setFilter(value)}
          >
            <View style={[s.filter, filter === value && s.active]}>
              <Type style={[s.filterText, filter === value && s.activeText]}>
                {label}
              </Type>
            </View>
          </Tap>
        ))}
      </View>
      {favorites.error ? (
        <View accessibilityRole="alert" style={s.favoritesNotice}>
          <Type style={s.noticeText}>
            {favorites.error === "read"
              ? "Не удалось прочитать избранное на этом устройстве. Повторите загрузку, чтобы добавлять и убирать композиции."
              : "Не удалось сохранить избранное на устройстве. Ваш выбор останется здесь, пока приложение открыто."}
          </Type>
          <Button
            secondary
            disabled={!favorites.ready || favorites.saving}
            onPress={() => void favorites.retry()}
          >
            {favorites.error === "read"
              ? "Загрузить избранное"
              : "Повторить сохранение"}
          </Button>
        </View>
      ) : filter === "favorites" ? (
        <View accessibilityLiveRegion="polite">
          <Type style={s.favoritesNote}>
            {!favorites.ready
              ? "Загружаем избранное…"
              : favorites.saving
                ? "Сохраняем избранное…"
                : "Избранное сохраняется на этом устройстве."}
          </Type>
        </View>
      ) : null}
      {filter === "favorites" && favoritesAvailable && !visible.length ? (
        <View style={s.empty}>
          <Type style={s.emptyTitle}>Пока нет избранных композиций</Type>
          <Type style={s.noticeText}>
            Выберите композицию в каталоге и нажмите на сердце рядом с ней.
          </Type>
          <Button secondary onPress={() => setFilter("all")}>
            Открыть каталог
          </Button>
        </View>
      ) : null}
      {visible.map((item) => {
        const favorite = favorites.ids.includes(item.id);
        return (
          <View key={item.id} style={s.track}>
            <View style={s.art}>
              {item.image ? (
                <Image
                  source={item.image}
                  contentFit="cover"
                  style={{ width: "100%", height: "100%" }}
                />
              ) : (
                <Icon name="music" color={c.green} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Type style={s.title}>{item.title}</Type>
              <Type style={s.meta}>
                {item.duration}
                {item.premium ? " · Premium" : ""}
              </Type>
            </View>
            {isPlayable(item) && (
              <Tap
                label={`Выбрать «${item.title}» в плеере`}
                selected={item.index === selected}
                onPress={() => choose(item.index)}
              >
                <View style={s.control}>
                  <Icon name={item.index === selected ? "check" : "play"} color={c.green} />
                </View>
              </Tap>
            )}
            <Tap
              selected={favorite}
              disabled={!favoritesAvailable}
              label={
                favorite
                  ? `Убрать «${item.title}» из избранного`
                  : `Добавить «${item.title}» в избранное`
              }
              onPress={() => void favorites.toggle(item.id)}
            >
              <View style={s.control}>
                <Icon name="heart" filled={favorite} color={c.green} />
              </View>
            </Tap>
          </View>
        );
      })}
    </Page>
  );
}
const s = StyleSheet.create({
  heading: { fontSize: 30, lineHeight: 40, letterSpacing: -0.7 },
  player: { marginBottom: 18 },
  hero: {
    width: "100%",
    aspectRatio: 1672 / 941,
    borderRadius: 12,
    backgroundColor: c.sage,
  },
  placeholder: {
    backgroundColor: c.sage,
    alignItems: "center",
    justifyContent: "center",
  },
  line: { flexDirection: "row", alignItems: "center", gap: 10 },
  playerTitle: {
    fontFamily: f.bold,
    fontSize: 23,
    lineHeight: 31,
    letterSpacing: -0.45,
  },
  meta: { fontSize: 12, lineHeight: 20, color: c.muted, marginTop: 2 },
  time: {
    fontSize: 12,
    lineHeight: 19,
    color: c.muted,
    fontVariant: ["tabular-nums"],
  },
  explanation: {
    fontSize: 13,
    lineHeight: 21,
    color: c.muted,
    marginTop: 4,
    marginBottom: 17,
  },
  title: { fontSize: 14, lineHeight: 22, fontFamily: f.bold },
  control: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  play: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: c.green,
    alignItems: "center",
    justifyContent: "center",
  },
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    columnGap: 8,
    borderBottomWidth: 1,
    borderColor: c.line,
    marginBottom: 1,
  },
  filterTarget: { flexShrink: 1, minHeight: 44 },
  filter: {
    paddingTop: 10,
    paddingBottom: 11,
    minHeight: 44,
    borderBottomWidth: 2,
    borderColor: "transparent",
    marginBottom: -1,
  },
  filterText: {
    fontSize: 13,
    lineHeight: 20,
    color: c.muted,
    fontFamily: f.medium,
  },
  active: { borderColor: c.green },
  activeText: { color: c.green, fontFamily: f.bold },
  favoritesNotice: { paddingVertical: 16, gap: 12 },
  favoritesNote: {
    color: c.muted,
    fontSize: 12,
    lineHeight: 20,
    paddingVertical: 12,
  },
  noticeText: { color: c.muted, fontSize: 13, lineHeight: 21 },
  empty: { paddingVertical: 22, gap: 12 },
  emptyTitle: { fontFamily: f.bold, fontSize: 16, lineHeight: 24 },
  track: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: c.line,
  },
  art: {
    width: 51,
    height: 51,
    borderRadius: 8,
    backgroundColor: c.sage,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
});
