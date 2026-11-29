// Checks that the website, the backend and the weather data are working.
// Used by .github/workflows/uptime.yml, which opens a GitHub issue (GitHub
// then emails the repo owner) when something is down, and closes it when
// everything works again.
//
// Run it yourself:
//   node scripts/uptime-check.js
// Exit code 0 = all up, 1 = something is down. Prints a Markdown report.

const SITE_URL = process.env.SITE_URL || "https://florida-living-hub.vercel.app";
const API_URL = process.env.API_URL || "https://florida-living-hub-api.onrender.com";
// A sleeping free Render backend can take up to a minute to answer.
const TIMEOUT_MS = Number(process.env.UPTIME_TIMEOUT_MS || 90_000);
const EXPECTED_BEACHES = 17;

async function get(fetchFn, url, timeoutMs) {
  const started = Date.now();
  const res = await fetchFn(url, { signal: AbortSignal.timeout(timeoutMs) });
  const text = await res.text();
  return { status: res.status, ok: res.ok, text, ms: Date.now() - started };
}

function result(name, ok, detail) {
  return { name, ok, detail };
}

async function checkSite(fetchFn, timeoutMs) {
  try {
    const r = await get(fetchFn, `${SITE_URL}/`, timeoutMs);
    if (!r.ok) return result("Website", false, `answered HTTP ${r.status}`);
    if (!r.text.includes('id="root"')) {
      return result("Website", false, "page loaded but is not the Florida Living Hub app");
    }
    return result("Website", true, `up (${r.ms} ms)`);
  } catch (err) {
    return result("Website", false, `no answer: ${err.message}`);
  }
}

/** Backend, beach list and weather, all from one GET /api/beaches. */
async function checkApi(fetchFn, timeoutMs) {
  let r;
  try {
    r = await get(fetchFn, `${API_URL}/api/beaches`, timeoutMs);
  } catch (err) {
    return [result("Backend", false, `no answer: ${err.message}`)];
  }
  if (!r.ok) return [result("Backend", false, `answered HTTP ${r.status}`)];

  let body;
  try {
    body = JSON.parse(r.text);
  } catch {
    return [result("Backend", false, "answered, but not with JSON")];
  }
  const beaches = Array.isArray(body.data) ? body.data : [];
  const out = [
    beaches.length === EXPECTED_BEACHES
      ? result("Backend", true, `up, ${beaches.length} beaches (${r.ms} ms)`)
      : result(
          "Backend",
          false,
          `returned ${beaches.length} beaches, expected ${EXPECTED_BEACHES}`
        ),
  ];

  const weather = body.meta && body.meta.liveData ? body.meta.liveData.status : null;
  // live = Open-Meteo, fallback = National Weather Service backup, stale = last
  // reading (still real). typical = no real weather at all: monthly averages.
  if (weather === "live" || weather === "fallback" || weather === "stale") {
    out.push(result("Weather data", true, weather === "live" ? "live" : `working (${weather})`));
  } else {
    out.push(result("Weather data", false, `no real weather: status is "${weather || "missing"}"`));
  }

  const alerts = body.meta && body.meta.alertsData ? body.meta.alertsData.status : null;
  if (alerts === "unavailable" || !alerts) {
    out.push(
      result(
        "Rip current & NWS alerts",
        false,
        `alerts feed is ${alerts ? "unavailable" : "missing"}`
      )
    );
  } else {
    out.push(result("Rip current & NWS alerts", true, alerts));
  }
  return out;
}

async function runChecks({ fetchFn = fetch, timeoutMs = TIMEOUT_MS } = {}) {
  const [site, api] = await Promise.all([
    checkSite(fetchFn, timeoutMs),
    checkApi(fetchFn, timeoutMs),
  ]);
  return [site, ...api];
}

function report(results, now = new Date()) {
  const down = results.filter((r) => !r.ok);
  const lines = [
    down.length
      ? `**${down.length} check${down.length > 1 ? "s" : ""} failing** at ${now.toISOString()}`
      : `All checks passing at ${now.toISOString()}`,
    "",
    "| Check | Status | Detail |",
    "|---|---|---|",
    ...results.map((r) => `| ${r.name} | ${r.ok ? "✅ up" : "❌ down"} | ${r.detail} |`),
    "",
  ];
  return lines.join("\n");
}

module.exports = { runChecks, report };

if (require.main === module) {
  runChecks().then((results) => {
    process.stdout.write(report(results));
    process.exitCode = results.every((r) => r.ok) ? 0 : 1;
  });
}
