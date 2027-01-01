import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readResponseBytes } from "../src/network/read-response.ts";

function source(chunks: unknown[], contentLength?: string) {
  let pulls = 0;
  const cancellations: unknown[] = [];
  const body = new ReadableStream<Uint8Array<ArrayBuffer>>({
    pull(controller) {
      const index = pulls++;
      // Invalid-input cases intentionally inject a non-byte chunk at this seam.
      if (index < chunks.length) controller.enqueue(chunks[index] as Uint8Array<ArrayBuffer>);
      else controller.close();
    },
    cancel(reason) { cancellations.push(reason); },
  }, { highWaterMark: 0 });
  return {
    response: {
      body,
      headers: new Headers(contentLength === undefined ? {} : { "content-length": contentLength }),
    },
    pulls: () => pulls,
    cancellations,
  };
}

describe("bounded streaming response reading", () => {
  it("joins byte chunks up to the exact limit without buffering APIs", async () => {
    const input = new TextEncoder().encode("Хамилия");
    const stream = source([input.subarray(0, 3), input.subarray(3)], String(input.byteLength));
    assert.deepEqual(await readResponseBytes(stream.response, input.byteLength), input);
    assert.equal(stream.cancellations.length, 0);
    assert.equal(stream.response.body.locked, false);
  });

  it("caps bytes rather than UTF-16 text length, including absent or understated Content-Length", async () => {
    for (const header of [undefined, "1"]) {
      const stream = source([new TextEncoder().encode("яя")], header);
      await assert.rejects(readResponseBytes(stream.response, 3), /exceeds byte limit/);
      assert.equal(stream.cancellations.length, 1);
      assert.equal(stream.response.body.locked, false);
    }
  });

  it("stops at an oversized chunk without consuming the remaining stream", async () => {
    const stream = source([new Uint8Array([1, 2]), new Uint8Array([3, 4]), new Uint8Array([5])]);
    await assert.rejects(readResponseBytes(stream.response, 3), /exceeds byte limit/);
    assert.equal(stream.pulls(), 2);
    assert.equal(stream.cancellations.length, 1);
  });

  it("rejects an oversized Content-Length before the first read and cancels the body", async () => {
    const stream = source([new Uint8Array([1])], "1000001");
    await assert.rejects(readResponseBytes(stream.response, 1_000_000), /exceeds byte limit/);
    assert.equal(stream.pulls(), 0);
    assert.equal(stream.cancellations.length, 1);
  });

  it("rejects malformed or unsafe Content-Length before reading", async () => {
    for (const header of ["-1", "NaN", "1.5", "1e3", "9007199254740992"]) {
      const stream = source([new Uint8Array([1])], header);
      await assert.rejects(readResponseBytes(stream.response, 3), /Invalid response Content-Length/);
      assert.equal(stream.pulls(), 0);
      assert.equal(stream.cancellations.length, 1);
    }
  });

  it("fails closed if a streaming body is unavailable", async () => {
    const response = {
      body: null,
      headers: new Headers(),
      text() { throw Error("Must not buffer text"); },
      arrayBuffer() { throw Error("Must not buffer bytes"); },
    };
    await assert.rejects(readResponseBytes(response, 3), /Streaming response body unavailable/);
  });

  it("rejects invalid chunks and cancels unread data", async () => {
    for (const chunk of ["bytes", new ArrayBuffer(2), new DataView(new ArrayBuffer(2)), null]) {
      const stream = source([chunk, new Uint8Array([1])]);
      await assert.rejects(readResponseBytes(stream.response, 3), /must contain byte chunks/);
      assert.equal(stream.pulls(), 1);
      assert.equal(stream.cancellations.length, 1);
    }
  });

  it("propagates stream read failures without returning partial bytes", async () => {
    const failure = Error("Synthetic stream failure");
    let reads = 0;
    const body = new ReadableStream<Uint8Array<ArrayBuffer>>({
      pull(controller) {
        if (reads++ === 0) controller.enqueue(new Uint8Array([1]));
        else controller.error(failure);
      },
    }, { highWaterMark: 0 });
    await assert.rejects(readResponseBytes({ body, headers: new Headers() }, 3), error => error === failure);
    assert.equal(body.locked, false);
  });

  it("cancels an already-aborted response without reading", async () => {
    const controller = new AbortController();
    controller.abort();
    const stream = source([new Uint8Array([1])]);
    await assert.rejects(readResponseBytes(stream.response, 3, controller.signal), { name: "AbortError" });
    assert.equal(stream.pulls(), 0);
    assert.equal(stream.cancellations.length, 1);
  });

  it("cancels a pending read immediately when its signal aborts", async () => {
    const controller = new AbortController();
    let reading!: () => void;
    const started = new Promise<void>(resolve => { reading = resolve; });
    let cancelled = 0;
    const body = new ReadableStream<Uint8Array<ArrayBuffer>>({
      pull() { reading(); },
      cancel() { cancelled++; },
    }, { highWaterMark: 0 });
    const result = readResponseBytes({ body, headers: new Headers() }, 3, controller.signal);
    await started;
    controller.abort();
    await assert.rejects(result, { name: "AbortError" });
    assert.equal(cancelled, 1);
    assert.equal(body.locked, false);
  });

  it("preserves the original rejection when stream cancellation also fails", async () => {
    const body = new ReadableStream<Uint8Array<ArrayBuffer>>({
      pull(controller) { controller.enqueue(new Uint8Array([1, 2])); },
      cancel() { return Promise.reject(Error("Synthetic cancel failure")); },
    }, { highWaterMark: 0 });
    await assert.rejects(readResponseBytes({ body, headers: new Headers() }, 1), /exceeds byte limit/);
    assert.equal(body.locked, false);
  });

  it("grows a bounded buffer without retaining an object for every tiny chunk", async () => {
    const stream = source(Array.from({ length: 70 }, () => new Uint8Array(1024).fill(7)));
    const bytes = await readResponseBytes(stream.response, 70 * 1024);
    assert.equal(bytes.byteLength, 70 * 1024);
    assert.ok(bytes.every(byte => byte === 7));
  });

  it("handles empty streams and zero limits without accepting bytes", async () => {
    assert.deepEqual(await readResponseBytes(source([]).response, 0), new Uint8Array());
    await assert.rejects(readResponseBytes(source([new Uint8Array([1])]).response, 0), /exceeds byte limit/);
  });
});
