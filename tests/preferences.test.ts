import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createPreferencesPersistence,
  type PreferencesStorage,
} from "../src/domain/preferences.ts";

function memory(initial: string | null) {
  let raw = initial;
  const operations: string[] = [];
  const storage: PreferencesStorage = {
    async getItem() {
      operations.push("read");
      return raw;
    },
    async setItem(_key, value) {
      operations.push("write");
      raw = value;
    },
    async removeItem() {
      operations.push("remove");
      raw = null;
    },
  };
  return {
    storage,
    operations,
    get raw() {
      return raw;
    },
  };
}
const original = JSON.stringify({ saved: ["game"], haptics: false });
const changed = { saved: ["symbols"], haptics: true };

describe("local preference recovery", () => {
  it("loads saved choices without writing and shares a single hydration", async () => {
    const disk = memory(original);
    const store = createPreferencesPersistence(disk.storage, "preferences");
    assert.equal(store.canEdit(), false);
    const [first, second] = await Promise.all([store.load(), store.load()]);
    assert.deepEqual(first, {
      value: { saved: ["game"], haptics: false },
      failed: false,
    });
    assert.equal(first, second);
    assert.deepEqual(disk.operations, ["read"]);
    assert.equal(disk.raw, original);
    assert.equal(store.canEdit(), true);
  });

  it("does not create stored data merely by opening a new installation", async () => {
    const disk = memory(null);
    const store = createPreferencesPersistence(disk.storage, "preferences");
    assert.equal((await store.load()).failed, false);
    assert.equal(disk.raw, null);
    assert.deepEqual(disk.operations, ["read"]);
  });

  it("preserves existing stored data after a read failure and reports session edits as unsaved", async () => {
    const disk = memory(original);
    disk.storage.getItem = async () => {
      throw new Error("temporarily unreadable");
    };
    const store = createPreferencesPersistence(disk.storage, "preferences");
    assert.equal((await store.load()).failed, true);
    assert.equal(store.canEdit(), true);
    assert.equal(await store.save(changed), false);
    assert.equal(await store.save({ ...changed, haptics: false }), false);
    assert.equal(disk.raw, original);
    assert.deepEqual(disk.operations, []);
  });

  for (const malformed of [
    "not json",
    "null",
    "{}",
    '{"saved":[2]}',
    '{"saved":[],"haptics":"false"}',
  ]) {
    it(`does not overwrite malformed persisted preferences: ${malformed}`, async () => {
      const disk = memory(malformed);
      const store = createPreferencesPersistence(disk.storage, "preferences");
      assert.equal((await store.load()).failed, true);
      assert.equal(await store.save(changed), false);
      assert.equal(disk.raw, malformed);
      assert.deepEqual(disk.operations, ["read"]);
    });
  }

  it("only a successful explicit clear unlocks saving after failed hydration", async () => {
    const disk = memory("malformed");
    const store = createPreferencesPersistence(disk.storage, "preferences");
    await store.load();
    assert.equal(await store.save(changed), false);
    assert.equal(await store.clear(), true);
    assert.equal(disk.raw, null);
    assert.equal(await store.save(changed), true);
    assert.deepEqual(JSON.parse(disk.raw!), changed);
    assert.deepEqual(disk.operations, ["read", "remove", "write"]);
  });

  it("a failed clear neither erases the stored data nor unlocks writing", async () => {
    const disk = memory("malformed");
    disk.storage.removeItem = async () => {
      throw new Error("remove failed");
    };
    const store = createPreferencesPersistence(disk.storage, "preferences");
    await store.load();
    assert.equal(await store.clear(), false);
    assert.equal(await store.save(changed), false);
    assert.equal(disk.raw, "malformed");
    assert.equal(store.canEdit(), true);
  });

  it("serializes an existing save before clearing and blocks new edits during removal", async () => {
    const disk = memory(original);
    let releaseWrite!: () => void;
    const waiting = new Promise<void>((resolve) => {
      releaseWrite = resolve;
    });
    const originalWrite = disk.storage.setItem;
    disk.storage.setItem = async (key, value) => {
      await waiting;
      await originalWrite(key, value);
    };
    const store = createPreferencesPersistence(disk.storage, "preferences");
    await store.load();
    const saving = store.save(changed);
    const clearing = store.clear();
    assert.equal(store.canEdit(), false);
    assert.equal(await store.save({ saved: ["late"], haptics: true }), false);
    assert.equal(await store.clear(), false);
    releaseWrite();
    assert.equal(await saving, true);
    assert.equal(await clearing, true);
    assert.equal(disk.raw, null);
    assert.deepEqual(disk.operations, ["read", "write", "remove"]);
    assert.equal(store.canEdit(), true);
  });

  it("recovers the queue after a failed write and reports the failure", async () => {
    const disk = memory(original);
    const store = createPreferencesPersistence(disk.storage, "preferences");
    await store.load();
    const originalWrite = disk.storage.setItem;
    disk.storage.setItem = async () => {
      throw new Error("write failed");
    };
    assert.equal(await store.save(changed), false);
    assert.equal(disk.raw, original);
    disk.storage.setItem = originalWrite;
    assert.equal(await store.clear(), true);
    assert.equal(disk.raw, null);
  });
});
