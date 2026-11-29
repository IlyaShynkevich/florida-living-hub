const test = require("node:test");
const assert = require("node:assert/strict");
const { runChecks, report } = require("../scripts/uptime-check");

const SITE_HTML = '<!doctype html><div id="root"></div>';

function apiBody({ count = 17, weather = "live", alerts = "live" } = {}) {
  return JSON.stringify({
    success: true,
    data: Array.from({ length: count }, (_, i) => ({ id: `b${i}` })),
    meta: { liveData: { status: weather }, alertsData: { status: alerts } },
  });
}

function fakeFetch({ site = { status: 200, text: SITE_HTML }, api = {}, apiError } = {}) {
  return async (url) => {
    if (url.includes("/api/beaches")) {
      if (apiError) throw new Error(apiError);
      const status = api.status || 200;
      const text = api.text !== undefined ? api.text : apiBody(api);
      return { status, ok: status < 400, text: async () => text };
    }
    return { status: site.status, ok: site.status < 400, text: async () => site.text };
  };
}

const byName = (results) => Object.fromEntries(results.map((r) => [r.name, r]));

test("everything up: all checks pass", async () => {
  const r = byName(await runChecks({ fetchFn: fakeFetch() }));
  assert.equal(r["Website"].ok, true);
  assert.equal(r["Backend"].ok, true);
  assert.equal(r["Weather data"].ok, true);
  assert.equal(r["Rip current & NWS alerts"].ok, true);
});

test("weather backups still count as working", async () => {
  for (const weather of ["fallback", "stale"]) {
    const r = byName(await runChecks({ fetchFn: fakeFetch({ api: { weather } }) }));
    assert.equal(r["Weather data"].ok, true, weather);
  }
});

test("typical-only weather is reported as down", async () => {
  const r = byName(await runChecks({ fetchFn: fakeFetch({ api: { weather: "typical" } }) }));
  assert.equal(r["Weather data"].ok, false);
  assert.match(r["Weather data"].detail, /typical/);
});

test("alerts feed unavailable is reported as down", async () => {
  const r = byName(await runChecks({ fetchFn: fakeFetch({ api: { alerts: "unavailable" } }) }));
  assert.equal(r["Rip current & NWS alerts"].ok, false);
});

test("backend errors, timeouts and wrong data are reported", async () => {
  let r = byName(await runChecks({ fetchFn: fakeFetch({ api: { status: 502, text: "" } }) }));
  assert.equal(r["Backend"].ok, false);
  assert.match(r["Backend"].detail, /502/);

  r = byName(await runChecks({ fetchFn: fakeFetch({ apiError: "timed out" }) }));
  assert.equal(r["Backend"].ok, false);
  assert.match(r["Backend"].detail, /timed out/);

  r = byName(await runChecks({ fetchFn: fakeFetch({ api: { count: 3 } }) }));
  assert.equal(r["Backend"].ok, false);

  r = byName(await runChecks({ fetchFn: fakeFetch({ api: { text: "<html>" } }) }));
  assert.equal(r["Backend"].ok, false);
});

test("website down or wrong page is reported", async () => {
  let r = byName(
    await runChecks({ fetchFn: fakeFetch({ site: { status: 404, text: "Not found" } }) })
  );
  assert.equal(r["Website"].ok, false);
  r = byName(await runChecks({ fetchFn: fakeFetch({ site: { status: 200, text: "parked" } }) }));
  assert.equal(r["Website"].ok, false);
});

test("report says how many checks fail", () => {
  const md = report([
    { name: "Website", ok: true, detail: "up" },
    { name: "Backend", ok: false, detail: "answered HTTP 502" },
  ]);
  assert.match(md, /1 check failing/);
  assert.match(md, /\| Backend \| ❌ down \| answered HTTP 502 \|/);
});
