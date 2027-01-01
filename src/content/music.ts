// Public catalogue metadata checked at hamiliya369.com/music, 22 October 2026.
// Catalogue only. Add a local source only for audio you can distribute.
export type MusicTrack = {
  id: string;
  title: string;
  duration: string;
  durationSeconds: number;
  premium: boolean;
  image: number | null;
  audio: number | null;
};
export const musicTracks: readonly MusicTrack[] = [
  {
    id: "mountain-whisper",
    title: "Шёпот гор",
    duration: "3:16",
    durationSeconds: 196.656,
    premium: false,
    image: require("../../assets/images/music-mountain.png"),
    audio: null,
  },
  {
    id: "return-to-self",
    title: "Возвращение к себе",
    duration: "2:28",
    durationSeconds: 148.056,
    premium: false,
    image: require("../../assets/images/music-return.png"),
    audio: null,
  },
  ...[
    ["Цветение души", "3:14"],
    ["Тихая вода", "2:23"],
    ["Танец солнечных бликов", "4:31"],
    ["Спираль бесконечности", "2:42"],
    ["Сердце океана", "3:18"],
    ["Светлая глубина", "3:08"],
    ["Свет сквозь листву", "4:10"],
    ["Сад внутренней тишины", "7:13"],
    ["Путь к равновесию", "4:31"],
    ["Прикосновение ветра", "2:19"],
    ["Облака тишины", "3:01"],
    ["Небо внутри", "3:01"],
    ["Источник спокойствия", "2:31"],
    ["Дыхание рассвета", "1:48"],
    ["Голос дождя", "14:44"],
  ].map(([title, duration]) => {
    const [minutes, seconds] = duration.split(":").map(Number);
    return {
      id: title,
      title,
      duration,
      durationSeconds: minutes * 60 + seconds,
      premium: true,
      image: null,
      audio: null,
    };
  }),
];
