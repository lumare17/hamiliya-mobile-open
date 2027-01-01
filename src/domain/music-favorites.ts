export type MusicFavoritesStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

export type MusicFavoritesSnapshot = {
  ids: readonly string[];
  ready: boolean;
  saving: boolean;
  error: "read" | "write" | null;
};

export const musicFavoritesKey = "hamiliya:music-favorites:v1";

/** One device, catalogue IDs only. Loading never writes or repairs stored bytes. */
export function createMusicFavoritesStore(
  storage: MusicFavoritesStorage,
  allowedIds: readonly string[],
  key = musicFavoritesKey,
) {
  const known = new Set(allowedIds);
  const initial: MusicFavoritesSnapshot = {
    ids: [],
    ready: false,
    saving: false,
    error: null,
  };
  let state = initial;
  const listeners = new Set<() => void>();
  let loading: Promise<boolean> | undefined;
  let queue: Promise<void> = Promise.resolve();
  let pending = 0;
  let writeRevision = 0;
  let clearing = false;

  const publish = (next: MusicFavoritesSnapshot) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  const normalize = (ids: string[]) => [
    ...new Set(ids.filter((id) => known.has(id))),
  ];
  const decode = (raw: string | null): string[] => {
    if (raw === null) return [];
    const value: unknown = JSON.parse(raw);
    if (
      typeof value !== "object" ||
      value === null ||
      Array.isArray(value) ||
      !("ids" in value) ||
      !Array.isArray(value.ids) ||
      !value.ids.every((id: unknown) => typeof id === "string")
    )
      throw new Error("Invalid music favorites");
    return normalize(value.ids);
  };
  const read = () => {
    if (loading) return loading;
    loading = Promise.resolve()
      .then(() => storage.getItem(key))
      .then((raw) => {
        publish({ ids: decode(raw), ready: true, saving: false, error: null });
        return true;
      })
      .catch(() => {
        publish({ ...state, ready: true, saving: false, error: "read" });
        return false;
      })
      .finally(() => {
        loading = undefined;
      });
    publish({ ...state, ready: false });
    return loading;
  };
  const persist = (ids: readonly string[]) => {
    const revision = ++writeRevision;
    const encoded = JSON.stringify({ ids });
    pending += 1;
    publish({ ...state, ids, saving: true });
    const finish = (saved: boolean) => {
      pending -= 1;
      publish({
        ...state,
        saving: pending > 0,
        error:
          revision === writeRevision ? (saved ? null : "write") : state.error,
      });
      return saved;
    };
    const task = queue
      .then(() => storage.setItem(key, encoded))
      .then(
        () => finish(true),
        () => finish(false),
      );
    // Every write settles the queue, including failures. A later save can recover.
    queue = task.then(() => {});
    return task;
  };

  return {
    getSnapshot: () => state,
    getServerSnapshot: () => initial,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    load() {
      if (state.ready) return Promise.resolve(state.error !== "read");
      return read();
    },
    toggle(id: string) {
      if (!state.ready || clearing || state.error === "read" || !known.has(id))
        return Promise.resolve(false);
      const ids = state.ids.includes(id)
        ? state.ids.filter((saved) => saved !== id)
        : [...state.ids, id];
      return persist(ids);
    },
    retry() {
      if (clearing) return Promise.resolve(false);
      if (loading) return loading;
      if (!state.ready || state.error === "read") return read();
      if (state.saving) return queue.then(() => state.error === null);
      if (state.error === "write") return persist(state.ids);
      return Promise.resolve(true);
    },
    /** Call only after an explicit request to erase music favorites. */
    clear() {
      if (!state.ready || clearing) return Promise.resolve(false);
      clearing = true;
      pending += 1;
      publish({ ...state, saving: true });
      const finish = (cleared: boolean) => {
        pending -= 1;
        clearing = false;
        publish({
          ...state,
          ...(cleared ? { ids: [], error: null } : {}),
          saving: pending > 0,
        });
        return cleared;
      };
      const task = queue
        .then(() => storage.removeItem(key))
        .then(
          () => finish(true),
          () => finish(false),
        );
      queue = task.then(() => {});
      return task;
    },
  };
}
