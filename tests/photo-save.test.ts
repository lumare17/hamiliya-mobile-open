import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PhotoPermissionError, saveSelectedPhoto } from "../src/domain/photo-save.ts";

describe("selected original photo saving", () => {
  function setup() {
    const events: string[] = [];
    let active = true;
    return {
      events,
      leave: () => { active = false; },
      options: {
        needsPermission: true,
        isActive: () => active,
        requestPermission: async () => { events.push("add-only"); return { granted: true, canAskAgain: true }; },
        resolveFile: async () => { events.push("original"); return "file:///cache/hamiliya-photo.jpg"; },
        writeFile: async (uri: string) => { events.push(uri); },
      },
    };
  }

  it("writes the original only after add permission", async () => {
    const { events, options } = setup();
    assert.equal(await saveSelectedPhoto(options), true);
    assert.deepEqual(events, ["add-only", "original", "file:///cache/hamiliya-photo.jpg"]);
  });

  it("modern Android adds its own photo without requesting library access", async () => {
    const { events, options } = setup();
    assert.equal(await saveSelectedPhoto({ ...options, needsPermission: false }), true);
    assert.equal(events.includes("add-only"), false);
  });

  it("denial never resolves or writes a file and exposes Settings availability", async () => {
    const { events, options } = setup();
    await assert.rejects(saveSelectedPhoto({ ...options, requestPermission: async () => ({ granted: false, canAskAgain: false }) }),
      (error: unknown) => error instanceof PhotoPermissionError && !error.canAskAgain);
    assert.deepEqual(events, []);
  });

  it("leaving during preparation prevents the later write", async () => {
    const { events, options, leave } = setup();
    const result = await saveSelectedPhoto({ ...options, resolveFile: async () => { leave(); return "file:///cache/photo.jpg"; } });
    assert.equal(result, false);
    assert.deepEqual(events, ["add-only"]);
  });

  it("a failed write cannot report success", async () => {
    const { options } = setup();
    await assert.rejects(saveSelectedPhoto({ ...options, writeFile: async () => { throw new Error("disk full"); } }), /disk full/);
  });

  it("rejects remote files and non-image paths before writing", async () => {
    for (const uri of ["https://example.com/photo.jpg", "file:///cache/photo.mp4", "file:///cache/preview.png"]) {
      const { options, events } = setup();
      await assert.rejects(saveSelectedPhoto({ ...options, resolveFile: async () => uri }), /local original JPEG/);
      assert.deepEqual(events, ["add-only"]);
    }
  });
});
