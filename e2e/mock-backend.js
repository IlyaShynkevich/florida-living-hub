// Starts the REAL backend (backend/src/app.js) on port 3001, with every
// outside API (Open-Meteo, NWS) answered by backend/test/helpers/fakeUpstream.js.
// The E2E tests then drive the real frontend against the real API with fixed,
// predictable weather: Siesta Key has a rip current statement (Caution), the
// rest are Go.
process.env.WEATHER_MIRROR_URL = "off";
process.env.WEATHER_CACHE_FILE = "off";

const { createFakeFetch } = require("../backend/test/helpers/fakeUpstream");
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
app.listen(PORT, () => {
  console.log(`[e2e] mock backend on http://127.0.0.1:${PORT}`);
});
