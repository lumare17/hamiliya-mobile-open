/** Public, read-only channel contract shared by the app and the feed worker. */
export const youtubeChannelId = "UCQPgIwJr1F-8Ky0J69z1qzQ";
export const youtubeChannelTitle = "Цивилизация Хамилия";
export const youtubeChannelUrl = "https://www.youtube.com/@Hamiliya369";
export const youtubeFeedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${youtubeChannelId}`;

export type DayVideo = {
  id: string;
  title: string;
  fullTitle: string;
  channel: string;
  /** Empty when the public RSS does not provide a verified duration. */
  duration: string;
  poster: string;
  source: string;
  url: string;
  publishedAt: string;
  updatedAt: string;
};

export type YouTubeFeed = {
  schemaVersion: 1;
  channelId: string;
  channelTitle: string;
  source: string;
  feedUrl: string;
  syncedAt: string;
  videos: DayVideo[];
};

const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;
const isoDatePattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

function dateValue(value: unknown): string | undefined {
  if (
    typeof value !== "string" ||
    !isoDatePattern.test(value) ||
    !Number.isFinite(Date.parse(value))
  )
    return undefined;
  const calendarKey = value.slice(0, 10);
  if (
    new Date(`${calendarKey}T00:00:00Z`).toISOString().slice(0, 10) !==
      calendarKey ||
    Number(value.slice(11, 13)) > 23
  )
    return undefined;
  return new Date(value).toISOString();
}

function cleanTitle(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const title = value.replace(/\s+/g, " ").trim();
  return title.length > 0 &&
    title.length <= 500 &&
    !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(title)
    ? title
    : undefined;
}

function normalizeVideo(input: unknown): DayVideo | undefined {
  if (!input || typeof input !== "object") return undefined;
  const value = input as Record<string, unknown>;
  const publishedAt = dateValue(value.publishedAt);
  const updatedAt = dateValue(value.updatedAt) ?? publishedAt;
  const title = cleanTitle(value.fullTitle ?? value.title);
  if (
    typeof value.id !== "string" ||
    !videoIdPattern.test(value.id) ||
    !publishedAt ||
    !updatedAt ||
    !title
  )
    return undefined;
  return {
    id: value.id,
    title,
    fullTitle: title,
    channel: youtubeChannelTitle,
    duration:
      typeof value.duration === "string" &&
      /^\d{1,3}:\d{2}(?::\d{2})?$/.test(value.duration)
        ? value.duration
        : "",
    poster: `https://i.ytimg.com/vi/${value.id}/hqdefault.jpg`,
    source: youtubeChannelUrl,
    url: `https://www.youtube.com/watch?v=${value.id}`,
    publishedAt,
    updatedAt,
  };
}

/** Only known-channel data and canonical YouTube URLs cross the network boundary. */
export function normalizeYouTubeFeed(input: unknown): YouTubeFeed | undefined {
  if (!input || typeof input !== "object") return undefined;
  const value = input as Record<string, unknown>;
  const syncedAt = dateValue(value.syncedAt);
  if (
    value.schemaVersion !== 1 ||
    value.channelId !== youtubeChannelId ||
    !syncedAt ||
    !Array.isArray(value.videos) ||
    value.videos.length > 100
  )
    return undefined;
  const seen = new Set<string>();
  const videos = value.videos
    .flatMap((item: unknown) => {
      const video = normalizeVideo(item);
      if (!video || seen.has(video.id)) return [];
      seen.add(video.id);
      return [video];
    })
    .sort(
      (a, b) =>
        b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id),
    );
  if (!videos.length) return undefined;
  return {
    schemaVersion: 1,
    channelId: youtubeChannelId,
    channelTitle: youtubeChannelTitle,
    source: youtubeChannelUrl,
    feedUrl: youtubeFeedUrl,
    syncedAt,
    videos,
  };
}

/** A stale worker fallback must not replace a newer, already validated feed. */
export function selectLatestYouTubeFeed(
  current: YouTubeFeed,
  incoming: YouTubeFeed,
): YouTubeFeed {
  return Date.parse(incoming.syncedAt) >= Date.parse(current.syncedAt)
    ? incoming
    : current;
}

function xmlText(xml: string, name: string): string | undefined {
  const match = xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`));
  if (!match) return undefined;
  return match[1].replace(
    /&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,
    (entity, key: string) => {
      const named: Record<string, string> = {
        amp: "&",
        lt: "<",
        gt: ">",
        quot: '"',
        apos: "'",
      };
      if (key.toLowerCase() in named) return named[key.toLowerCase()];
      const point =
        key[1]?.toLowerCase() === "x"
          ? Number.parseInt(key.slice(2), 16)
          : Number.parseInt(key.slice(1), 10);
      return Number.isInteger(point) &&
        point > 0 &&
        point <= 0x10ffff &&
        !(point >= 0xd800 && point <= 0xdfff)
        ? String.fromCodePoint(point)
        : entity;
    },
  );
}

/** Bounded parser for YouTube's public Atom feed; never resolves XML entities. */
export function parseYouTubeRss(
  xml: string,
  syncedAt = new Date().toISOString(),
): YouTubeFeed {
  if (
    xml.length > 1_000_000 ||
    !/<feed\b/.test(xml) ||
    /<!DOCTYPE|<!ENTITY/i.test(xml)
  )
    throw new Error("Invalid YouTube feed document");
  const header = xml.split(/<entry>/, 1)[0];
  const rootId = xmlText(header, "yt:channelId");
  // YouTube currently omits the leading UC in the feed-level channelId.
  if (rootId !== youtubeChannelId && rootId !== youtubeChannelId.slice(2))
    throw new Error("Unexpected YouTube channel");
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)];
  if (!entries.length || entries.length > 100)
    throw new Error("Empty or oversized YouTube feed");
  const videos = entries.flatMap((match) => {
    const entry = match[1];
    if (xmlText(entry, "yt:channelId") !== youtubeChannelId)
      throw new Error("Unexpected entry channel");
    const video = normalizeVideo({
      id: xmlText(entry, "yt:videoId"),
      title: xmlText(entry, "title"),
      publishedAt: xmlText(entry, "published"),
      updatedAt: xmlText(entry, "updated"),
    });
    return video ? [video] : [];
  });
  const result = normalizeYouTubeFeed({
    schemaVersion: 1,
    channelId: youtubeChannelId,
    syncedAt,
    videos,
  });
  if (!result) throw new Error("No valid YouTube videos");
  return result;
}

export function videoMoscowDateKey(date = new Date()): string {
  return new Date(date.getTime() + 3 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

/** Fresh uploads lead on their Moscow publication date; archive rotates thereafter. */
export function selectDayVideo(
  date: Date,
  input: readonly DayVideo[],
): DayVideo | undefined {
  const dayKey = videoMoscowDateKey(date);
  const videos = [...input]
    .filter((video) => Date.parse(video.publishedAt) <= date.getTime())
    .sort(
      (a, b) =>
        b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id),
    );
  if (!videos.length) return undefined;
  if (videoMoscowDateKey(new Date(videos[0].publishedAt)) === dayKey)
    return videos[0];
  // Count calendar days after the latest publication: consecutive dates choose
  // consecutive archive entries, without a chance of repeating the same item.
  const latestKey = videoMoscowDateKey(new Date(videos[0].publishedAt));
  const days = Math.floor(
    (Date.parse(`${dayKey}T00:00:00Z`) - Date.parse(`${latestKey}T00:00:00Z`)) /
      86_400_000,
  );
  return videos[((days % videos.length) + videos.length) % videos.length];
}
