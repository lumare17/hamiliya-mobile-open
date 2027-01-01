import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import test from "node:test";
import { bookExcerpts } from "../src/content/book-reading.ts";

test("the open reader ships with no publisher pages", () => {
  assert.deepEqual(bookExcerpts, {});
});

test("the music catalog exposes titles without bundled or remote recordings", async () => {
  // Metro turns required illustrations into numeric module IDs.
  const source = new URL("../src/content/music.ts", import.meta.url);
  const previousRequire = globalThis.require;
  globalThis.require = (file) => {
    assert.match(file, /^\.\.\/\.\.\/assets\/images\/[\w-]+\.png$/);
    assert.ok(statSync(new URL(file, source)).isFile());
    return 1;
  };
  try {
    const { musicTracks } = await import("../src/content/music.ts");
    assert.ok(musicTracks.length > 0);
    for (const track of musicTracks) {
      assert.ok(track.title.trim());
      assert.equal(track.audio, null);
    }
  } finally {
    if (previousRequire) globalThis.require = previousRequire;
    else delete globalThis.require;
  }
});

test("public sample folders contain no audio, video or e-book files", () => {
  for (const folder of ["assets", "public"]) {
    const files = readdirSync(new URL("../" + folder, import.meta.url), { recursive: true });
    for (const file of files) {
      assert.doesNotMatch(file, /\.(mp3|m4a|wav|ogg|flac|aac|mov|mp4|pdf|epub|mobi)$/i);
    }
  }
});
