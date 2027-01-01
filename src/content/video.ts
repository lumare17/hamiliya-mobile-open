import {
  normalizeYouTubeFeed,
  selectDayVideo,
  type DayVideo,
} from "./video-feed.ts";
import { youtubeFeedSnapshot } from "./youtube-feed.ts";

export * from "./video-feed.ts";

/** Offline/build fallback; a deployed feed endpoint supplies newer public uploads. */
export const bundledYouTubeFeed = normalizeYouTubeFeed(youtubeFeedSnapshot)!;
export const channelVideos: readonly DayVideo[] = bundledYouTubeFeed.videos;
export const videoReleaseDate = new Date("2026-10-23T00:00:00+03:00");

export function getDayVideo(
  date = new Date(),
  videos: readonly DayVideo[] = channelVideos,
): DayVideo {
  return (
    selectDayVideo(date, videos) ??
    selectDayVideo(date, channelVideos) ??
    channelVideos[0]
  );
}

export function getVideoById(
  id: string | undefined,
  videos: readonly DayVideo[] = channelVideos,
): DayVideo | undefined {
  return (
    videos.find((video) => video.id === id) ??
    channelVideos.find((video) => video.id === id)
  );
}

/** Stable SSR/default import; live screens should call getDayVideo for their date. */
export const dayVideo = getDayVideo(videoReleaseDate);
