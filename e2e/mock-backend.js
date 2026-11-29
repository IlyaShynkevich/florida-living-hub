// Starts the REAL backend (backend/src/app.js) on port 3001, with every
// outside API (Open-Meteo, NWS) answered by backend/test/helpers/fakeUpstream.js.
// The E2E tests then drive the real frontend against the real API with fixed,
// predictable weather: Siesta Key has a rip current statement (Caution), the
// rest are Go.
process.env.WEATHER_MIRROR_URL = "off";
process.env.WEATHER_CACHE_FILE = "off";

const { createFakeFetch } = require("../backend/test/helpers/fakeUpstream");
globalThis.__realFetch = global.fetch;
global.fetch = createFakeFetch({ ripAlertBeaches: ["siesta-key"] });

const { createApp } = require("../backend/src/app");

const PORT = Number(process.env.E2E_API_PORT || 3001);
// Every page load calls the API, and the full suite runs on two devices, so
// the 300 / 15 min production limit would trip. Tests that check the limit
// itself live in backend/test.
const app = createApp({
  allowedOrigins: ["http://localhost:4173", "http://127.0.0.1:4173"],
  isProduction: false,
  rateLimits: false,
});
// Stands in for the GitHub snapshot of the live API (beaches-api.json on the
// weather-data branch). The frontend is built with VITE_SNAPSHOT_URL pointing
// here (see playwright.config.js) and only asks when the API is slow or down.
const http = require("node:http");
const server = http.createServer((req, res) => {
  if (req.url === "/api/beaches-snapshot") {
    const realFetch = globalThis.__realFetch;
    realFetch(`http://127.0.0.1:${PORT}/api/beaches`)
      .then((r) => r.json())
      .then((body) => {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ savedAt: new Date(Date.now() - 15 * 60000).toISOString(), response: body }));
      })
      .catch(() => {
        res.writeHead(500);
        res.end();
      });
    return;
  }
  app(req, res);
});
server.listen(PORT, () => {
  console.log(`[e2e] mock backend on http://127.0.0.1:${PORT}`);
});
