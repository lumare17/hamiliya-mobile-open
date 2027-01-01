type StreamingResponse = Pick<Response, "body" | "headers">;

function aborted() {
  return Object.assign(new Error("Response reading aborted"), {
    name: "AbortError",
  });
}

/** Bound bytes while reading; never fall back to a fully buffered response API. */
export async function readResponseBytes(
  response: StreamingResponse,
  maximumBytes: number,
  signal?: AbortSignal,
): Promise<Uint8Array<ArrayBuffer>> {
  if (!Number.isSafeInteger(maximumBytes) || maximumBytes < 0)
    throw new RangeError("Invalid response byte limit");
  if (!response.body || typeof response.body.getReader !== "function")
    throw new Error("Streaming response body unavailable");

  const reader = response.body.getReader();
  const cancel = (reason: unknown) => {
    // Cancellation must not replace the original size, abort or stream error.
    void reader.cancel(reason).catch(() => {});
  };
  const onAbort = () => cancel(aborted());
  signal?.addEventListener("abort", onAbort, { once: true });
  try {
    if (signal?.aborted) throw aborted();
    const length = response.headers.get("content-length");
    if (length !== null) {
      if (!/^\d+$/.test(length) || !Number.isSafeInteger(Number(length)))
        throw new Error("Invalid response Content-Length");
      if (Number(length) > maximumBytes)
        throw new RangeError("Response exceeds byte limit");
    }

    // Grow one bounded buffer rather than retaining one object per tiny chunk.
    let bytes = new Uint8Array(Math.min(maximumBytes, 64 * 1024));
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (signal?.aborted) throw aborted();
      if (done) break;
      if (!(value instanceof Uint8Array))
        throw new TypeError("Response stream must contain byte chunks");
      if (value.byteLength > maximumBytes - size)
        throw new RangeError("Response exceeds byte limit");
      const nextSize = size + value.byteLength;
      if (nextSize > bytes.byteLength) {
        const grown = new Uint8Array(
          Math.min(maximumBytes, Math.max(nextSize, bytes.byteLength * 2)),
        );
        grown.set(bytes);
        bytes = grown;
      }
      bytes.set(value, size);
      size = nextSize;
    }
    return size === bytes.byteLength ? bytes : bytes.slice(0, size);
  } catch (error) {
    cancel(error);
    throw error;
  } finally {
    signal?.removeEventListener("abort", onAbort);
    reader.releaseLock();
  }
}
