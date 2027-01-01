import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Run after `pnpm install --frozen-lockfile`. This verifies the approved local
// security/compatibility patches and reviewed upstream replacements; raw `pnpm audit --json`
// and the behavioural regressions stay separate.
// No network, package installation, configuration changes or audit filtering.
const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const specs = {
  "braces@3.0.3": "patches/braces@3.0.3.patch",
  "expo-media-library@58.0.12": "patches/expo-media-library@58.0.12.patch",
};
const upstreamForge = "node-forge@1.4.2";
const sha256 = (input) => createHash("sha256").update(input).digest("hex");
const read = (relative) =>
  readFileSync(path.join(projectRoot, relative), "utf8");
const json = (relative) => JSON.parse(read(relative));
const isHash = (value) =>
  typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const relative = (absolute) =>
  path.relative(projectRoot, absolute).split(path.sep).join("/");

function emptySetting(value) {
  if (value == null || value === false || value === "" || value === "undefined")
    return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value).length === 0;
  return false;
}

function verifyAuditSettings(value, trail = []) {
  if (!value || typeof value !== "object") return;
  for (const [key, entry] of Object.entries(value)) {
    const keys = [...trail, key];
    const normalized = keys
      .join("")
      .toLowerCase()
      .replaceAll(/[^a-z0-9]/g, "");
    if (normalized.includes("audit") && normalized.includes("ignore")) {
      assert(
        emptySetting(entry),
        `Audit suppression is configured at ${keys.join(".")}`,
      );
    }
    if (
      [
        "allowUnusedPatches",
        "allowNonAppliedPatches",
        "ignorePatchFailures",
      ].includes(key)
    ) {
      assert(
        emptySetting(entry),
        `Permissive patch setting is enabled: ${keys.join(".")}`,
      );
    }
    verifyAuditSettings(entry, keys);
  }
}

function effectiveSetting(key) {
  // Read only these non-secret settings. Never enumerate .npmrc, environment
  // values or `pnpm config list`, which may contain registry credentials.
  const args = ["config", "get", key, "--json"];
  const pnpmScript = process.env.npm_execpath;
  const useScript = pnpmScript && /pnpm\.(?:mjs|cjs|js)$/.test(pnpmScript);
  let output;
  try {
    output = execFileSync(
      useScript ? process.execPath : "pnpm",
      useScript ? [pnpmScript, ...args] : args,
      {
        cwd: projectRoot,
        encoding: "utf8",
        timeout: 15_000,
        stdio: ["ignore", "pipe", "pipe"],
      },
    ).trim();
  } catch {
    throw new Error(`Cannot verify effective pnpm setting ${key}`);
  }
  if (!output || output === "undefined") return undefined;
  try {
    return JSON.parse(output);
  } catch {
    return output;
  }
}

function verifyLock(lock, spec, hash, expectedPatchPath, label) {
  const entry = lock.patchedDependencies?.[spec];
  // pnpm 11 stores the hash string. Older lockfiles used { hash, path }.
  const lockedHash = typeof entry === "string" ? entry : entry?.hash;
  assert.equal(
    lockedHash,
    hash,
    `${label}: wrong or missing patch hash for ${spec}`,
  );
  if (typeof entry === "object" && entry?.path != null) {
    assert.equal(
      entry.path,
      expectedPatchPath,
      `${label}: patch path differs for ${spec}`,
    );
  }
  const matching = Object.keys(lock.snapshots ?? {}).filter(
    (key) => key === spec || key.startsWith(`${spec}(`),
  );
  assert(matching.length > 0, `${label}: no installed snapshot for ${spec}`);
  for (const key of matching) {
    assert(
      key.includes(`(patch_hash=${hash})`),
      `${label}: unpatched snapshot for ${spec}`,
    );
  }
  const name = spec.slice(0, spec.lastIndexOf("@"));
  const version = spec.slice(spec.lastIndexOf("@") + 1);
  let references = 0;
  // Direct native dependencies are referenced by importers, not another package.
  for (const importer of Object.values(lock.importers ?? {})) {
    for (const section of ["dependencies", "optionalDependencies", "devDependencies"]) {
      const target = importer[section]?.[name]?.version;
      if (target == null) continue;
      references += 1;
      assert.equal(typeof target, "string", `${label}: unsupported importer reference for ${spec}`);
      assert(
        target === `${version}(patch_hash=${hash})` || target.startsWith(`${version}(patch_hash=${hash})(`),
        `${label}: direct reference does not use the approved ${spec} patch`,
      );
    }
  }
  for (const snapshot of Object.values(lock.snapshots ?? {})) {
    for (const section of [
      "dependencies",
      "optionalDependencies",
      "devDependencies",
    ]) {
      const target = snapshot[section]?.[name];
      if (target == null) continue;
      references += 1;
      assert.equal(
        typeof target,
        "string",
        `${label}: unsupported reference for ${spec}`,
      );
      assert(
        target === `${version}(patch_hash=${hash})` ||
          target.startsWith(`${version}(patch_hash=${hash})(`),
        `${label}: downstream reference does not use the approved ${spec} patch`,
      );
    }
  }
  assert(
    references > 0,
    `${label}: patch has no downstream references for ${spec}`,
  );
}

function changedFiles(patchText) {
  const files = [];
  for (const line of patchText.split("\n")) {
    if (!line.startsWith("+++ ")) continue;
    const match = /^\+\+\+ b\/([^\t]+)(?:\t.*)?$/.exec(line);
    assert(
      match,
      "Unsupported patch file header; review the verifier before accepting it",
    );
    const name = match[1];
    assert(
      !path.isAbsolute(name) && !name.split("/").includes(".."),
      "Patch path escapes its package",
    );
    files.push(name);
  }
  assert(files.length > 0, "Patch contains no modified files");
  return [...new Set(files)].sort();
}

function verifyUpstreamLock(lock, spec, integrity, label) {
  const name = spec.slice(0, spec.lastIndexOf("@"));
  const version = spec.slice(spec.lastIndexOf("@") + 1);
  for (const section of ["packages", "snapshots"]) {
    const matching = Object.keys(lock[section] ?? {}).filter((key) =>
      key.startsWith(`${name}@`),
    );
    assert.deepEqual(matching, [spec], `${label}: unexpected ${name} versions`);
  }
  assert.equal(
    lock.packages[spec].resolution?.integrity,
    integrity,
    `${label}: unexpected upstream integrity for ${spec}`,
  );
  assert(
    !Object.keys(lock.patchedDependencies ?? {}).some((key) =>
      key.startsWith(`${name}@`),
    ),
    `${label}: obsolete ${name} patch is still registered`,
  );
  let references = 0;
  for (const snapshot of Object.values(lock.snapshots ?? {})) {
    for (const section of ["dependencies", "optionalDependencies", "devDependencies"]) {
      if (snapshot[section]?.[name] == null) continue;
      references += 1;
      assert.equal(snapshot[section][name], version,
        `${label}: downstream reference does not use ${spec}`);
    }
  }
  assert(references > 0, `${label}: no downstream references for ${spec}`);
}

function verifyInstalled(packageFile, spec, expectedFiles) {
  const packagePath = realpathSync(packageFile);
  const installed = JSON.parse(readFileSync(packagePath, "utf8"));
  assert.equal(
    `${installed.name}@${installed.version}`,
    spec,
    `Unexpected downstream package for ${spec}`,
  );
  const directory = path.dirname(packagePath);
  for (const [name, expected] of Object.entries(expectedFiles)) {
    assert(
      isHash(expected),
      `Missing approved source SHA-256 for ${spec}/${name}`,
    );
    const target = realpathSync(path.join(directory, name));
    assert(
      target.startsWith(`${directory}${path.sep}`),
      `Installed source escapes ${spec}`,
    );
    assert.equal(
      sha256(readFileSync(target)),
      expected,
      `Installed source differs: ${spec}/${name}`,
    );
  }
  return relative(packagePath);
}

function main() {
  const rootRequire = createRequire(path.join(projectRoot, "package.json"));
  const expoRequire = createRequire(rootRequire.resolve("expo/package.json"));
  const cliPackage = expoRequire.resolve("@expo/cli/package.json");
  const cliRequire = createRequire(cliPackage);
  // Use the parser already installed with Expo CLI; add no new dependency.
  const { load, JSON_SCHEMA } = cliRequire("js-yaml");
  const yaml = (file) => load(read(file), { schema: JSON_SCHEMA });
  const manifest = json("package.json");
  const workspace = yaml("pnpm-workspace.yaml");
  const lock = yaml("pnpm-lock.yaml");
  const installedLock = yaml("node_modules/.pnpm/lock.yaml");
  const metadata = json("scripts/security-patches.json");
  assert.equal(
    metadata.schemaVersion,
    1,
    "Unsupported security-patches metadata schema",
  );
  assert.equal(
    manifest.packageManager,
    "pnpm@11.25.0",
    "Review patch hashing after changing pnpm",
  );
  // The compatible CLI/config security releases remove the vulnerable validators
  // rather than forcing an incompatible major version into an old consumer.
  const tooling = [];
  const runtimePatches = [];
  const expoManifest = JSON.parse(readFileSync(expoRequire.resolve("./package.json"), "utf8"));
  for (const [name, selector, version] of [
    ["@expo/cli", "@expo/cli@^58.1.14", "58.1.18"],
    ["@expo/config", "@expo/config@~58.0.7", "58.0.10"],
  ]) {
    const approved = metadata.reviewedTooling?.[name];
    assert.equal(approved?.version, version, `Missing reviewed version for ${name}`);
    assert.equal(workspace.overrides?.[selector], version, `Missing reviewed ${name} pin`);
    assert(cliRequire("semver").satisfies(version, expoManifest.dependencies[name]),
      `${name} must remain within Expo's declared dependency range`);
    const packageFile = expoRequire.resolve(`${name}/package.json`);
    assert.equal(JSON.parse(readFileSync(packageFile, "utf8")).version, version,
      `Installed ${name} differs from the reviewed release`);
    for (const [label, candidate] of [["wanted", lock], ["installed", installedLock]]) {
      assert.deepEqual(Object.keys(candidate.packages).filter((spec) => spec.startsWith(`${name}@`)),
        [`${name}@${version}`], `${label}: unexpected versions of ${name}`);
      assert.equal(candidate.packages[`${name}@${version}`].resolution?.integrity, approved.integrity,
        `${label}: unexpected ${name} archive integrity`);
      for (const removed of ["zod", "deepmerge"]) {
        assert(!Object.keys(candidate.packages).some((spec) => spec.startsWith(`${removed}@`)),
          `${label}: removed vulnerable tooling dependency ${removed} has returned`);
      }
    }
    tooling.push({ package: `${name}@${version}`, resolvedPath: relative(packageFile) });
  }
  const bundledNativeModules = JSON.parse(readFileSync(expoRequire.resolve("./bundledNativeModules.json"), "utf8"));
  assert.equal(manifest.dependencies["expo-media-library"], "58.0.12",
    "The reviewed native compatibility patch must remain pinned exactly");
  assert.deepEqual(manifest.expo?.autolinking?.android?.buildFromSource, ["expo-media-library"],
    "The reviewed Kotlin patch must be compiled, not replaced by Expo's prebuilt Android AAR");
  assert(cliRequire("semver").satisfies("58.0.12", bundledNativeModules["expo-media-library"]),
    "The media-library compatibility patch must stay within the Expo SDK range");
  for (const [label, candidate] of [["wanted", lock], ["installed", installedLock]]) {
    assert.deepEqual(Object.keys(candidate.packages).filter((spec) => spec.startsWith("expo-media-library@")),
      ["expo-media-library@58.0.12"], `${label}: unexpected media-library release`);
  }
  const reviewedRouter = metadata.reviewedRouterInterop;
  assert.equal(reviewedRouter?.version, "58.0.26", "Missing reviewed Router interop patch");
  assert.equal(rootRequire("expo-router/package.json").version, reviewedRouter.version,
    "Installed Router lacks the reviewed server interop patch");
  assert(cliRequire("semver").satisfies(reviewedRouter.version, bundledNativeModules["expo-router"]),
    "Router interop fix must remain within the bundled SDK range");
  for (const [label, candidate] of [["wanted", lock], ["installed", installedLock]]) {
    assert.equal(candidate.packages[`expo-router@${reviewedRouter.version}`]?.resolution?.integrity,
      reviewedRouter.integrity, `${label}: unexpected Router interop archive integrity`);
  }
  for (const [name, version] of [["expo-constants", "58.0.14"], ["expo-font", "58.0.11"]]) {
    const approved = metadata.reviewedPeerRuntime?.[name];
    assert.equal(approved?.version, version, `Missing reviewed peer-runtime metadata for ${name}`);
    assert.equal(rootRequire(`${name}/package.json`).version, version,
      `Installed ${name} differs from the peer-compatible patch`);
    for (const range of [manifest.dependencies[name], bundledNativeModules[name]]) {
      assert(cliRequire("semver").satisfies(version, range),
        `${name} must remain compatible with both project and bundled SDK ranges`);
    }
    for (const [label, candidate] of [["wanted", lock], ["installed", installedLock]]) {
      assert.equal(candidate.packages[`${name}@${version}`]?.resolution?.integrity, approved.integrity,
        `${label}: unexpected peer-runtime archive integrity for ${name}`);
    }
    runtimePatches.push(`${name}@${version}`);
  }
  verifyAuditSettings(manifest);
  verifyAuditSettings(workspace);
  for (const key of [
    "audit.ignore",
    "auditConfig.ignoreCves",
    "auditConfig.ignoreGhsas",
    "auditConfig.ignoreAdvisories",
    "allowUnusedPatches",
  ]) {
    assert(
      emptySetting(effectiveSetting(key)),
      `Effective pnpm setting suppresses checks: ${key}`,
    );
  }
  const metroRequire = createRequire(
    cliRequire.resolve("@expo/metro/package.json"),
  );
  const fileMapRequire = createRequire(
    metroRequire.resolve("metro-file-map/package.json"),
  );
  const micromatchRequire = createRequire(
    fileMapRequire.resolve("micromatch/package.json"),
  );
  const signingRequire = createRequire(
    cliRequire.resolve("@expo/code-signing-certificates/package.json"),
  );
  const configRequire = createRequire(expoRequire.resolve("@expo/config/package.json"));
  const fingerprintRequire = createRequire(expoRequire.resolve("@expo/fingerprint/package.json"));
  const globRequire = createRequire(cliRequire.resolve("glob/package.json"));
  const resolved = {
    "expo-media-library@58.0.12": [rootRequire.resolve("expo-media-library/package.json")],
    "braces@3.0.3": [micromatchRequire.resolve("braces/package.json")],
  };
  // This is an explicitly reviewed paired major migration, not a claim that
  // v14/v11 satisfy the parents' original v13/v10 semver contracts. Checking
  // every actual consumer prevents leaving legacy glob13 with minimatch11.
  const migration = metadata.reviewedGlobMigration;
  const migrationPins = {
    "glob@^13.0.0": "14.0.3",
    "@expo/fingerprint@0.21.6>minimatch@^10.2.2": "11.0.3",
    "glob@14.0.3>minimatch@^11.0.2": "11.0.3",
  };
  assert.deepEqual(migration?.overrides, migrationPins, "Missing reviewed paired migration pins");
  for (const [selector, version] of Object.entries(migrationPins)) {
    assert.equal(workspace.overrides?.[selector], version, `Missing exact migration pin ${selector}`);
  }
  const globConsumers = [cliRequire, configRequire, fingerprintRequire,
    ...[expoRequire, cliRequire].map(r => createRequire(r.resolve("@expo/config-plugins/package.json"))),
    ...[expoRequire, cliRequire].map(r => createRequire(r.resolve("@expo/metro-config/package.json")))];
  const consumerContracts = globConsumers.map(r => {
    const p = JSON.parse(readFileSync(r.resolve("./package.json"), "utf8"));
    return { name: p.name, version: p.version, globRange: p.dependencies.glob };
  });
  const byConsumer = (a, b) => `${a.name}@${a.version}`.localeCompare(`${b.name}@${b.version}`);
  assert.deepEqual(consumerContracts.sort(byConsumer), [...migration.consumers].sort(byConsumer),
    "The reviewed consumers/ranges changed; repeat compatibility review");
  assert(consumerContracts.every(p => p.globRange === "^13.0.0"), "Unexpected original glob range");
  assert.equal(JSON.parse(readFileSync(fingerprintRequire.resolve("./package.json"), "utf8")).dependencies.minimatch,
    "^10.2.2", "The reviewed fingerprint minimatch contract changed");
  assert.equal(JSON.parse(readFileSync(globRequire.resolve("./package.json"), "utf8")).dependencies.minimatch,
    "^11.0.2", "The upstream glob14 minimatch contract changed");
  const migrationResults = [];
  for (const [spec, contexts] of [
    ["glob@14.0.3", globConsumers],
    ["minimatch@11.0.3", [globRequire, fingerprintRequire]],
  ]) {
    const approved = metadata.upstreamReplacements?.[spec];
    assert(approved && Object.keys(approved.files ?? {}).length > 0, `Missing upstream source hashes ${spec}`);
    const name = spec.slice(0, spec.lastIndexOf("@"));
    const retired = name === "glob" ? "glob@13.0.6" : "minimatch@10.2.6";
    assert(!workspace.patchedDependencies?.[retired] && !metadata.patches?.[retired],
      `Retired backport ${retired} is still active`);
    assert.equal(sha256(read(approved.retiredPatchPath).replaceAll("\r\n", "\n")), approved.retiredPatchSha256,
      `Retired historical patch changed: ${retired}`);
    for (const [label, candidate] of [["wanted", lock], ["installed", installedLock]]) {
      verifyUpstreamLock(candidate, spec, approved.integrity, label);
    }
    const paths = contexts.map(r => verifyInstalled(r.resolve(`${name}/package.json`), spec, approved.files));
    assert.equal(new Set(paths).size, 1, `Consumers resolve different reviewed ${name} copies`);
    migrationResults.push({ package: spec, resolvedPaths: [...new Set(paths)] });
  }
  const minimatchRequire = createRequire(globRequire.resolve("minimatch/package.json"));
  for (const [name, context] of [["path-scurry", globRequire], ["@isaacs/nonrecursive-glob-match", minimatchRequire]]) {
    const approved = migration.newDependencies?.[name];
    assert(approved && Object.keys(approved.files ?? {}).length > 0, `Missing new dependency review ${name}`);
    const spec = `${name}@${approved.version}`;
    for (const [label, candidate] of [["wanted", lock], ["installed", installedLock]]) {
      verifyUpstreamLock(candidate, spec, approved.integrity, label);
    }
    migrationResults.push({ package: spec, resolvedPaths: [verifyInstalled(context.resolve(`${name}/package.json`), spec, approved.files)] });
  }
  const approvedForge = metadata.upstreamReplacements?.[upstreamForge];
  assert(approvedForge && typeof approvedForge.integrity === "string",
    `Missing reviewed upstream metadata for ${upstreamForge}`);
  assert.equal(workspace.overrides?.["node-forge@^1.4.0"], "1.4.2",
    "The reviewed compatible forge version must remain pinned");
  assert(!workspace.patchedDependencies?.["node-forge@1.4.0"],
    "The superseded forge backport must not be applied to the upstream release");
  assert(Object.keys(approvedForge.files ?? {}).length > 0,
    "Missing reviewed upstream forge source hashes");
  verifyUpstreamLock(lock, upstreamForge, approvedForge.integrity, "wanted lockfile");
  verifyUpstreamLock(installedLock, upstreamForge, approvedForge.integrity, "installed lockfile");
  const forgePackages = [cliRequire, signingRequire].map((require) => {
    const parent = JSON.parse(readFileSync(require.resolve("./package.json"), "utf8"));
    assert(cliRequire("semver").satisfies("1.4.2", parent.dependencies["node-forge"]),
      `The reviewed forge release is outside ${parent.name}'s dependency range`);
    return verifyInstalled(require.resolve("node-forge/package.json"), upstreamForge, approvedForge.files);
  });
  assert.equal(forgePackages[0], forgePackages[1],
    "Expo CLI and code-signing helpers must resolve the same reviewed forge");
  const results = [];
  for (const [spec, patchPath] of Object.entries(specs)) {
    assert.equal(
      workspace.patchedDependencies?.[spec],
      patchPath,
      `Missing exact workspace patch for ${spec}`,
    );
    const approved = metadata.patches?.[spec];
    assert(
      approved && isHash(approved.patchSha256),
      `Missing approved patch SHA-256 for ${spec}`,
    );
    const text = read(patchPath).replaceAll("\r\n", "\n");
    const hash = sha256(text);
    assert.equal(
      hash,
      approved.patchSha256,
      `Patch file differs from the approved ${spec} backport`,
    );
    assert.deepEqual(
      Object.keys(approved.files ?? {}).sort(),
      changedFiles(text),
      `Every modified ${spec} source needs an approved hash`,
    );
    verifyLock(lock, spec, hash, patchPath, "wanted lockfile");
    verifyLock(installedLock, spec, hash, patchPath, "installed lockfile");
    const paths = [
      ...new Set(
        resolved[spec].map((file) =>
          verifyInstalled(file, spec, approved.files),
        ),
      ),
    ];
    results.push({
      package: spec,
      patch: patchPath,
      patchSha256: hash,
      modifiedFiles: Object.keys(approved.files),
      resolvedPaths: paths,
    });
  }
  console.log(
    JSON.stringify(
      {
        status: "PASS",
        verification: "approved patch/upstream source integrity and downstream resolution",
        packages: results,
        tooling,
        runtimePatches,
        upstreamReplacements: [{ package: upstreamForge, resolvedPaths: [...new Set(forgePackages)] }, ...migrationResults],
      },
      null,
      2,
    ),
  );
  console.log(
    "Run the behavioural regressions and unfiltered pnpm audit --json separately; remaining version advisories are not suppressed.",
  );
}

try {
  main();
} catch (error) {
  console.error(`Security patch verification FAILED: ${error.message}`);
  process.exitCode = 1;
}
