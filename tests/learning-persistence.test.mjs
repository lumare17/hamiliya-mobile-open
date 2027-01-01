import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const compile = (path) => ts.transpileModule(
  readFileSync(new URL(path, import.meta.url), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText;
const content = compile("../src/content/demo-learning.ts");
const persistence = compile("../src/state/demo-learning.ts");

// Execute the actual modules. Only the platform storage is replaced;
// no parser, migration, update queue or learning data is reimplemented here.
function setup(initial = null) {
  const disk = { raw: initial, writes: 0, failRead: false, failWrite: false };
  const storage = {
    async getItem(key) {
      assert.equal(key, "demo.lesson.v1");
      if (disk.failRead) throw Error("Read unavailable");
      return disk.raw;
    },
    async setItem(key, value) {
      assert.equal(key, "demo.lesson.v1");
      if (disk.failWrite) throw Error("Write unavailable");
      disk.raw = value;
      disk.writes++;
    },
  };
  const context = vm.createContext({});
  function load(code, imports) {
    const module = { exports: {} };
    new vm.Script(`(function(require,exports,module){${code}\n})`)
      .runInContext(context)((id) => {
        assert.ok(Object.hasOwn(imports, id), `Unexpected import: ${id}`);
        return imports[id];
      }, module.exports, module);
    return module.exports;
  }
  const learning = load(persistence, {
    "@react-native-async-storage/async-storage": { __esModule: true, default: storage },
    "../content/demo-learning": load(content, {}),
  });
  return { disk, ...learning };
}
const plain = (value) => JSON.parse(JSON.stringify(value));

for (const [field, value] of [
  ["notes", ["recoverable text"]],
  ["notes", { introduction: { text: "recoverable text" } }],
  ["notes", null],
  ["notes", "recoverable text"],
  ["previousNotes", ["recoverable legacy text"]],
  ["previousNotes", { welcome: { text: "recoverable legacy text" } }],
  ["previousNotes", null],
]) {
  test(`preserves malformed ${field} bytes: ${JSON.stringify(value)}`, async () => {
    const original = JSON.stringify({ current: "introduction", [field]: value });
    const store = setup(original);
    await assert.rejects(store.loadDemoLearning(), { message: "Invalid learning notes" });
    let changed = false;
    await assert.rejects(store.updateDemoLearning((current) => {
      changed = true;
      return { ...current, started: true, current: "time-code" };
    }), { message: "Invalid learning notes" });
    assert.equal(changed, false, "Invalid storage must not enter an update callback");
    assert.equal(store.disk.raw, original);
    assert.equal(store.disk.writes, 0);
  });
}

test("missing notes fields remain compatible with old progress", async () => {
  const store = setup('{"current":"time-code","completed":["introduction"]}');
  const state = await store.updateDemoLearning((current) => ({ ...current, started: true }));
  assert.equal(state.current, "time-code");
  assert.deepEqual(plain(state.completed), ["introduction"]);
  assert.deepEqual(plain(state.notes), {});
  assert.deepEqual(plain(state.previousNotes), {});
  assert.equal(store.disk.writes, 1);
});

test("keeps valid and legacy notes without treating old steps as new completion", async () => {
  const store = setup(JSON.stringify({
    current: "time-code", completed: ["welcome", "introduction"],
    notes: { introduction: "Current note", welcome: "Legacy welcome", reflection: "Legacy reflection" },
    previousNotes: { practice: "Legacy practice" },
  }));
  const state = await store.updateDemoLearning((current) => ({ ...current, started: true }));
  assert.deepEqual(plain(state.notes), { introduction: "Current note" });
  assert.deepEqual(plain(state.previousNotes), {
    welcome: "Legacy welcome", practice: "Legacy practice", reflection: "Legacy reflection",
  });
  assert.deepEqual(plain(state.completed), ["introduction"]);
});

test("concurrent note and progress updates preserve each other's changes", async () => {
  const store = setup();
  await Promise.all([
    store.updateDemoLearning((current) => ({ ...current, notes: { ...current.notes, introduction: "Keep me" } })),
    store.updateDemoLearning((current) => ({ ...current, completed: ["introduction"], current: "time-code" })),
  ]);
  const state = await store.loadDemoLearning();
  assert.equal(state.notes.introduction, "Keep me");
  assert.equal(state.current, "time-code");
  assert.deepEqual(plain(state.completed), ["introduction"]);
  assert.equal(store.disk.writes, 2);
});

test("failed read blocks writes, and retry uses the recovered storage", async () => {
  const original = '{"notes":{"introduction":"Keep me"}}';
  const store = setup(original);
  store.disk.failRead = true;
  await assert.rejects(store.updateDemoLearning((current) => ({ ...current, started: true })));
  assert.equal(store.disk.raw, original);
  assert.equal(store.disk.writes, 0);
  store.disk.failRead = false;
  await store.updateDemoLearning((current) => ({ ...current, started: true }));
  assert.equal((await store.loadDemoLearning()).notes.introduction, "Keep me");
  assert.equal(store.disk.writes, 1);
});

test("failed write leaves bytes intact and does not poison subsequent saves", async () => {
  const original = '{"notes":{"introduction":"Keep me"}}';
  const store = setup(original);
  store.disk.failWrite = true;
  await assert.rejects(store.updateDemoLearning((current) => ({ ...current, started: true })));
  assert.equal(store.disk.raw, original);
  store.disk.failWrite = false;
  await store.updateDemoLearning((current) => ({ ...current, current: "time-code" }));
  const state = await store.loadDemoLearning();
  assert.equal(state.notes.introduction, "Keep me");
  assert.equal(state.current, "time-code");
});
