// Open-Meteo and the NWS forecast are both down (no cache, no mirror): the
// site still answers, every beach is labelled, and the health probe says 503
// so an uptime monitor notices.
process.env.WEATHER_MIRROR_URL = "off";
process.env.WEATHER_CACHE_FILE = "off";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");
const { createFakeFetch } = require("./helpers/fakeUpstream");

const realFetch = global.fetch;

test("outage: beaches still load, health probe returns 503", async () => {
  global.fetch = createFakeFetch({ openMeteoStatus: 500, ripAlertBeaches: [] });
  const server = createApp({ allowedOrigins: [], isProduction: false }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const res = await realFetch(`${base}/api/beaches`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.length, 17);
    assert.notEqual(body.meta.liveData.status, "live");
    for (const b of body.data) {
      assert.ok(b.dataStatus !== "live-weather", `${b.id} must not claim live weather`);
      assert.ok(b.liveDataError, `${b.id} explains the outage`);
      assert.notEqual(b.status, "Go", `${b.id} must not be a confident Go`);
    }
    const health = await realFetch(`${base}/api/live-data-status`);
    assert.equal(health.status, 503);
    assert.equal((await health.json()).success, false);
  } finally {
    global.fetch = realFetch;
    server.close();
    require("../src/services/weatherService").stop();
    require("../src/services/alertsService").stop();
  }
});
