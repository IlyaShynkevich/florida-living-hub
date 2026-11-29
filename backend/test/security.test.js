// Security middleware: headers, CORS allow-list, rate limits, error handling
// and calculator input validation. No network: the pollers are never started.
// Run with: npm test
const test = require("node:test");
const assert = require("node:assert/strict");

const { createApp } = require("../src/app");
const { parseOrigins, resolveAllowedOrigins } = require("../src/security");

const ORIGIN = "https://florida-living-hub.vercel.app";

async function withServer(fn) {
  const app = createApp({ allowedOrigins: [ORIGIN], isProduction: false });
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    server.close();
  }
}

const post = (base, body, headers = {}) =>
  fetch(`${base}/api/utility-estimate`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const VALID = {
  city: Object.keys(require("../src/data/utilityRates").electricityBase)[0],
  apartmentSize: "Studio",
  numberOfPeople: 2,
  internetNeeded: true,
};

test("security headers are set and x-powered-by is hidden", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-powered-by"), null);
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.match(res.headers.get("content-security-policy"), /default-src 'none'/);
    assert.ok(res.headers.get("strict-transport-security"));
  });
});

test("CORS allows the configured origin only", async () => {
  await withServer(async (base) => {
    const ok = await fetch(`${base}/`, { headers: { Origin: ORIGIN } });
    assert.equal(ok.headers.get("access-control-allow-origin"), ORIGIN);
    const bad = await fetch(`${base}/`, { headers: { Origin: "https://evil.example" } });
    assert.equal(bad.headers.get("access-control-allow-origin"), null);
  });
});

test("parseOrigins strips trailing slashes and rejects junk", () => {
  assert.deepEqual(parseOrigins(` ${ORIGIN}/ , http://localhost:5173`), [
    ORIGIN,
    "http://localhost:5173",
  ]);
  assert.throws(() => parseOrigins("florida.vercel.app"));
  assert.throws(() => parseOrigins("https://x.vercel.app/path"));
  assert.throws(() => resolveAllowedOrigins({ isProduction: true, rawOrigins: "" }));
  assert.deepEqual(resolveAllowedOrigins({ isProduction: true, rawOrigins: ORIGIN }), [ORIGIN]);
});

test("calculator accepts valid input", async () => {
  await withServer(async (base) => {
    const res = await post(base, VALID);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(typeof body.data.estimates.total, "number");
  });
});

test("calculator rejects bad input with 400, never 500", async () => {
  await withServer(async (base) => {
    const cases = [
      { ...VALID, city: "__proto__" },
      { ...VALID, city: ["Tampa"] },
      { ...VALID, apartmentSize: { $ne: 1 } },
      { ...VALID, numberOfPeople: "3abc" },
      { ...VALID, numberOfPeople: 2.5 },
      { ...VALID, numberOfPeople: 99 },
      { ...VALID, internetNeeded: "yes" },
      {},
    ];
    for (const c of cases) {
      const res = await post(base, c);
      assert.equal(res.status, 400, JSON.stringify(c));
    }
  });
});

test("malformed or oversized JSON gets a clean 4xx without a stack trace", async () => {
  await withServer(async (base) => {
    const bad = await post(base, "{not json");
    assert.equal(bad.status, 400);
    const text = await bad.text();
    assert.doesNotMatch(text, /at .*\.js/);

    const big = await post(base, JSON.stringify({ ...VALID, pad: "x".repeat(20000) }));
    assert.equal(big.status, 413);
  });
});

test("unknown routes return JSON 404", async () => {
  await withServer(async (base) => {
    const res = await fetch(`${base}/api/nope`);
    assert.equal(res.status, 404);
    assert.equal((await res.json()).success, false);
  });
});

test("calculator is rate limited after 30 requests a minute", async () => {
  await withServer(async (base) => {
    let last;
    for (let i = 0; i < 31; i++) last = await post(base, VALID);
    assert.equal(last.status, 429);
    assert.match((await last.json()).message, /Too many requests/);
  });
});
