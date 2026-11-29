// Speed settings: gzip and browser caching of beach data.
process.env.WEATHER_MIRROR_URL = "off";
process.env.WEATHER_CACHE_FILE = "off";

const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { createApp } = require("../src/app");
const { createFakeFetch } = require("./helpers/fakeUpstream");

const realFetch = global.fetch;
let server;
let port;

test.before(() => {
  global.fetch = createFakeFetch({});
  server = createApp({ allowedOrigins: [], isProduction: false, rateLimits: false }).listen(0);
  port = server.address().port;
});

test.after(() => {
  global.fetch = realFetch;
  server.close();
  require("../src/services/weatherService").stop();
  require("../src/services/alertsService").stop();
});

// node's fetch always decompresses, so use plain http to see the raw response.
function rawGet(path, headers = {}) {
  return new Promise((resolve, reject) => {
    http
      .get({ port, path, headers }, (res) => {
        let size = 0;
        res.on("data", (c) => (size += c.length));
        res.on("end", () => resolve({ res, size }));
      })
      .on("error", reject);
  });
}

test("beach list is gzipped for browsers that ask for it", async () => {
  const plain = await rawGet("/api/beaches");
  const gz = await rawGet("/api/beaches", { "Accept-Encoding": "gzip" });
  assert.equal(gz.res.headers["content-encoding"], "gzip");
  assert.ok(gz.size < plain.size / 3, `gzip ${gz.size} B vs plain ${plain.size} B`);
});

test("beach responses may be reused by the browser for a minute", async () => {
  for (const path of ["/api/beaches", "/api/beaches/lido-key"]) {
    const { res } = await rawGet(path);
    assert.equal(res.statusCode, 200);
    assert.match(res.headers["cache-control"], /max-age=60/);
  }
});

test("errors are never cached", async () => {
  const { res } = await rawGet("/api/beaches/not-a-beach");
  assert.equal(res.statusCode, 404);
  assert.doesNotMatch(res.headers["cache-control"] || "", /max-age=60/);
});
