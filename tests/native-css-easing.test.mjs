import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(resolve(root, "package.json"));
const ts = require("typescript");
const sourceRoot = resolve(dirname(require.resolve("react-native-reanimated/package.json")), "src");
const cache = new Map();
const context = vm.createContext({});
const outsideScope = () => { throw new Error("Unexpected helper outside the timing-function test scope"); };
// The real native normalizer/factory/guards are executed. Only unrelated common
// helpers are stubbed, and every stub throws if accidentally invoked.
const common = { isNumber: outsideScope, isPercentage: outsideScope,
  splitByComma: outsideScope, splitByWhitespace: outsideScope, kebabizeCamelCase: outsideScope,
  maybeAddSuffix: outsideScope, logger: { warn: outsideScope } };
function load(stem) {
  if (stem === resolve(sourceRoot, "common")) return common;
  if (stem === resolve(sourceRoot, "css/utils")) return {
    ...load(resolve(sourceRoot, "css/utils/guards")),
    ...load(resolve(sourceRoot, "css/utils/parsers")),
  };
  const filename = [`${stem}.ts`, resolve(stem, "index.ts")].find(existsSync);
  assert.ok(filename?.startsWith(sourceRoot), `Expected installed Reanimated TS module: ${stem}`);
  if (cache.has(filename)) return cache.get(filename).exports;
  const module = { exports: {} }; cache.set(filename, module);
  const js = ts.transpileModule(readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const localRequire = (id) => {
    assert.ok(id.startsWith("."), `Unexpected external import ${id}`);
    return load(resolve(dirname(filename), id));
  };
  new vm.Script(`(function(exports,require,module){${js}\n})`, { filename })
    .runInContext(context)(module.exports, localRequire, module);
  return module.exports;
}
const { cubicBezier } = load(resolve(sourceRoot, "css/easing"));
const { normalizeTimingFunction } = load(resolve(sourceRoot, "css/native/normalization/common/settings"));
const { parseTimingFunction } = load(resolve(sourceRoot, "css/web/utils"));
const pressCurve = [0.23, 1, 0.32, 1];
const launchCurve = [0.77, 0, 0.175, 1];
for (const curve of [pressCurve, launchCurve]) {
  test(`native normalizer rejects the former CSS string ${curve.join(",")}`, () => {
    assert.throws(() => normalizeTimingFunction(`cubic-bezier(${curve.join(", ")})`), /Invalid predefined timing function/);
  });
  test(`installed factory preserves all curve coordinates ${curve.join(",")}`, () => {
    const result = normalizeTimingFunction(cubicBezier(...curve));
    assert.equal(result.name, "cubicBezier");
    assert.deepEqual([result.x1, result.y1, result.x2, result.y2], curve);
  });
  test(`installed web converter retains valid CSS for ${curve.join(",")}`, () => {
    assert.equal(parseTimingFunction(cubicBezier(...curve)), `cubic-bezier(${curve.join(", ")})`);
  });
}

// Read only timing-property expressions from real components, not a mocked
// React tree. Literal and factory/constant expressions are the supported scope.
function componentTimingValues(relative) {
  const file = ts.createSourceFile(relative, readFileSync(resolve(root, relative), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const constants = new Map(); const properties = []; let factoryName;
  function visit(node) {
    if (ts.isImportDeclaration(node) && node.moduleSpecifier.text === "react-native-reanimated") {
      for (const specifier of node.importClause?.namedBindings?.elements ?? [])
        if ((specifier.propertyName?.text ?? specifier.name.text) === "cubicBezier") factoryName = specifier.name.text;
    }
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) constants.set(node.name.text, node.initializer);
    if (ts.isPropertyAssignment(node) && ["animationTimingFunction", "transitionTimingFunction"].includes(node.name.getText(file))) properties.push(node.initializer);
    ts.forEachChild(node, visit);
  }
  visit(file);
  function evaluate(node) {
    if (ts.isNumericLiteral(node)) return Number(node.text);
    if (ts.isStringLiteral(node)) return node.text;
    if (ts.isParenthesizedExpression(node)) return evaluate(node.expression);
    if (ts.isIdentifier(node) && constants.has(node.text)) return evaluate(constants.get(node.text));
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === factoryName) return cubicBezier(...node.arguments.map(evaluate));
    assert.fail(`Unsupported timing expression in ${relative}: ${node.getText(file)}`);
  }
  return properties.map(evaluate);
}
for (const [file, count, curve] of [
  ["src/ui/components.tsx", 1, pressCurve],
  ["src/ui/NeuroTabButton.tsx", 2, pressCurve],
  ["src/ui/AccessPlanGroup.tsx", 1, pressCurve],
  ["src/ui/LaunchScreen.tsx", 1, launchCurve],
]) test(`${file} gives the native normalizer valid timing objects`, () => {
  const values = componentTimingValues(file); assert.equal(values.length, count);
  for (const value of values) {
    assert.equal(typeof value, "object");
    const result = normalizeTimingFunction(value);
    assert.equal(result.name, "cubicBezier");
    assert.deepEqual([result.x1, result.y1, result.x2, result.y2], curve);
  }
});
