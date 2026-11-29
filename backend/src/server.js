require("dotenv").config();
const { createApp } = require("./app");
const { resolveAllowedOrigins } = require("./security");
const weatherService = require("./services/weatherService");
const alertsService = require("./services/alertsService");
const redTideService = require("./services/redTideService");

const PORT = process.env.PORT || 3001;

// Allowed browser origins, comma-separated, via CORS_ORIGINS.
//
// In development the local Vite origin is allowed automatically, so no env var
// is needed; extra entries (e.g. a LAN IP for testing on other devices) are
// appended. In production there is NO default – CORS_ORIGINS must name the
// deployed frontend origin(s). A missing or malformed value fails loudly at
// boot instead of silently degrading into an opaque browser CORS error.
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const allowedOrigins = resolveAllowedOrigins({
  isProduction: IS_PRODUCTION,
  rawOrigins: process.env.CORS_ORIGINS,
});

const app = createApp({ allowedOrigins, isProduction: IS_PRODUCTION });

// Kick off the first Open-Meteo fetch and the periodic refresh. Failures are
// logged with a [weather] ERROR prefix and surfaced via meta.liveData on
// /api/beaches and /api/live-data-status – they are never swallowed.
weatherService.start();
// Same idea for NWS alerts (rip current statements + all weather warnings).
alertsService.start();
// Red tide from FWC's public sampling data, every 3 hours.
redTideService.start();

// PORT is assigned by the host in production (Render, Heroku, Fly, ...) and
// falls back to 3001 for local dev. Express binds all interfaces by default, so
// the platform health check can reach the container.
app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
  console.log(`Allowed CORS origins: ${allowedOrigins.join(", ")}`);
});
