import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const projectRequire = createRequire(resolve(root, "package.json"));
const expoRequire = createRequire(projectRequire.resolve("expo/package.json"));
const cliRequire = createRequire(expoRequire.resolve("@expo/cli/package.json"));
const globRequire = createRequire(cliRequire.resolve("glob/package.json"));
const packageRoot = dirname(globRequire.resolve("minimatch/package.json"));
const pkg = JSON.parse(readFileSync(resolve(packageRoot, "package.json"), "utf8"));
assert.equal(pkg.version, "11.0.3", "Review the upstream security contract when changing minimatch versions");
// GHSA-g3hv-75wg-m249; minimatch upstream commit: 77a0f5c4b80bdc641c3c930a1d9edf5ad2db57f8.

for (const condition of ["require", "import"]) {
  const filename = resolve(packageRoot, pkg.exports["."][condition].default);
  const { Minimatch } = condition === "require" ? projectRequire(filename) : await import(pathToFileURL(filename).href);
  test(`${condition}: **/.. expansion obeys braceExpandMax`, { timeout: 1500 }, () => {
    // Six segments cap the unpatched case at 64 patterns; never use the huge PoC.
    const matcher = new Minimatch(Array(6).fill("**/../a/b").join("/"), {
      optimizationLevel: 2, braceExpandMax: 8,
    });
    assert.equal(matcher.set.length, 8);
  });
  test(`${condition}: large sets skip quadratic pairwise dedupe`, { timeout: 1500 }, () => {
    const matcher = new Minimatch("x"); let comparisons = 0;
    const original = matcher.partsMatch;
    matcher.partsMatch = function (...args) { comparisons++; return original.apply(this, args); };
    const rows = Array.from({ length: 1001 }, (_, index) => [`file-${index}`]);
    const result = matcher.secondPhasePreProcess(rows);
    assert.equal(comparisons, 0); assert.equal(result, rows);
  });
  test(`${condition}: v11 Matcher contract retains ordinary matching`, () => {
    const matcher = new Minimatch("**/../a/b/**/../c/d", { optimizationLevel: 2 });
    assert.equal(matcher.set.length, 4);
    assert.equal(matcher.match("../a/b/../c/d"), true);
    assert.equal(matcher.match("x/a/b/y/c/d"), true);
    // v11 intentionally replaces RegExp/makeRe with a nonrecursive Matcher.
    // Check its actual public single-portion contract rather than retaining a
    // removed API or accepting a matcher that silently stops finding files.
    const portion = new Minimatch("*.txt").set[0][0];
    assert.equal(portion instanceof RegExp, false);
    assert.equal(portion.test("file.txt"), true);
    assert.equal(portion.test("file.js"), false);
    assert.throws(() => portion.test("dir/file.txt"), /single path portion/);
  });
  test(`${condition}: public globstar recursion budget is enforced`, () => {
    const pattern = "**/a/**/a/**/a/file";
    const file = "x/a/y/a/z/a/file";
    assert.equal(new Minimatch(pattern, { maxGlobstarRecursion: 1 }).match(file), false);
    assert.equal(new Minimatch(pattern, { maxGlobstarRecursion: 2 }).match(file), true);
  });
}
