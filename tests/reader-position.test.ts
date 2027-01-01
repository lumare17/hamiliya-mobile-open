import assert from "node:assert/strict";
import test from "node:test";
import {
  parseReaderPosition,
  initialReaderPosition,
} from "../src/domain/reader-position.ts";

test("reader restores a valid position and settings for this edition", () => {
  const position = { page: 12, bookmark: 3, size: 24, night: true, zoom: 1.5 };
  assert.deepEqual(parseReaderPosition(JSON.stringify(position), 15), position);
  assert.deepEqual(parseReaderPosition(null, 15), initialReaderPosition);
});

test("reader rejects corrupt or incompatible saved data before it can be overwritten", () => {
  for (const raw of [
    "{broken",
    "null",
    "[]",
    "{}",
    '{"page":15}',
    '{"page":-1}',
    '{"page":0,"bookmark":15}',
    '{"page":0,"bookmark":-1}',
    '{"page":0,"size":29}',
    '{"page":0,"night":"false"}',
    '{"page":0,"zoom":1.1}',
  ]) {
    assert.throws(() => parseReaderPosition(raw, 15));
  }
  assert.throws(() => parseReaderPosition(null, 0));
});

test("reader accepts stored positions without newer preference fields", () => {
  assert.deepEqual(parseReaderPosition('{"page":1,"bookmark":0}', 15), {
    ...initialReaderPosition,
    page: 1,
    bookmark: 0,
  });
});
