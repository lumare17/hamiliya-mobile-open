import assert from "node:assert/strict";
import { test } from "node:test";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";

// Resolve the tools Expo actually uses; never execute a DevTools command or user config.
process.env.EXPO_NO_DOTENV = "1";
const project = createRequire(new URL("../package.json", import.meta.url));
const expo = createRequire(project.resolve("expo/package.json"));
const cliFile = expo.resolve("@expo/cli/package.json");
const cli = createRequire(cliFile);
const server = join(dirname(cliFile), "build/src/start/server");
const resultsFile = ["devtools/", ""].map((dir) =>
  join(server, dir, "DevToolsPluginCliExtensionResults.js")).find(existsSync);

test("Expo CLI and both lockfiles no longer carry the vulnerable Zod parser", () => {
  assert.equal(JSON.parse(readFileSync(cliFile, "utf8")).dependencies.zod, undefined);
  assert.throws(() => cli.resolve("zod"), { code: "MODULE_NOT_FOUND" });
  for (const file of ["pnpm-lock.yaml", "node_modules/.pnpm/lock.yaml"]) {
    assert.doesNotMatch(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"),
      /^ {2}["']?zod@/m, `${file} still resolves Zod`);
  }
});

test("actual DevTools parser preserves valid output and bounds malformed-JSON errors", () => {
  assert.ok(resultsFile, "Installed CLI DevTools results module was not found");
  const code = `
    const assert = require('node:assert/strict');
    const { createRequire } = require('node:module');
    const local = createRequire(${JSON.stringify(cliFile)});
    const { DevToolsPluginCliExtensionResults: Results } = require(${JSON.stringify(resultsFile)});
    const events = [];
    const parser = new Results(output => events.push(output));
    const valid = [
      { type: 'text', text: 'synthetic', level: 'info' },
      { type: 'image', url: 'https://example.invalid/image.jpg', text: 'image' },
      { type: 'audio', url: 'https://example.invalid/audio.mp3' }
    ];
    assert.deepEqual(parser.parseOutputText(JSON.stringify(valid)), valid);
    assert.deepEqual(parser.parseOutputText('first\\n\\nsecond', 'warning'),
      ['first', 'second'].map(text => ({ type: 'text', text, level: 'warning' })));
    assert.deepEqual(parser.parseOutputText('{broken'),
      [{ type: 'text', text: '{broken', level: 'info' }]);
    parser.append('synthetic log', 'error');
    assert.deepEqual(parser.getOutput(), [{ type: 'text', text: 'synthetic log', level: 'error' }]);
    assert.deepEqual(events, [parser.getOutput()]);
    const malformed = Array(1000).fill(0);
    const output = parser.parseOutputText(JSON.stringify(malformed));
    assert.equal(output.length, 1);
    assert.equal(output[0].level, 'error');
    assert.match(output[0].text, /^Invalid JSON:/);
    assert.ok(output[0].text.length < 256, 'Error text grows with every invalid element');
    const { validate, ValidationError } = local('@expo/schema-utils');
    const { DevToolsPluginOutputSchema } = require(require('node:path').join(
      require('node:path').dirname(${JSON.stringify(resultsFile)}), 'DevToolsPlugin.schema.js'));
    assert.throws(() => validate(DevToolsPluginOutputSchema, malformed), error =>
      error instanceof ValidationError && error.errors.length > 0 && error.errors.length <= 4);
  `;
  const child = spawnSync(process.execPath, ["--max-old-space-size=96", "-e", code], {
    timeout: 5000, maxBuffer: 64 * 1024, encoding: "utf8",
    env: { ...process.env, EXPO_NO_DOTENV: "1" },
  });
  assert.ifError(child.error);
  assert.equal(child.signal, null, child.stderr);
  assert.equal(child.status, 0, child.stderr);
});

test("Expo config primary API rejects prototype poisoning and retains normal merge semantics", async () => {
  const fixture = mkdtempSync(join(tmpdir(), "hamiliya-tooling-security-"));
  try {
    writeFileSync(join(fixture, "package.json"), '{"name":"synthetic-security-fixture","version":"1.0.0"}');
    writeFileSync(join(fixture, "app.json"), JSON.stringify(JSON.parse(`{"expo":{
      "name":"Synthetic","slug":"synthetic","__proto__":{"hamiliyaPoison":true},
      "extra":{"nested":{"keep":1,"replace":"old"},"items":[{"old":1}]}}}`)));
    const { modifyConfigAsync } = cli("@expo/config");
    const modify = (value) => modifyConfigAsync(fixture, value,
      { skipPlugins: true, skipSDKVersionRequirement: true }, { dryRun: true });
    const result = await modify({ extra: { nested: { replace: "new" }, items: [{ added: 2 }] } });
    assert.equal(result.type, "success");
    assert.equal(Object.getPrototypeOf(result.config), Object.prototype);
    assert.equal(result.config.hamiliyaPoison, undefined);
    assert.equal(Object.hasOwn(result.config, "__proto__"), false);
    assert.deepEqual(result.config.extra.nested, { keep: 1, replace: "new" });
    assert.deepEqual(result.config.extra.items, [{ old: 1 }, { added: 2 }]);
    assert.equal(Object.prototype.hamiliyaPoison, undefined);
    const cycle = {}; cycle.self = cycle;
    await assert.rejects(modify({ extra: cycle }), error =>
      error.code === "INVALID_CONFIG" && /circular reference/.test(error.message));
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});
