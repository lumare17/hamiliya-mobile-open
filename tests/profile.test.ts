import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createProfileRepository,
  validateProfile,
} from "../src/domain/profile.ts";

const draft = { name: "Тестовый пользователь", city: "", interests: ["Музыка"] };
test("profile rejects malformed data and drops unexpected fields", () => {
  for (const input of [
    null,
    { ...draft, name: " " },
    { ...draft, name: "x".repeat(71) },
    { ...draft, city: "x".repeat(81) },
    { ...draft, name: "Анна\u0000" },
    { ...draft, interests: ["admin"] },
  ])
    assert.throws(() => validateProfile(input));
  assert.deepEqual(
    validateProfile({
      ...draft,
      password: "not-stored",
      premium: true,
      name: "  Анна   Ли  ",
      interests: ["Музыка", "Музыка"],
    }),
    { name: "Анна Ли", city: "", interests: ["Музыка"] },
  );
});
test("corrupt profile never gets overwritten by a new default", async () => {
  let writes = 0;
  const repository = createProfileRepository({
    getItem: async () => "{bad",
    setItem: async () => {
      writes++;
    },
    removeItem: async () => {},
  });
  await assert.rejects(repository.load());
  await assert.rejects(repository.save(draft));
  assert.equal(writes, 0);
  await repository.clear();
  await repository.save(draft);
  assert.equal(writes, 1);
});
test("profile round-trip stores known device fields only", async () => {
  let raw: string | null = null;
  const storage = {
    getItem: async () => raw,
    setItem: async (_: string, value: string) => {
      raw = value;
    },
    removeItem: async () => {
      raw = null;
    },
  };
  const repository = createProfileRepository(storage);
  assert.equal(await repository.load(), null);
  await repository.save({ ...draft, token: "not-stored" });
  assert.deepEqual(await createProfileRepository(storage).load(), draft);
  assert.equal(raw!.includes("token"), false);
  await repository.clear();
  assert.equal(await createProfileRepository(storage).load(), null);
});
test("storage write failure is reported and queue recovers", async () => {
  let fail = true;
  let writes = 0;
  const repository = createProfileRepository({
    getItem: async () => null,
    setItem: async () => {
      if (fail) throw new Error("unavailable");
      writes++;
    },
    removeItem: async () => {},
  });
  await repository.load();
  await assert.rejects(repository.save(draft));
  fail = false;
  await repository.save(draft);
  assert.equal(writes, 1);
});
