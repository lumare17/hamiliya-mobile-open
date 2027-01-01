import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(resolve(root, "package.json"));
const { AndroidConfig } = require("expo/config-plugins");
const pluginPath = resolve(root, "plugins/with-native-policy.cjs");
const begin = "// @generated begin hamiliya-bundle-metadata-inputs";
const end = "// @generated end hamiliya-bundle-metadata-inputs";
const template = 'plugins { id "com.android.application" }\nandroid { namespace "fixture.example" }\n';

// Run the actual plugin and its actual mod callbacks. Only mod registration is
// captured; Android manifest lookup uses the installed Expo helper. No prebuild,
// Gradle, filesystem mutation or device operation is performed by these tests.
function setup(development = false) {
  const callbacks = {};
  const registration = (name) => (config, callback) => {
    assert.equal(typeof callback, "function"); callbacks[name] = callback; return config;
  };
  const api = {
    withInfoPlist: registration("info"), withAndroidManifest: registration("manifest"),
    withAppBuildGradle: registration("gradle"), AndroidConfig,
  };
  const module = { exports: {} };
  new vm.Script(`(function(require,module){${readFileSync(pluginPath, "utf8")}\n})`, { filename: pluginPath })
    .runInNewContext({})((id) => {
      assert.equal(id, "expo/config-plugins", "Unexpected plugin helper import");
      return api;
    }, module);
  const config = { name: "Synthetic native config" };
  assert.equal(module.exports(config, { development }), config);
  assert.deepEqual(Object.keys(callbacks), ["info", "manifest", "gradle"]);
  return {
    callbacks,
    gradle(contents = template, language = "groovy") {
      const mod = { modResults: { contents, language } };
      assert.equal(callbacks.gradle(mod), mod); return mod.modResults.contents;
    },
  };
}

test("actual Gradle mod registers all four metadata inputs while preserving app configuration", () => {
  const contents = setup().gradle();
  assert.ok(contents.startsWith(template.trimEnd()));
  const block = contents.slice(contents.indexOf(begin), contents.indexOf(end));
  const files = [...block.matchAll(/rootProject\.file\("([^"\n]+)"\)/g)]
    .map(([, relative]) => resolve("/synthetic-project/android", relative));
  assert.deepEqual(files, ["package.json", "app.json", "app.config.js", "pnpm-lock.yaml"]
    .map((name) => resolve("/synthetic-project", name)));
  assert.match(block, /tasks\.withType\(com\.facebook\.react\.tasks\.BundleHermesCTask\)\.configureEach/);
  assert.match(block, /withPropertyName\("hamiliyaPublicMetadata"\)/);
  assert.match(block, /withPathSensitivity\(org\.gradle\.api\.tasks\.PathSensitivity\.RELATIVE\)/);
});

test("actual Gradle mod is idempotent and replaces its earlier generated block only", () => {
  const ui = setup(); const first = ui.gradle();
  assert.equal(ui.gradle(first), first);
  const stale = first.replace('rootProject.file("../package.json")', 'rootProject.file("../obsolete.json")');
  assert.equal(ui.gradle(stale), first);
  assert.equal(first.split(begin).length - 1, 1); assert.equal(first.split(end).length - 1, 1);
});

for (const development of [false, true]) {
  test(`metadata registration preserves ${development ? "development" : "production"} native privacy policy`, () => {
    const { callbacks } = setup(development);
    const info = { modResults: { NSPhotoLibraryUsageDescription: "read access must be removed",
      NSPhotoLibraryAddUsageDescription: "Add chosen image", NSBonjourServices: ["_fixture._tcp"],
      NSLocalNetworkUsageDescription: "Previous value", CFBundleDisplayName: "Fixture" } };
    callbacks.info(info);
    const plain = JSON.parse(JSON.stringify(info.modResults));
    assert.equal(plain.CFBundleDisplayName, "Fixture");
    assert.equal(plain.NSPhotoLibraryAddUsageDescription, "Add chosen image");
    assert.equal("NSPhotoLibraryUsageDescription" in plain, false);
    assert.equal(plain.NSAppTransportSecurity.NSAllowsArbitraryLoads, false);
    assert.equal("NSLocalNetworkUsageDescription" in plain, development);
    assert.equal(Boolean(plain.NSAppTransportSecurity.NSAllowsLocalNetworking), development);
    const application = { $: { "android:name": ".MainApplication", "android:usesCleartextTraffic": "previous", "android:requestLegacyExternalStorage": "true",
      "android:label": "Fixture" } };
    const write = { $: { "android:name": "android.permission.WRITE_EXTERNAL_STORAGE", "android:maxSdkVersion": "32" } };
    const internet = { $: { "android:name": "android.permission.INTERNET" } };
    const removedRead = { $: { "android:name": "android.permission.READ_MEDIA_IMAGES", "tools:node": "remove" } };
    const manifest = { modResults: { manifest: { application: [application], "uses-permission": [write, internet, removedRead] } } };
    callbacks.manifest(manifest);
    assert.equal(application.$["android:usesCleartextTraffic"], String(development));
    assert.equal("android:requestLegacyExternalStorage" in application.$, false);
    assert.equal(application.$["android:label"], "Fixture");
    assert.equal(write.$["android:maxSdkVersion"], "28");
    assert.equal(removedRead.$["tools:node"], "remove");
    assert.deepEqual(internet, { $: { "android:name": "android.permission.INTERNET" } });
    assert.equal(manifest.modResults.manifest["uses-permission"].length, 3);
  });
}

test("unsupported Gradle language fails before changing its source", () => {
  const mod = { modResults: { contents: "plugins { }", language: "kotlin" } };
  assert.throws(() => setup().callbacks.gradle(mod), /reviewed Groovy Android template/);
  assert.equal(mod.modResults.contents, "plugins { }");
});

test("incomplete, duplicated, or structurally corrupt generated markers fail without source mutation", () => {
  for (const markers of [begin, end, `${begin}\n${end}\n${begin}\n${end}`, `${end}\n${begin}`, `${begin} ${end}`]) {
    const original = `${template}\n${markers}\n`;
    const mod = { modResults: { contents: original, language: "groovy" } };
    assert.throws(() => setup().callbacks.gradle(mod), /markers|generated block/, markers);
    assert.equal(mod.modResults.contents, original);
  }
});
