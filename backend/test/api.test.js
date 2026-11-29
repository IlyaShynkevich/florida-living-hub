// Integration test of the real app (createApp: security + routes + errors)
// with Open-Meteo and NWS replaced by test/helpers/fakeUpstream.js.
process.env.WEATHER_MIRROR_URL = "off";
process.env.WEATHER_CACHE_FILE = "off";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");
const { createFakeFetch } = require("./helpers/fakeUpstream");

const ORIGIN = "https://florida-living-hub.vercel.app";
const realFetch = global.fetch;
let base;
let server;

test.before(() => {
  global.fetch = createFakeFetch({ ripAlertBeaches: ["siesta-key"] });
  server = createApp({ allowedOrigins: [ORIGIN], isProduction: false }).listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => {
  global.fetch = realFetch;
  server.close();
  require("../src/services/weatherService").stop();
  require("../src/services/alertsService").stop();
});

const get = (path, headers) => realFetch(`${base}${path}`, { headers });

test("GET / says the API is running", async () => {
  const res = await get("/");
  assert.equal(res.status, 200);
  assert.match((await res.json()).message, /running/);
});

test("GET /api/beaches returns all 17 scored beaches with live weather", async () => {
  const res = await get("/api/beaches");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /application\/json/);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.length, 17);
  assert.equal(body.meta.liveData.status, "live");
  assert.equal(body.meta.alertsData.status, "live");
  for (const b of body.data) {
    assert.ok(["Go", "Caution", "Avoid"].includes(b.status), `${b.id} status ${b.status}`);
    assert.equal(typeof b.beachScore, "number", `${b.id} score`);
    assert.equal(b.dataStatus, "live-weather", b.id);
    assert.equal(b.airTemperature, 78); // rounded from the fake 78.4
    assert.ok(b.today && b.today.sunrise, `${b.id} today block`);
    assert.ok(b.amenities && b.amenities.parking, `${b.id} amenities`);
    assert.ok(b.officialSources.length > 0, `${b.id} sources`);
    assert.ok(b.recommendation.explanation.length > 0);
  }
});

test("a rip current statement turns that beach to Caution, others stay Go", async () => {
  const { data } = await (await get("/api/beaches")).json();
  const siesta = data.find((b) => b.id === "siesta-key");
  assert.equal(siesta.ripCurrent.status, "alert");
  assert.equal(siesta.status, "Caution");
  const lido = data.find((b) => b.id === "lido-key");
  assert.equal(lido.ripCurrent.status, "no-alert");
  assert.equal(lido.status, "Go");
});

test("GET /api/beaches/:id returns one beach", async () => {
  const res = await get("/api/beaches/clearwater-beach");
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.data.id, "clearwater-beach");
  assert.equal(body.data.name, "Clearwater Beach");
  assert.ok(body.meta.liveData);
});

test("unknown beach ids return a JSON 404", async () => {
  for (const id of ["not-a-beach", "%3Cscript%3E", "..%2F..%2Fetc"]) {
    const res = await get(`/api/beaches/${id}`);
    assert.equal(res.status, 404, id);
    const body = await res.json();
    assert.equal(body.success, false);
  }
});

test("live data status is 200 when both feeds are live", async () => {
  await get("/api/beaches");
  const res = await get("/api/live-data-status");
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.status, "live");
  assert.equal(body.data.alerts.status, "live");
});

test("CORS preflight is answered for the allowed origin only", async () => {
  const pre = (origin) =>
    realFetch(`${base}/api/utility-estimate`, {
      method: "OPTIONS",
      headers: {
        Origin: origin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      },
    });
  const ok = await pre(ORIGIN);
  assert.equal(ok.status, 204);
  assert.equal(ok.headers.get("access-control-allow-origin"), ORIGIN);
  assert.match(ok.headers.get("access-control-allow-methods"), /POST/);
  const bad = await pre("https://evil.example");
  assert.equal(bad.headers.get("access-control-allow-origin"), null);
});

test("API responses carry rate limit headers", async () => {
  const res = await get("/api/beaches/lido-key");
  assert.ok(res.headers.get("ratelimit-policy"), "RateLimit-Policy header");
  assert.ok(res.headers.get("ratelimit"), "RateLimit header");
});

test("the backend only calls the upstreams it is supposed to", () => {
  for (const u of global.fetch.calls) {
    assert.match(
      u,
      /^https:\/\/(api\.open-meteo\.com|marine-api\.open-meteo\.com|api\.weather\.gov|gis\.myfwc\.com)\//,
      u
    );
  }
});
