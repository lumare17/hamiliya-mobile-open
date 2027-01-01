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
const packageRoot = dirname(cliRequire.resolve("glob/package.json"));
const pkg = JSON.parse(readFileSync(resolve(packageRoot, "package.json"), "utf8"));
assert.equal(pkg.version, "14.0.3", "Review the upstream security contract when changing glob versions");
// GHSA-3g3m-2fjr-6pw4; node-glob upstream commit: 4682e8c9babee1b385202ede36389634e12076d7.
const files = ["a/a/leaf.txt", "a/b/leaf.txt", "a/leaf.txt", "b/a/leaf.txt", "b/b/leaf.txt", "b/leaf.txt", "leaf.txt"];

// A small virtual tree and a hard read budget: no real filesystem traversal.
function memoryTree(controller) {
  const cwd = "/__hamiliya_security_memory__"; let reads = 0;
  const kind = (directory) => ({ isDirectory: () => directory, isFile: () => !directory,
    isSymbolicLink: () => false, isBlockDevice: () => false, isCharacterDevice: () => false,
    isFIFO: () => false, isSocket: () => false });
  function readdir(path) {
    assert.ok(String(path).startsWith(cwd)); assert.ok(++reads <= 16, "Virtual read budget");
    if (reads === 1 && controller) controller.abort(controller.reasonForTest);
    const depth = String(path).slice(cwd.length).split("/").filter(Boolean).length;
    return [...(depth < 2 ? [{ name: "a", ...kind(true) }, { name: "b", ...kind(true) }] : []),
      { name: "leaf.txt", ...kind(false) }];
  }
  const stats = (path) => ({ ...kind(!String(path).endsWith(".txt")), dev: 0, ino: 0, mode: 0, nlink: 1, size: 0 });
  const notLink = () => Object.assign(Error("Not a symlink"), { code: "EINVAL" });
  const fs = {
    readdir(path, ...args) { const values = readdir(path); setImmediate(() => args.at(-1)(null, values)); },
    readdirSync: readdir, lstat(path, callback) { setImmediate(() => callback(null, stats(path))); },
    lstatSync: stats, readlink(_path, callback) { setImmediate(() => callback(notLink())); },
    readlinkSync() { throw notLink(); }, realpath(path, ...args) { setImmediate(() => args.at(-1)(null, path)); },
    realpathSync: (path) => path,
    promises: { readdir: async (path) => readdir(path), lstat: async (path) => stats(path),
      readlink: async () => { throw notLink(); }, realpath: async (path) => path },
  };
  return { cwd, fs, get reads() { return reads; } };
}

for (const [label, condition, entry] of [
  ["CJS main", "require", "."], ["ESM main", "import", "."],
  ["CJS raw", "require", "./raw"], ["ESM raw", "import", "./raw"],
]) {
  const filename = resolve(packageRoot, pkg.exports[entry][condition].default);
  const api = condition === "require" ? projectRequire(filename) : await import(pathToFileURL(filename).href);
  test(`${label}: constructor bounds embedded minimatch preprocessing`, { timeout: 5000 }, () => {
    const glob = new api.Glob(Array(6).fill("**/../a/b").join("/"), { braceExpandMax: 8 });
    assert.equal(glob.patterns.length, 8, "Bundled and external minimatch must enforce the same bound");
  });
  test(`${label}: rejected traversal does not continue reads after abort`, { timeout: 5000 }, async () => {
    const controller = new AbortController(); controller.reasonForTest = Error("Synthetic abort");
    const tree = memoryTree(controller);
    await assert.rejects(api.glob("**", { cwd: tree.cwd, fs: tree.fs, signal: controller.signal }),
      (error) => error === controller.reasonForTest);
    const atReject = tree.reads; await new Promise((done) => setTimeout(done, 30));
    assert.equal(tree.reads, atReject, "No post-rejection filesystem work");
  });
  test(`${label}: ordinary glob results retain nested files`, { timeout: 5000 }, async () => {
    const tree = memoryTree();
    assert.deepEqual((await api.glob("**/*.txt", { cwd: tree.cwd, fs: tree.fs })).sort(), files);
  });
  test(`${label}: pre-aborted async and sync glob perform no IO`, { timeout: 5000 }, async () => {
    const controller = new AbortController(); const reason = Error("Already aborted"); controller.abort(reason);
    const tree = memoryTree();
    const noIO = () => assert.fail("Pre-aborted glob must not invoke filesystem operations");
    const fs = Object.fromEntries(Object.entries(tree.fs).map(([key, value]) => [key,
      key === "promises" ? Object.fromEntries(Object.keys(value).map((name) => [name, noIO])) : noIO]));
    const options = { cwd: tree.cwd, fs, signal: controller.signal };
    await assert.rejects(api.glob("**", options), (error) => error === reason);
    assert.throws(() => api.globSync("**", options), (error) => error === reason);
  });
  test(`${label}: ordinary globSync retains nested files`, () => {
    const tree = memoryTree();
    assert.deepEqual(api.globSync("**/*.txt", { cwd: tree.cwd, fs: tree.fs }).sort(), files);
  });
  test(`${label}: synchronous stream stops after first aborted read`, { timeout: 5000 }, async () => {
    const controller = new AbortController(); controller.reasonForTest = Error("Synthetic stream abort");
    const tree = memoryTree(controller);
    const stream = api.globStreamSync("**", { cwd: tree.cwd, fs: tree.fs, signal: controller.signal });
    const error = await new Promise((done) => { stream.once("error", done); stream.resume(); });
    assert.equal(error, controller.reasonForTest); assert.equal(tree.reads, 1);
  });
  test(`${label}: paused asynchronous stream resumes and completes`, { timeout: 5000 }, async () => {
    const tree = memoryTree();
    const stream = api.globStream("**/*.txt", { cwd: tree.cwd, fs: tree.fs });
    // Let pending reads fill the paused stream before starting consumption.
    await new Promise((done) => setTimeout(done, 30));
    const found = []; for await (const file of stream) found.push(file);
    assert.deepEqual(found.sort(), files);
  });
}
