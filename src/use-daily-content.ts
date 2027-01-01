import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { fetch as fetchStreaming } from "expo/fetch";
import { readResponseBytes } from "./network/read-response";
import {
  bundledYouTubeFeed,
  getDayVideo,
  normalizeYouTubeFeed,
  selectLatestYouTubeFeed,
  videoReleaseDate,
  type YouTubeFeed,
} from "./content/video";

const PUBLIC_VIDEO_FEED = process.env.EXPO_PUBLIC_VIDEO_FEED_URL;
let currentFeed: YouTubeFeed = bundledYouTubeFeed;
let lastAttempt = 0;
let pending: Promise<void> | undefined;
const listeners = new Set<() => void>();
async function refreshFeed() {
  if (!PUBLIC_VIDEO_FEED?.startsWith("https://")) return;
  if (pending) return pending;
  if (Date.now() - lastAttempt < 5 * 60000) return;
  lastAttempt = Date.now();
  pending = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetchStreaming(PUBLIC_VIDEO_FEED, {
        signal: controller.signal,
        credentials: "omit",
      });
      if (!response.ok) return;
      const bytes = await readResponseBytes(response, 1_000_000, controller.signal);
      const text = new TextDecoder().decode(bytes);
      const feed = normalizeYouTubeFeed(JSON.parse(text));
      if (feed) {
        const latest = selectLatestYouTubeFeed(currentFeed, feed);
        if (latest !== currentFeed) {
          currentFeed = latest;
          listeners.forEach((listener) => listener());
        }
      }
    } catch {
      /* Verified catalogue remains available offline. */
    } finally {
      controller.abort();
      clearTimeout(timer);
      pending = undefined;
    }
  })();
  return pending;
}
export function useDailyContent() {
  // Export and initial client frame agree; resolve live date after focus.
  const [date, setDate] = useState(videoReleaseDate);
  const [feed, setFeed] = useState(bundledYouTubeFeed);
  useEffect(() => {
    const update = () => setFeed(currentFeed);
    listeners.add(update);
    update();
    return () => {
      listeners.delete(update);
    };
  }, []);
  useFocusEffect(
    useCallback(() => {
      const update = () => {
        setDate(new Date());
        void refreshFeed();
      };
      update();
      const timer = setInterval(update, 60000);
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") update();
      });
      return () => {
        clearInterval(timer);
        subscription.remove();
      };
    }, []),
  );
  return {
    date,
    videos: feed.videos,
    video: getDayVideo(date, feed.videos),
    syncedAt: feed.syncedAt,
  };
}
