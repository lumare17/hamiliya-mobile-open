import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
const root = new URL("../", import.meta.url);
const read = async (name) =>
  JSON.parse(await readFile(new URL(name, root), "utf8"));
const pkg = await read("package.json");
const config = await read("app.json");
function validate() {
  assert.match(pkg.version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  assert.ok(
    pkg.version.split(".").every((part) => Number.isSafeInteger(Number(part))),
  );
  assert.equal(
    config.expo.version,
    pkg.version,
    "Expo and package versions differ",
  );
  assert.match(config.expo.ios.buildNumber, /^[1-9]\d*$/);
  assert.equal(Number.isSafeInteger(config.expo.android.versionCode), true);
  assert.ok(
    config.expo.android.versionCode > 0 &&
      config.expo.android.versionCode <= 2100000000,
  );
  assert.equal(
    config.expo.ios.buildNumber,
    String(config.expo.android.versionCode),
  );
}
validate();
if (process.argv[2] === "bump") {
  const parts = pkg.version.split(".").map(Number);
  assert.equal(parts.length, 3);
  parts[2]++;
  pkg.version = config.expo.version = parts.join(".");
  config.expo.ios.buildNumber = String(
    Number(config.expo.ios.buildNumber || 1) + 1,
  );
  config.expo.android.versionCode =
    Number(config.expo.android.versionCode || 1) + 1;
  validate();
  await writeFile(
    new URL("package.json", root),
    JSON.stringify(pkg, null, 2) + "\n",
  );
  await writeFile(
    new URL("app.json", root),
    JSON.stringify(config, null, 2) + "\n",
  );
} else
  assert.equal(
    process.argv[2],
    undefined,
    "Use no argument to check, or bump to create the next patch",
  );
console.log(
  `Release ${pkg.version}: local iOS/Android build ${config.expo.ios.buildNumber}; native EAS counters are verified separately.`,
);
