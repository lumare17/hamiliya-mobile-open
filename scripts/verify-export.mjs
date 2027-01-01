import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..", "dist");
const routes = [
  "index",
  "projects",
  "knowledge",
  "neuro",
  "me",
  "profile",
  "atlas",
  "music",
  "learning",
  "access",
  "chat",
  "checkout",
  "reader",
  "lesson",
  "video",
  "sacred-atlas",
  "service",
  "material/irina-quote",
  "symbol/partnership",
  "wallpapers",
  "project/academy-shop",
  "project/volunteer",
];
for (const route of routes) {
  const html = await readFile(resolve(root, `${route}.html`), "utf8");
  assert.match(html, /lang="ru"/, `${route}: missing document language`);
  assert.match(
    html,
    /id="react-native-stylesheet"/,
    `${route}: missing native-web styles`,
  );
  assert.match(html, /id="expo-generated-fonts"/, `${route}: missing fonts`);
  assert.match(
    html,
    /id="hamiliya-launch"/,
    `${route}: missing startup screen`,
  );
  assert.match(
    html,
    /<script[^>]+src="\/_expo\/static\/js\/web\/entry-[^"]+"/,
    `${route}: missing hydration bundle`,
  );
  assert.equal(
    (
      html.match(/<script[^>]+src="\/_expo\/static\/js\/web\/entry-[^"]+"/g) ||
      []
    ).length,
    1,
    `${route}: hydration must have one executable entry`,
  );
  assert.doesNotMatch(
    html,
    /<link\b(?=[^>]*\brel="preload")(?=[^>]*\bas="script")(?=[^>]*\bhref="\/_expo\/static\/js\/web\/entry-[^"]+\.js")[^>]*>/,
    `${route}: failed entry preload can prevent WebKit recovery`,
  );
}
for (const file of ["launch-symbol.png", "launch-watchdog.js"])
  assert.ok((await stat(resolve(root, file))).size > 0, `Missing ${file}`);
for (const platform of ["ios", "android"]) {
  const path = resolve(root, "_expo/static/js", platform);
  const bundle = (await readdir(path)).find((name) => name.endsWith(".hbc"));
  assert.ok(bundle, `${platform}: missing Hermes bundle`);
  assert.ok(
    (await stat(resolve(path, bundle))).size > 100_000,
    `${platform}: unexpectedly empty bundle`,
  );
}
console.log(
  `Export verified: ${routes.length} critical web routes with CSS/fonts/JS; iOS and Android Hermes bundles.`,
);
