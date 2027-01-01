import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(resolve(root, "package.json"));
const ts = require("typescript");
const compile = (path) => ts.transpileModule(readFileSync(resolve(root, path), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const component = compile("src/ui/wallpaper-detail.tsx");
const domain = compile("src/domain/photo-save.ts");
const retryLabel = "Повторить подготовку обоев";

function setup({ canShare = true, prepared = true, shareFailure, downloadFailure,
  platform = "web", nativeSave } = {}) {
  const file = { name: "selected-original.jpg", type: "image/jpeg" };
  // A handler test, not React rendering: seed prepared-file/capability state;
  // effects are intentionally not executed, and no browser/native IO is used.
  const state = [false, prepared ? file : null, 0, false, false, canShare,
    prepared ? "" : "Не удалось подготовить файл.", "", false, false];
  const refs = []; let index = 0, refIndex = 0;
  const calls = { share: 0, download: 0 };
  let nativeCalls = 0, settingsCalls = 0;
  const context = vm.createContext({ Error, navigator: {
    async share({ files }) {
      assert.equal(files[0], file); calls.share++;
      if (calls.share === 1 && shareFailure) throw shareFailure;
    },
  } });
  function load(code, imports) {
    const module = { exports: {} };
    new vm.Script(`(function(require,exports,module){${code}\n})`).runInContext(context)((id) => {
      assert.ok(id in imports, `Unexpected import: ${id}`); return imports[id];
    }, module.exports, module);
    return module.exports;
  }
  const { PhotoPermissionError } = load(domain, {});
  const jsx = (type, props) => ({ type, props });
  const unexpected = () => { throw Error("External operation outside this handler test"); };
  const { WallpaperDetail } = load(component, {
    react: {
      useState(initial) { const i = index++; if (!(i in state)) state[i] = initial;
        return [state[i], (next) => { state[i] = typeof next === "function" ? next(state[i]) : next; }]; },
      useRef(initial) { const i = refIndex++; return refs[i] ?? (refs[i] = { current: initial }); },
      useEffect() {}, useCallback: (fn) => fn,
    },
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "react-native": { ActivityIndicator: "ActivityIndicator", Linking: { async openSettings() {
      assert.notEqual(platform, "web"); settingsCalls++;
    } }, Platform: { OS: platform }, StyleSheet: { create: (value) => value }, View: "View" },
    "expo-router": { useFocusEffect() {} },
    "./components": { Page: "Page", Tap: "Tap", Type: "Type", Button: "Button" },
    "./wallpaper-preview": { WallpaperPreview: "WallpaperPreview" },
    "./wallpaper-export": {
      downloadWallpaperFile(value) { assert.equal(value, file); calls.download++;
        if (calls.download === 1 && downloadFailure) throw downloadFailure; },
      prepareWallpaperFile: unexpected,
      async saveNativeWallpaper(item, isActive) {
        assert.equal(item.id, "synthetic-test"); assert.equal(isActive(), true);
        nativeCalls++;
        assert.equal(typeof nativeSave, "function", "Native IO requires an explicit test double");
        return nativeSave({ PhotoPermissionError, attempt: nativeCalls });
      },
    },
    "../domain/photo-save": { PhotoPermissionError }, "./theme": { colors: {}, fonts: {} },
  });
  const item = { id: "synthetic-test", title: "Synthetic", width: 1080, height: 1920, collection: "Synthetic" };
  const render = () => { index = 0; refIndex = 0; return WallpaperDetail({ item }); };
  function find(node, predicate) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.map((child) => find(child, predicate)).find(Boolean);
    return predicate(node) ? node : find(node.props?.children, predicate);
  }
  return {
    calls, hasRetry: () => Boolean(find(render(), (node) => node.props?.label === retryLabel)),
    attempt: () => state[2],
    nativeAttempts: () => nativeCalls, settingsCalls: () => settingsCalls,
    hasText: (text) => Boolean(find(render(), (node) => node.type === "Type" && node.props.children === text)),
    action: (text) => find(render(), (node) => node.type === "Button" && node.props.children === text),
    async openSettings() {
      const button = find(render(), (node) => node.type === "Button" && node.props.children === "Открыть настройки");
      assert.ok(button); button.props.onPress(); await new Promise(setImmediate);
    },
    async flush() { await new Promise(setImmediate); },
    async press(retry = false) {
      const button = find(render(), (node) => retry ? node.props?.label === retryLabel
        : node.type === "Button" && ["Сохранить фото", "Скачать фото", "Сохранить в Фото"].includes(node.props.children));
      assert.ok(button, "Expected visible action"); assert.equal(Boolean(button.props.disabled), false);
      button.props.onPress(); await new Promise(setImmediate);
    },
  };
}

test("web Retry repeats failed Web Share without silently downloading", async () => {
  const ui = setup({ shareFailure: Error("Share temporarily unavailable") });
  await ui.press(); assert.deepEqual(ui.calls, { share: 1, download: 0 }); assert.equal(ui.hasRetry(), true);
  await ui.press(true); assert.deepEqual(ui.calls, { share: 2, download: 0 }); assert.equal(ui.hasRetry(), false);
});
test("web Retry retains the download action when Web Share is unavailable", async () => {
  const ui = setup({ canShare: false, downloadFailure: Error("Download temporarily unavailable") });
  await ui.press(); assert.equal(ui.hasRetry(), true); await ui.press(true);
  assert.deepEqual(ui.calls, { share: 0, download: 2 }); assert.equal(ui.hasRetry(), false);
});
test("cancelled Web Share does not fall back to download or show Retry", async () => {
  const ui = setup({ shareFailure: Object.assign(Error("Cancelled"), { name: "AbortError" }) });
  await ui.press(); assert.deepEqual(ui.calls, { share: 1, download: 0 }); assert.equal(ui.hasRetry(), false);
});
test("Retry before file preparation requests preparation without exporting", async () => {
  const ui = setup({ canShare: false, prepared: false });
  await ui.press(true); assert.equal(ui.attempt(), 1); assert.deepEqual(ui.calls, { share: 0, download: 0 });
});

// Actual TSX handlers with explicit native IO doubles, not device permission tests.
const permissionMessage = "Чтобы сохранить обои, разрешите добавление фото.";
test("native permission denial shows the permission error without claiming a saved photo", async () => {
  const ui = setup({ platform: "ios", nativeSave: ({ PhotoPermissionError }) => {
    throw new PhotoPermissionError(true);
  } });
  await ui.press();
  assert.equal(ui.nativeAttempts(), 1); assert.equal(ui.hasText(permissionMessage), true);
  assert.equal(ui.hasText("Не удалось сохранить фото. Попробуйте ещё раз."), false);
  assert.equal(ui.hasText("Сохранено в Фото."), false);
  assert.equal(Boolean(ui.action("Сохранено в Фото")), false);
  assert.equal(Boolean(ui.action("Открыть настройки")), false);
  assert.equal(ui.hasRetry(), true); assert.deepEqual(ui.calls, { share: 0, download: 0 });
});
test("permanent native denial offers Settings without success or another export", async () => {
  const ui = setup({ platform: "android", nativeSave: ({ PhotoPermissionError }) => {
    throw new PhotoPermissionError(false);
  } });
  await ui.press();
  assert.equal(ui.hasText(permissionMessage), true);
  assert.equal(Boolean(ui.action("Открыть настройки")), true);
  assert.equal(ui.hasText("Сохранено в Фото."), false);
  assert.equal(Boolean(ui.action("Сохранено в Фото")), false);
  await ui.openSettings();
  assert.equal(ui.settingsCalls(), 1); assert.equal(ui.nativeAttempts(), 1);
  assert.deepEqual(ui.calls, { share: 0, download: 0 });
});
test("native Retry waits for the modeled write completion before showing success", async () => {
  let complete;
  const pendingWrite = new Promise((resolve) => { complete = resolve; });
  const ui = setup({ platform: "ios", nativeSave: ({ PhotoPermissionError, attempt }) => {
    if (attempt === 1) throw new PhotoPermissionError(false);
    return pendingWrite;
  } });
  await ui.press(); assert.equal(ui.hasRetry(), true);
  await ui.press(true);
  assert.equal(ui.nativeAttempts(), 2); assert.equal(ui.action("Сохраняем…")?.props.disabled, true);
  assert.equal(ui.hasText("Сохранено в Фото."), false);
  assert.equal(Boolean(ui.action("Сохранено в Фото")), false);
  assert.equal(Boolean(ui.action("Открыть настройки")), false);
  complete(true); await ui.flush();
  assert.equal(ui.hasText("Сохранено в Фото."), true);
  assert.equal(ui.action("Сохранено в Фото")?.props.disabled, true);
  assert.equal(ui.hasRetry(), false); assert.equal(ui.hasText(permissionMessage), false);
  assert.deepEqual(ui.calls, { share: 0, download: 0 });
});
