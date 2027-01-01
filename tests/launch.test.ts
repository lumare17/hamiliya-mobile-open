import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {
  LAUNCH_DURATION_MS,
  remainingLaunchTime,
  resolveLaunchStart,
} from "../src/domain/launch.ts";

describe("one cold-start window", () => {
  it("totals 2200ms from the first HTML display instead of restarting at JS mount", () => {
    assert.equal(LAUNCH_DURATION_MS, 2200);
    const firstHTML = 100;
    const jsMount = 900;
    const startedAt = resolveLaunchStart(firstHTML, jsMount);
    assert.equal(startedAt, firstHTML);
    assert.equal(remainingLaunchTime(startedAt, jsMount), 1400);
    assert.equal(remainingLaunchTime(startedAt, 2299), 1);
    assert.equal(remainingLaunchTime(startedAt, 2299.9), 1);
    assert.equal(remainingLaunchTime(startedAt, 2300), 0);
  });

  it("adds no second waiting window when JS or fonts were slower than 2200ms", () => {
    assert.equal(remainingLaunchTime(100, 5100), 0);
    assert.equal(resolveLaunchStart(100, 5100), 100);
  });

  it("uses the first native layout clock when no shared HTML clock exists", () => {
    assert.equal(resolveLaunchStart(undefined, 350), 350);
    assert.equal(remainingLaunchTime(350, 350), 2200);
  });

  it("rejects invalid shared clocks and never schedules a negative timeout", () => {
    for (const previous of [NaN, Infinity, -1, 901])
      assert.equal(resolveLaunchStart(previous, 900), 900);
    assert.equal(remainingLaunchTime(100, 10000), 0);
  });
});

describe("HTML watchdog timestamp", () => {
  const source = fs.readFileSync(
    new URL("../public/launch-watchdog.js", import.meta.url),
    "utf8",
  );
  function start(previous?: number, firstPaint?: number) {
    const handlers: (() => void)[] = [];
    const state: {
      __hamiliyaLaunchStartedAt?: number;
      setTimeout: () => void;
    } = {
      __hamiliyaLaunchStartedAt: previous,
      setTimeout: () => {},
    };
    vm.runInNewContext(source, {
      window: state,
      performance: {
        now: () => 900,
        getEntriesByName: () =>
          firstPaint === undefined ? [] : [{ startTime: firstPaint }],
      },
      document: {
        readyState: "loading",
        getElementById: () => null,
        addEventListener: (_event: string, handler: () => void) =>
          handlers.push(handler),
      },
    });
    return state.__hamiliyaLaunchStartedAt;
  }

  it("preserves a React fallback when the watchdog arrives later", () => {
    assert.equal(start(250, 100), 250);
  });

  it("uses an observed first paint when HTML was visible while the script loaded", () => {
    assert.equal(start(undefined, 100), 100);
  });

  it("records its own monotonic timestamp before React when paint timing is unavailable", () => {
    assert.equal(start(), 900);
  });
});
