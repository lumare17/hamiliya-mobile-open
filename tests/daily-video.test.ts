import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  normalizeYouTubeFeed,
  parseYouTubeRss,
  selectDayVideo,
  selectLatestYouTubeFeed,
  videoMoscowDateKey,
  youtubeChannelId,
  youtubeFeedUrl,
} from "../src/content/video-feed.ts";

const entry = (
  id = "qYKFHlxgG3o",
  title = "Тема &amp; практика",
  published = "2026-10-22T21:10:00+00:00",
) =>
  `<entry><yt:channelId>${youtubeChannelId}</yt:channelId><yt:videoId>${id}</yt:videoId><title>${title}</title><published>${published}</published><updated>${published}</updated></entry>`;
const rss = (entries = entry()) =>
  `<feed><yt:channelId>${youtubeChannelId.slice(2)}</yt:channelId>${entries}</feed>`;
const at = "2026-10-23T11:00:00.000Z";

test("official feed namespace convention and entity decoding preserve titles", () => {
  const feed = parseYouTubeRss(rss(), at);
  assert.equal(feed.feedUrl, youtubeFeedUrl);
  assert.equal(feed.videos[0].title, "Тема & практика");
  assert.equal(feed.videos[0].duration, "");
  assert.equal(
    feed.videos[0].url,
    "https://www.youtube.com/watch?v=qYKFHlxgG3o",
  );
});

test("XML declarations cannot enable external entities or a different channel", () => {
  assert.throws(() =>
    parseYouTubeRss(`<!DOCTYPE feed SYSTEM "file:///secret">${rss()}`, at),
  );
  assert.throws(() =>
    parseYouTubeRss(
      rss().replace(youtubeChannelId.slice(2), "different-channel"),
      at,
    ),
  );
  assert.throws(() =>
    parseYouTubeRss(
      rss(entry().replace(youtubeChannelId, "UC-other-channel")),
      at,
    ),
  );
  assert.throws(() => parseYouTubeRss("<feed>" + " ".repeat(1_000_000), at));
});

test("injected video IDs and invalid dates cannot become a video", () => {
  assert.throws(() => parseYouTubeRss(rss(entry("../../secret")), at));
  assert.throws(() =>
    parseYouTubeRss(
      rss(entry("qYKFHlxgG3o", "Тема", "2026-02-30T00:00:00Z")),
      at,
    ),
  );
});

test("network JSON is normalized to canonical allowed URLs and unique videos", () => {
  const original = parseYouTubeRss(rss(), at);
  const video = original.videos[0];
  const normalized = normalizeYouTubeFeed({
    ...original,
    videos: [
      {
        ...video,
        poster: "https://elsewhere.invalid/tracker",
        url: "javascript:alert(1)",
      },
      video,
    ],
  });
  assert.equal(normalized?.videos.length, 1);
  assert.equal(
    normalized?.videos[0].poster,
    "https://i.ytimg.com/vi/qYKFHlxgG3o/hqdefault.jpg",
  );
  assert.equal(
    normalized?.videos[0].url,
    "https://www.youtube.com/watch?v=qYKFHlxgG3o",
  );
  assert.equal(
    normalizeYouTubeFeed({ ...original, channelId: "another" }),
    undefined,
  );
  assert.equal(normalizeYouTubeFeed({ ...original, videos: [] }), undefined);
  for (const syncedAt of [
    undefined,
    null,
    "",
    "invalid-date",
    "2026-02-30T12:00:00Z",
    "2026-10-30",
  ]) {
    assert.equal(normalizeYouTubeFeed({ ...original, syncedAt }), undefined);
  }
});

test("Moscow calendar switches at 21:00 UTC", () => {
  assert.equal(
    videoMoscowDateKey(new Date("2026-10-22T20:59:59.999Z")),
    "2026-10-22",
  );
  assert.equal(
    videoMoscowDateKey(new Date("2026-10-22T21:00:00Z")),
    "2026-10-23",
  );
});

test("new publication leads immediately and older videos rotate on following days", () => {
  const feed = parseYouTubeRss(
    rss(entry() + entry("chqXlsgPlwE", "Архив", "2026-10-20T10:00:00Z")),
    at,
  );
  assert.equal(
    selectDayVideo(new Date("2026-10-22T21:20:00Z"), feed.videos)?.id,
    "qYKFHlxgG3o",
  );
  assert.equal(
    selectDayVideo(new Date("2026-10-24T10:00:00Z"), feed.videos)?.id,
    "chqXlsgPlwE",
  );
  assert.equal(
    selectDayVideo(new Date("2026-10-25T10:00:00Z"), feed.videos)?.id,
    "qYKFHlxgG3o",
  );
  assert.equal(
    selectDayVideo(new Date("2026-10-22T20:00:00Z"), feed.videos)?.id,
    "chqXlsgPlwE",
  );
});

test("a stale fallback cannot roll back the selected video after a fresher feed", () => {
  const now = new Date("2026-10-30T12:10:00Z");
  const older = parseYouTubeRss(
    rss(entry("chqXlsgPlwE", "Архив", "2026-10-28T10:00:00Z")),
    "2026-10-29T12:00:00Z",
  );
  const freshA = parseYouTubeRss(
    rss(entry("qYKFHlxgG3o", "Новое видео A", "2026-10-30T10:00:00Z")),
    "2026-10-30T12:00:00Z",
  );
  const freshB = parseYouTubeRss(
    rss(
      entry("UwojUjfWABo", "Новое видео B", "2026-10-30T11:00:00Z") +
        entry("qYKFHlxgG3o", "Новое видео A", "2026-10-30T10:00:00Z"),
    ),
    "2026-10-30T12:05:00Z",
  );

  let current = selectLatestYouTubeFeed(older, freshA);
  assert.equal(selectDayVideo(now, current.videos)?.id, "qYKFHlxgG3o");
  current = selectLatestYouTubeFeed(current, older);
  assert.equal(current, freshA);
  assert.equal(selectDayVideo(now, current.videos)?.id, "qYKFHlxgG3o");
  current = selectLatestYouTubeFeed(current, freshB);
  assert.equal(current, freshB);
  assert.equal(selectDayVideo(now, current.videos)?.id, "UwojUjfWABo");
});

test("feed freshness compares instants across offsets and accepts equal syncedAt", () => {
  const current = parseYouTubeRss(rss(), "2026-10-30T12:00:00Z");
  const older = { ...current, syncedAt: "2026-10-30T14:59:59+03:00" };
  const equal = { ...current, syncedAt: "2026-10-30T15:00:00+03:00" };
  const newer = { ...current, syncedAt: "2026-10-30T08:01:00-04:00" };
  assert.equal(selectLatestYouTubeFeed(current, older), current);
  assert.equal(selectLatestYouTubeFeed(current, equal), equal);
  assert.equal(selectLatestYouTubeFeed(current, newer), newer);
});

test("snapshot contains 15 verified channel entries and traverses the entire archive", async () => {
  const feed = normalizeYouTubeFeed(
    JSON.parse(
      await readFile(
        new URL("../public/youtube-feed.json", import.meta.url),
        "utf8",
      ),
    ),
  );
  assert.ok(feed);
  assert.equal(feed.videos.length, 15);
  const choices = new Set<string>();
  for (let day = 0; day < 15; day += 1) {
    const date = new Date(Date.UTC(2026, 10, 1 + day, 9));
    const first = selectDayVideo(date, feed.videos);
    assert.equal(
      first?.id,
      selectDayVideo(date, [...feed.videos].reverse())?.id,
    );
    if (first) choices.add(first.id);
  }
  assert.equal(choices.size, 15);
});
