import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  createMusicFavoritesStore,
  musicFavoritesKey,
  type MusicFavoritesStorage,
} from "../src/domain/music-favorites.ts";

const ids = ["mountain-whisper", "return-to-self", "locked-track"];
const saved = JSON.stringify({ ids: [ids[0]] });

function memory(initial: string | null = null) {
  let raw = initial;
  const operations: {
    kind: "read" | "write" | "remove";
    key: string;
    value?: string;
  }[] = [];
  const storage: MusicFavoritesStorage = {
    async getItem(key) {
      operations.push({ kind: "read", key });
      return raw;
    },
    async setItem(key, value) {
      operations.push({ kind: "write", key, value });
      raw = value;
    },
    async removeItem(key) {
      operations.push({ kind: "remove", key });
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

function deferred() {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

describe("music favorites on this device", () => {
  it("shares hydration across subscribers and never writes on load", async () => {
    const disk = memory(saved);
    const store = createMusicFavoritesStore(disk.storage, ids);
    const initial = store.getSnapshot();
    assert.equal(initial.ready, false);
    assert.equal(store.getServerSnapshot(), initial);
    assert.equal(await store.toggle(ids[1]), false);
    const first = store.load();
    const second = store.load();
    assert.equal(first, second);
    assert.equal(await first, true);
    assert.deepEqual(store.getSnapshot(), {
      ids: [ids[0]],
      ready: true,
      saving: false,
      error: null,
    });
    assert.equal(await store.load(), true);
    assert.deepEqual(disk.operations, [
      { kind: "read", key: musicFavoritesKey },
    ]);
    assert.equal(disk.raw, saved);
  });

  it("opens a new installation without creating a storage entry", async () => {
    const disk = memory();
    const store = createMusicFavoritesStore(disk.storage, ids);
    assert.equal(await store.load(), true);
    assert.deepEqual(store.getSnapshot().ids, []);
    assert.equal(disk.raw, null);
    assert.equal(disk.operations.length, 1);
  });

  it("deduplicates known catalogue IDs and drops unknown IDs without rewriting", async () => {
    const raw = JSON.stringify({
      ids: [ids[0], "old-track", ids[0], ids[1], ""],
    });
    const disk = memory(raw);
    const store = createMusicFavoritesStore(disk.storage, ids);
    await store.load();
    assert.deepEqual(store.getSnapshot().ids, [ids[0], ids[1]]);
    assert.equal(await store.toggle("not-in-catalogue"), false);
    assert.equal(disk.raw, raw);
    assert.equal(disk.operations.length, 1);
  });

  for (const raw of [
    "broken json",
    "null",
    "[]",
    "{}",
    '{"ids":[1]}',
    '{"ids":"track"}',
  ]) {
    it(`locks mutations and preserves malformed stored bytes: ${raw}`, async () => {
      const disk = memory(raw);
      const store = createMusicFavoritesStore(disk.storage, ids);
      assert.equal(await store.load(), false);
      assert.equal(store.getSnapshot().error, "read");
      assert.equal(await store.toggle(ids[1]), false);
      assert.equal(await store.retry(), false);
      assert.equal(disk.raw, raw);
      assert.deepEqual(
        disk.operations.map((op) => op.kind),
        ["read", "read"],
      );
    });
  }

  it("does not overwrite a failed read and reloads the original choice on Retry", async () => {
    const disk = memory(saved);
    const originalRead = disk.storage.getItem;
    disk.storage.getItem = async () => {
      throw new Error("read unavailable");
    };
    const store = createMusicFavoritesStore(disk.storage, ids);
    assert.equal(await store.load(), false);
    assert.equal(await store.toggle(ids[1]), false);
    assert.equal(disk.raw, saved);
    disk.storage.getItem = originalRead;
    assert.equal(await store.retry(), true);
    assert.deepEqual(store.getSnapshot().ids, [ids[0]]);
    assert.equal(store.getSnapshot().error, null);
    assert.equal(disk.raw, saved);
  });

  it("reports a synchronous storage access failure without losing stored bytes", async () => {
    const disk = memory(saved);
    disk.storage.getItem = () => {
      throw new Error("storage access denied");
    };
    const store = createMusicFavoritesStore(disk.storage, ids);
    assert.equal(await store.load(), false);
    assert.equal(store.getSnapshot().error, "read");
    assert.equal(await store.toggle(ids[1]), false);
    assert.equal(disk.raw, saved);
  });

  it("blocks edits and shares a single pending Retry during read recovery", async () => {
    const disk = memory(saved);
    const originalRead = disk.storage.getItem;
    disk.storage.getItem = async () => {
      throw new Error("failed read");
    };
    const store = createMusicFavoritesStore(disk.storage, ids);
    await store.load();
    const gate = deferred();
    disk.storage.getItem = async (key) => {
      await gate.promise;
      return originalRead(key);
    };
    const first = store.retry();
    assert.equal(store.getSnapshot().ready, false);
    assert.equal(store.retry(), first);
    assert.equal(await store.toggle(ids[1]), false);
    gate.release();
    assert.equal(await first, true);
    assert.equal(disk.raw, saved);
  });

  it("serializes rapid toggles and stores the latest choice after both writes", async () => {
    const disk = memory();
    const originalWrite = disk.storage.setItem;
    const firstWrite = deferred();
    let active = 0;
    let maxActive = 0;
    disk.storage.setItem = async (key, value) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await firstWrite.promise;
      await originalWrite(key, value);
      active -= 1;
    };
    const store = createMusicFavoritesStore(disk.storage, ids);
    await store.load();
    const adding = store.toggle(ids[0]);
    const removing = store.toggle(ids[0]);
    const addingOther = store.toggle(ids[1]);
    assert.deepEqual(store.getSnapshot().ids, [ids[1]]);
    assert.equal(store.getSnapshot().saving, true);
    firstWrite.release();
    assert.deepEqual(await Promise.all([adding, removing, addingOther]), [
      true,
      true,
      true,
    ]);
    assert.equal(maxActive, 1);
    assert.deepEqual(JSON.parse(disk.raw!), { ids: [ids[1]] });
    assert.equal(store.getSnapshot().saving, false);
    assert.equal(store.getSnapshot().error, null);
  });

  it("retains the session choice after failed writes and Retry persists it", async () => {
    const disk = memory(saved);
    const originalWrite = disk.storage.setItem;
    disk.storage.setItem = async () => {
      throw new Error("write unavailable");
    };
    const store = createMusicFavoritesStore(disk.storage, ids);
    await store.load();
    assert.equal(await store.toggle(ids[1]), false);
    assert.deepEqual(store.getSnapshot().ids, [ids[0], ids[1]]);
    assert.equal(store.getSnapshot().error, "write");
    assert.equal(disk.raw, saved);
    disk.storage.setItem = originalWrite;
    assert.equal(await store.retry(), true);
    assert.deepEqual(JSON.parse(disk.raw!), { ids: [ids[0], ids[1]] });
    assert.equal(store.getSnapshot().error, null);
  });

  it("recovers a failed write queue and clears the stale error after a newer save", async () => {
    const disk = memory();
    const originalWrite = disk.storage.setItem;
    let writes = 0;
    disk.storage.setItem = async (key, value) => {
      if (++writes === 1) throw new Error("first write failed");
      await originalWrite(key, value);
    };
    const store = createMusicFavoritesStore(disk.storage, ids);
    await store.load();
    const first = store.toggle(ids[0]);
    const second = store.toggle(ids[1]);
    assert.deepEqual(await Promise.all([first, second]), [false, true]);
    assert.equal(store.getSnapshot().error, null);
    assert.deepEqual(JSON.parse(disk.raw!), { ids: [ids[0], ids[1]] });
  });

  it("notifies subscribers and restores choices in a new app session", async () => {
    const disk = memory();
    const store = createMusicFavoritesStore(disk.storage, ids);
    let notifications = 0;
    const unsubscribe = store.subscribe(() => {
      notifications += 1;
    });
    await store.load();
    await store.toggle(ids[0]);
    assert.ok(notifications > 0);
    unsubscribe();
    const previous = notifications;
    await store.toggle(ids[1]);
    assert.equal(notifications, previous);
    const nextSession = createMusicFavoritesStore(disk.storage, ids);
    await nextSession.load();
    assert.deepEqual(nextSession.getSnapshot().ids, [ids[0], ids[1]]);
  });

  it("serializes explicit music erasure after pending writes and blocks new edits", async () => {
    const disk = memory(saved);
    const originalWrite = disk.storage.setItem;
    const gate = deferred();
    disk.storage.setItem = async (key, value) => {
      await gate.promise;
      await originalWrite(key, value);
    };
    const store = createMusicFavoritesStore(disk.storage, ids);
    await store.load();
    const writing = store.toggle(ids[1]);
    const clearing = store.clear();
    assert.equal(await store.toggle(ids[0]), false);
    assert.equal(await store.retry(), false);
    assert.equal(await store.clear(), false);
    gate.release();
    assert.equal(await writing, true);
    assert.equal(await clearing, true);
    assert.equal(disk.raw, null);
    assert.deepEqual(store.getSnapshot().ids, []);
    assert.deepEqual(
      disk.operations.map((op) => op.kind),
      ["read", "write", "remove"],
    );
  });

  it("only explicit successful erasure unlocks malformed storage after failed reads", async () => {
    const disk = memory("broken json");
    const originalRemove = disk.storage.removeItem;
    disk.storage.removeItem = async () => {
      throw new Error("remove failed");
    };
    const store = createMusicFavoritesStore(disk.storage, ids);
    await store.load();
    assert.equal(await store.clear(), false);
    assert.equal(disk.raw, "broken json");
    assert.equal(store.getSnapshot().error, "read");
    assert.equal(await store.toggle(ids[0]), false);
    disk.storage.removeItem = originalRemove;
    assert.equal(await store.clear(), true);
    assert.equal(disk.raw, null);
    assert.equal(await store.toggle(ids[0]), true);
    assert.deepEqual(JSON.parse(disk.raw!), { ids: [ids[0]] });
  });

  it("keeps a pending write failure visible if the later erasure also fails", async () => {
    const disk = memory(saved);
    disk.storage.setItem = async () => {
      throw new Error("write failed");
    };
    disk.storage.removeItem = async () => {
      throw new Error("remove failed");
    };
    const store = createMusicFavoritesStore(disk.storage, ids);
    await store.load();
    const writing = store.toggle(ids[1]);
    const clearing = store.clear();
    assert.equal(await writing, false);
    assert.equal(await clearing, false);
    assert.equal(store.getSnapshot().error, "write");
    assert.deepEqual(store.getSnapshot().ids, [ids[0], ids[1]]);
    assert.equal(disk.raw, saved);
  });
});
