import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { test } from "node:test";

// Exercise the saved deployable Worker, not a replacement HTTP implementation.
// No requests leave this process. These are public-feed boundary tests, not
// authenticated user-isolation tests for the future account/course services.
const channel = "UCQPgIwJr1F-8Ky0J69z1qzQ";
const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${channel}`;
const rss = `<feed><yt:channelId>${channel}</yt:channelId><entry>
  <yt:channelId>${channel}</yt:channelId><yt:videoId>qYKFHlxgG3o</yt:videoId>
  <title>Public test video</title><published>2026-10-15T11:14:24Z</published>
  <updated>2026-10-18T21:47:09Z</updated></entry></feed>`;
const source = readFileSync(
  new URL("../server/public-video-feed.mjs", import.meta.url),
  "utf8",
);

function worker({ offline = false, upstream } = {}) {
  const requests = [];
  const context = {
    URL, Response, AbortController, TextDecoder, Uint8Array, setTimeout, clearTimeout,
    fetch: async (url, options) => {
      requests.push({ url: String(url), options });
      if (offline) throw new Error("Synthetic upstream outage");
      if (upstream) return upstream();
      return new Response(rss, { headers: { "content-type": "application/atom+xml" } });
    },
  };
  // Only adapt the module export syntax for an isolated VM context.
  vm.runInNewContext(
    source.replace(/^export (const|function) /gm, "$1 ")
      .replace("export default ", "globalThis.handler = "),
    context,
    { filename: "server/public-video-feed.mjs", timeout: 1000 },
  );
  return {
    requests,
    fetch: (path, options) => context.handler.fetch(
      new Request(`https://public-feed.example.test${path}`, options),
    ),
  };
}

test("both feed routes expose only public video metadata", async () => {
  const service = worker();
  const first = await service.fetch("/youtube");
  const data = await first.json();
  assert.equal(first.status, 200);
  assert.equal(data.channelId, channel);
  assert.equal(data.live, true);
  assert.deepEqual(Object.keys(data).sort(), [
    "channelId", "channelTitle", "feedUrl", "live", "schemaVersion", "source", "syncedAt", "videos",
  ]);
  assert.deepEqual(Object.keys(data.videos[0]).sort(), [
    "channel", "duration", "fullTitle", "id", "poster", "publishedAt", "source", "title", "updatedAt", "url",
  ]);
  assert.deepEqual(await (await service.fetch("/")).json(), data);
});

test("query/body/header identity changes cannot select another user's objects", async () => {
  const service = worker();
  const baseline = await (await service.fetch("/youtube")).json();
  const requests = [
    ["/youtube?userId=test-user-a&chatId=chat-a&courseId=course-a", {}],
    ["/youtube?userId=test-user-b&chatId=chat-b&courseId=course-b", {}],
    ["/youtube?userId=a&userId=b&ownerId=b&tenantId=b", {}],
    ["/youtube?url=https%3A%2F%2Fnot-used.invalid%2Fprivate&channel_id=another", {}],
    ["/youtube", { headers: { "x-user-id": "test-user-b", "x-tenant-id": "test-tenant", "authorization": "Bearer synthetic-fixture", "cookie": "synthetic-session=fixture" } }],
  ];
  for (const [path, options] of requests) {
    const response = await service.fetch(path, options);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), baseline);
    // Also exercise a cold upstream request: a warm public cache alone must not
    // conceal accidental use or forwarding of the request's IDs/credentials.
    const cold = worker();
    const coldResponse = await cold.fetch(path, options);
    assert.equal(coldResponse.status, 200);
    const coldData = await coldResponse.json();
    assert.deepEqual({ ...coldData, syncedAt: baseline.syncedAt }, baseline);
    assert.deepEqual(cold.requests.map((entry) => entry.url), [feedUrl]);
    assert.deepEqual(Object.keys(cold.requests[0].options.headers), ["accept"]);
  }
  const body = await service.fetch("/youtube", {
    method: "POST", body: JSON.stringify({ userId: "test-user-b", id: "private-object" }),
    headers: { "content-type": "application/json" },
  });
  assert.equal(body.status, 405);
  assert.deepEqual(service.requests.map((entry) => entry.url), [feedUrl]);
});

test("account and object-shaped paths have no handler and cause no upstream fetch", async () => {
  const service = worker();
  for (const path of [
    "/users/test-user-b", "/api/profile/test-user-b", "/chats/chat-b",
    "/courses/course-b/progress", "/purchases/order-b", "/media/private-track",
    "/youtube/other-object", "/youtube%2Fprivate", "/YOUTUBE",
  ]) {
    const response = await service.fetch(path);
    assert.equal(response.status, 404, path);
  }
  assert.equal(service.requests.length, 0);
});

test("both public paths reject all implemented state-changing HTTP methods", async () => {
  const service = worker();
  for (const path of ["/", "/youtube"]) {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      const response = await service.fetch(path, { method, body: "id=test-object" });
      assert.equal(response.status, 405, `${method} ${path}`);
    }
    const options = await service.fetch(path, { method: "OPTIONS" });
    assert.equal(options.status, 200);
    assert.equal(await options.text(), "");
    assert.equal(options.headers.get("access-control-allow-methods"), "GET, HEAD, OPTIONS");
    assert.equal(options.headers.get("access-control-allow-credentials"), null);
  }
  assert.equal(service.requests.length, 0);
});

test("HEAD has no body or session cookie; upstream target is fixed with no visitor headers", async () => {
  const service = worker();
  const response = await service.fetch("/youtube", {
    method: "HEAD", headers: { "x-user-id": "synthetic-user" },
  });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "");
  assert.equal(response.headers.get("set-cookie"), null);
  assert.match(response.headers.get("cache-control"), /^public,/);
  assert.equal(service.requests.length, 1);
  assert.equal(service.requests[0].url, feedUrl);
  assert.equal(service.requests[0].options.redirect, "manual");
  assert.deepEqual(Object.keys(service.requests[0].options.headers), ["accept"]);
});

test("upstream failure keeps a public archive, without enabling private resource paths", async () => {
  const service = worker({ offline: true });
  const response = await service.fetch("/youtube?userId=synthetic-user");
  const data = await response.json();
  assert.equal(response.status, 200);
  assert.equal(data.live, false);
  assert.equal(data.channelId, channel);
  assert.ok(data.videos.length > 0);
  assert.equal(data.refreshFailure, "network");
  assert.equal(Object.hasOwn(data, "failureDetail"), false);
  assert.equal(JSON.stringify(data).includes("Synthetic upstream outage"), false);
  assert.equal((await service.fetch("/users/synthetic-user")).status, 404);
  assert.ok(service.requests.every((entry) => entry.url === feedUrl));
});

test("oversized public RSS is cancelled before full buffering, with a safe archive response", async () => {
  for (const declared of [undefined, "1000001"]) {
    let pulls = 0;
    let cancelled = 0;
    const service = worker({ upstream: () => new Response(new ReadableStream({
      pull(controller) { pulls++; controller.enqueue(new Uint8Array(600000)); },
      cancel() { cancelled++; },
    }, { highWaterMark: 0 }), {
      headers: declared ? { "content-length": declared } : {},
    }) });
    const response = await service.fetch("/youtube");
    const data = await response.json();
    assert.equal(response.status, 200);
    assert.equal(data.live, false);
    assert.equal(data.refreshFailure, "parse");
    assert.equal(Object.hasOwn(data, "failureDetail"), false);
    assert.equal(pulls, declared ? 0 : 2);
    assert.equal(cancelled, 1);
    assert.equal(data.channelId, channel);
  }
});
