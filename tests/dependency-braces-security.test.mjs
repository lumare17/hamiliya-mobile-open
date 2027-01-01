import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const projectRequire = createRequire(resolve(process.cwd(), "package.json"));
const expoRequire = createRequire(projectRequire.resolve("expo/package.json"));
const cliRequire = createRequire(expoRequire.resolve("@expo/cli/package.json"));
const expoMetroRequire = createRequire(
  cliRequire.resolve("@expo/metro/package.json"),
);
const fileMapRequire = createRequire(
  expoMetroRequire.resolve("metro-file-map/package.json"),
);
const micromatchRequire = createRequire(fileMapRequire.resolve("micromatch"));
const b = micromatchRequire("braces");

test("ordinary compile, expand, ranges and existing rangeLimit stay compatible", () => {
  assert.equal(
    b.compile("src/{one,two}/index.{js,ts}"),
    "src/(one|two)/index.(js|ts)",
  );
  assert.deepEqual(b.expand("{a,b}{1..3}"), [
    "a1",
    "a2",
    "a3",
    "b1",
    "b2",
    "b3",
  ]);
  assert.deepEqual(b.expand("{01..03}"), ["01", "02", "03"]);
  assert.throws(() => b.expand("{1..4}", { rangeLimit: 3 }), {
    name: "RangeError",
    message: /range limit/,
  });
  assert.deepEqual(b.expand("{a,a,}", { nodupes: true, noempty: true }), ["a"]);
});

test("escaped, quoted and unbalanced strings retain original behavior", () => {
  assert.equal(b.stringify("\\{a,b\\}", { keepEscaping: true }), "\\{a,b\\}");
  assert.equal(b.stringify('"{a,b}"'), "{a,b}");
  assert.equal(b.stringify("{a,b"), "{a,b");
  assert.equal(b.stringify("(a,b"), "(a,b");
  assert.equal(b.stringify('"' + "{".repeat(4500) + '"'), "{".repeat(4500));
  assert.equal(
    b.stringify("[" + "{".repeat(4500) + "]"),
    "[" + "{".repeat(4500) + "]",
  );
});

test("parser allows full AST depth128 and rejects one further nested group", () => {
  for (const [open, close] of [
    ["{", "}"],
    ["(", ")"],
  ]) {
    const allowed = open.repeat(127) + "x" + close.repeat(127);
    assert.equal(b.stringify(allowed), allowed);
    assert.throws(() => b.parse(open.repeat(128) + "x" + close.repeat(128)), {
      name: "SyntaxError",
      message: /local safety limit/,
    });
  }
});

test("all string entry points reject deep braces and parentheses before recursive walks", () => {
  for (const [open, close] of [
    ["{", "}"],
    ["(", ")"],
  ]) {
    const input = open.repeat(4500) + "a,b" + close.repeat(4500);
    for (const operation of [
      b,
      b.create,
      b.parse,
      b.compile,
      b.expand,
      b.stringify,
    ]) {
      assert.throws(() => operation(input), {
        name: "SyntaxError",
        message: /local safety limit/,
      });
    }
  }
});

test("direct deep AST and cyclic nodes reject without RangeError", () => {
  for (const operation of [b.compile, b.expand, b.stringify]) {
    let ast = { type: "text", value: "x" };
    for (let i = 0; i < 10000; i++) ast = { type: "root", nodes: [ast] };
    assert.throws(() => operation(ast), {
      name: "SyntaxError",
      message: /local safety limit/,
    });
    const cyclic = { type: "root", nodes: [] };
    cyclic.nodes.push(cyclic);
    assert.throws(() => operation(cyclic), {
      name: "SyntaxError",
      message: /Cyclic AST/,
    });
  }
});

test("ordinary parent/prev back references remain accepted and unmodified by the guard", () => {
  const ast = b.parse("a/{b,c}/d");
  const child = ast.nodes.find((node) => node.type === "brace");
  const parent = child.parent;
  const previous = child.prev;
  assert.equal(b.compile(ast), "a/(b|c)/d");
  assert.equal(child.parent, parent);
  assert.equal(child.prev, previous);
  assert.equal(b.stringify(ast), "a/{b,c}/d");
});

test("existing maxLength is still enforced independently", () => {
  assert.throws(() => b.parse("abc", { maxLength: 2 }), {
    name: "SyntaxError",
    message: /max characters/,
  });
  assert.throws(() => b.parse("a".repeat(10001)), {
    name: "SyntaxError",
    message: /max characters/,
  });
});
