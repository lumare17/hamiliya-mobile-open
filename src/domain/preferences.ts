export type Preferences = { saved: string[]; haptics: boolean };
export type PreferencesStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};
export const defaultPreferences = (): Preferences => ({
  saved: [],
  haptics: true,
});

function decode(raw: string | null): Preferences {
  if (raw === null) return defaultPreferences();
  const value: unknown = JSON.parse(raw);
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    !("saved" in value) ||
    !Array.isArray(value.saved) ||
    !value.saved.every((id: unknown) => typeof id === "string") ||
    ("haptics" in value && typeof value.haptics !== "boolean")
  )
    throw new Error("Invalid saved preferences");
  return {
    saved: value.saved,
    haptics: !("haptics" in value) || value.haptics === true,
  };
}

/**
 * A read failure locks persistence until the user explicitly clears storage.
 * Session edits remain possible, but must be reported as unsaved by the UI.
 * No hydration path writes data. All later writes and removal share one queue.
 */
export function createPreferencesPersistence(
  storage: PreferencesStorage,
  key: string,
) {
  let loaded = false;
  let writable = false;
  let clearing = false;
  let queue: Promise<void> = Promise.resolve();
  let loadPromise: Promise<{ value: Preferences; failed: boolean }> | undefined;
  const canEdit = () => loaded && !clearing;
  function enqueue(operation: () => Promise<void>) {
    const task = queue.then(operation);
    queue = task.catch(() => {});
    return task;
  }
  return {
    canEdit,
    load() {
      if (!loadPromise) {
        loadPromise = storage
          .getItem(key)
          .then((raw) => {
            const value = decode(raw);
            writable = true;
            return { value, failed: false };
          })
          .catch(() => {
            writable = false;
            return { value: defaultPreferences(), failed: true };
          })
          .finally(() => {
            loaded = true;
          });
      }
      return loadPromise;
    },
    async save(value: Preferences): Promise<boolean> {
      if (!canEdit() || !writable) return false;
      const snapshot = JSON.stringify(value);
      try {
        await enqueue(() => storage.setItem(key, snapshot));
        return true;
      } catch {
        return false;
      }
    },
    async clear(): Promise<boolean> {
      if (!canEdit()) return false;
      clearing = true;
      try {
        await enqueue(() => storage.removeItem(key));
        writable = true;
        return true;
      } catch {
        return false;
      } finally {
        clearing = false;
      }
    },
  };
}
