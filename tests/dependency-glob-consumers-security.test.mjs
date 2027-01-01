import assert from "node:assert/strict";
import { after, test } from "node:test";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = createRequire(fileURLToPath(new URL("../package.json", import.meta.url)));
const expo = createRequire(root.resolve("expo/package.json"));
const cli = createRequire(expo.resolve("@expo/cli/package.json"));
const config = createRequire(expo.resolve("@expo/config/package.json"));
const fingerprint = createRequire(expo.resolve("@expo/fingerprint/package.json"));
const plugins = [...new Set([expo, cli].map(r => r.resolve("@expo/config-plugins/package.json")))].map(createRequire);
const metros = [...new Set([expo, cli].map(r => r.resolve("@expo/metro-config/package.json")))].map(createRequire);
const fixture = mkdtempSync(path.join(tmpdir(), "hamiliya-glob-consumers-"));
after(() => rmSync(fixture, { recursive: true, force: true }));
for (const [file, contents] of Object.entries({
  "package.json": '{"name":"synthetic-probe","version":"1.0.0","dependencies":{}}',
  "ios/App/AppDelegate.swift": "// Synthetic",
  "ios/Pods/Dependency/AppDelegate.swift": "// Must be ignored",
  "ios/App.xcodeproj/project.pbxproj": "{}",
  "android/app/build.gradle": "// Synthetic",
  "android/app/src/main/java/example/MainActivity.kt": "// Synthetic",
  "packages/one/package.json": '{"name":"synthetic-one"}',
  "packages/two/package.json": '{"name":"synthetic-two"}',
  "app/index.tsx": "// Synthetic",
  "app/nested/value+api.ts": "// Synthetic",
  "app/+middleware.ts": "// Synthetic",
  "app/.hidden.ts": "// Synthetic",
  "notes/one.txt": "Synthetic",
  "notes/two.txt": "Synthetic",
})) {
  const target = path.join(fixture, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, contents);
}

test("all actual Expo consumers resolve the reviewed glob/minimatch pair", () => {
  const contexts = [cli, config, fingerprint, ...plugins, ...metros];
  const globPaths = contexts.map(r => realpathSync(r.resolve("glob/package.json")));
  assert.equal(new Set(globPaths).size, 1);
  for (const r of contexts) assert.equal(r("glob/package.json").version, "14.0.3");
  const glob = createRequire(globPaths[0]);
  assert.equal(glob("minimatch/package.json").version, "11.0.3");
  assert.equal(fingerprint("minimatch/package.json").version, "11.0.3");
  assert.equal(realpathSync(glob.resolve("minimatch/package.json")), realpathSync(fingerprint.resolve("minimatch/package.json")));
});
test("actual CLI any/every match preserves early abort and no-match behavior", async () => {
  const api = cli("./build/src/utils/glob.js");
  assert.deepEqual((await api.everyMatchAsync("notes/*.txt", { cwd: fixture })).sort(), ["notes/one.txt", "notes/two.txt"]);
  assert.equal((await api.anyMatchAsync("notes/*.txt", { cwd: fixture })).length, 1);
  assert.deepEqual(await api.anyMatchAsync("missing/*.txt", { cwd: fixture }), []);
});
test("actual CLI routes retain sync alias, hidden routes and middleware", () => {
  const api = cli("./build/src/start/server/metro/router.js"), cwd = path.join(fixture, "app");
  assert.deepEqual(api.getApiRoutesForDirectory(cwd), [path.join(cwd, "nested/value+api.ts")]);
  assert.deepEqual(api.getRoutePaths(cwd).sort(), ["./.hidden.ts", "./+middleware.ts", "./index.tsx", "./nested/value+api.ts"].sort());
  assert.equal(api.getMiddlewareForDirectory(cwd, "development"), path.join(cwd, "+middleware.ts"));
});
test("actual config keeps bare project detection through glob.sync", () => {
  assert.equal(config("./build/Config.js").getDefaultTarget(fixture, { sdkVersion: "58.0.0" }), "bare");
});
for (const r of plugins) test(`actual config-plugins${r("./package.json").version} discovers exact native files`, () => {
  assert.equal(r("./build/ios/Paths.js").getAppDelegateFilePath(fixture), path.join(fixture, "ios/App/AppDelegate.swift"));
  assert.equal(r("./build/android/Paths.js").getProjectFilePath(fixture, "MainActivity"), path.join(fixture, "android/app/src/main/java/example/MainActivity.kt"));
});
for (const r of metros) test(`actual metro-config${r("./package.json").version} discovers workspace packages`, () => {
  assert.deepEqual(r("./build/getWatchFolders.js").globAllPackageJsonPaths(fixture, ["packages/*"]).sort(),
    ["packages/one/package.json", "packages/two/package.json"].map(file => path.join(fixture, file)));
});
test("actual fingerprint retains the pre-migration ignore/negation truth table", () => {
  const api = fingerprint("./build/utils/Path.js");
  const paths = ["node_modules/a/index.js", "node_modules/keep/a.js", "android/.gradle/cache", "src/a.generated.ts", ".cache/a", "src/.cache/a", "assets/keep.png", "assets/other.png", "a", "a/", "a/b", "src/a/b", "index.ts", "src/index.ts", "", "foo/bar", "foo/../bar"];
  // Captured from the original actual fingerprint+minimatch10 consumer and
  // independently matched by the isolated v11 candidate before migration.
  for (const [patterns, expected] of [
    [["node_modules/**", "!node_modules/keep/**"], "10000000000000000"],
    [["android/.gradle/**", "**/*.generated.*"], "00110000000000000"],
    [["**/.cache/**"], "00001100000000000"],
    [["assets/**", "!assets/keep.png"], "00000001000000000"],
    [["**/a/**"], "10000000011100000"],
    [["*.ts"], "00000000000010000"],
    [["**/"], "00000000010000100"],
    [[""], "00000000000000100"],
    [["foo/**/../bar"], "00000000000000001"],
  ]) assert.equal(paths.map(file => Number(api.isIgnoredPath(file, patterns))).join(""), expected, JSON.stringify(patterns));
  assert.deepEqual(api.buildDirMatchObjects(api.buildPathMatchObjects(["node_modules/**", "!node_modules/keep/**"])), []);
  assert.deepEqual(api.buildDirMatchObjects(api.buildPathMatchObjects(["**/.cache/**"])).map(m => [m.pattern, m.negate]), [["**/.cache", false]]);
});
