import type { PreferencesStorage } from "./preferences.ts";

export const profileInterests = [
  "Книги",
  "Музыка",
  "Академия",
  "Практики",
  "Нейрохамилия",
  "Одежда",
] as const;
export type ProfileInterest = (typeof profileInterests)[number];
export type Profile = {
  name: string;
  city: string;
  interests: ProfileInterest[];
};

export function validateProfile(value: unknown): Profile {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Проверьте данные профиля.");
  const input = value as Record<string, unknown>;
  if (typeof input.name !== "string" || typeof input.city !== "string")
    throw new Error("Укажите имя и город текстом.");
  const name = input.name.trim().replace(/\s+/g, " ");
  const city = input.city.trim().replace(/\s+/g, " ");
  if (
    name.length < 2 ||
    name.length > 70 ||
    /[\u0000-\u001f\u007f]/.test(input.name)
  )
    throw new Error("Имя должно содержать от 2 до 70 символов.");
  if (city.length > 80 || /[\u0000-\u001f\u007f]/.test(input.city))
    throw new Error("Название города должно быть не длиннее 80 символов.");
  if (
    !Array.isArray(input.interests) ||
    input.interests.length > profileInterests.length ||
    !input.interests.every((item) => profileInterests.includes(item))
  )
    throw new Error("Выберите интересы из списка.");
  return { name, city, interests: [...new Set(input.interests)] };
}

/** Device profile only: no password, account identity, purchase right or server session. */
export function createProfileRepository(storage: PreferencesStorage) {
  const key = "hamiliya.mobile.profile.v1";
  let loaded = false;
  let writable = false;
  let queue = Promise.resolve();
  let loadPromise: Promise<Profile | null> | undefined;
  const enqueue = (work: () => Promise<void>) => {
    const task = queue.then(work);
    queue = task.catch(() => {});
    return task;
  };
  return {
    load() {
      if (!loadPromise)
        loadPromise = storage.getItem(key).then((raw) => {
          let profile: Profile | null = null;
          if (raw !== null) {
            const record: unknown = JSON.parse(raw);
            if (
              !record ||
              typeof record !== "object" ||
              !("version" in record) ||
              record.version !== 1 ||
              !("profile" in record)
            )
              throw new Error("Не удалось прочитать профиль.");
            profile = validateProfile(record.profile);
          }
          loaded = true;
          writable = true;
          return profile;
        });
      return loadPromise;
    },
    async save(input: unknown) {
      const profile = validateProfile(input);
      if (!loaded || !writable)
        throw new Error("Сначала загрузите сохранённый профиль.");
      await enqueue(() =>
        storage.setItem(key, JSON.stringify({ version: 1, profile })),
      );
      return profile;
    },
    async clear() {
      // Only an explicit user action can discard unreadable profile data.
      await enqueue(() => storage.removeItem(key));
      loaded = true;
      writable = true;
      loadPromise = Promise.resolve(null);
    },
  };
}
