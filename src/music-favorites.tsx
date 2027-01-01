import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useSyncExternalStore } from "react";
import { musicTracks } from "./content/music";
import { createMusicFavoritesStore } from "./domain/music-favorites";

const store = createMusicFavoritesStore(
  AsyncStorage,
  musicTracks.map((track) => track.id),
);

/** Shared by Music and Profile; survives navigation without a second hydration. */
export function useMusicFavorites() {
  const state = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
  useEffect(() => {
    void store.load();
  }, []);
  return {
    ...state,
    toggle: store.toggle,
    retry: store.retry,
    clear: store.clear,
  };
}
