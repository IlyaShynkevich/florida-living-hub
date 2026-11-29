const express = require("express");
const compression = require("compression");
const beachRoutes = require("./routes/beaches");
const utilityRoutes = require("./routes/utility");
const errorHandler = require("./middleware/errorHandler");
const weatherService = require("./services/weatherService");
const alertsService = require("./services/alertsService");
const { applySecurity } = require("./security");

/**
 * Builds the Express app without starting the server or the data pollers,
 * so tests can exercise the real middleware stack.
 */
function createApp({ allowedOrigins, isProduction, rateLimits = true }) {
  const app = express();

  applySecurity(app, { allowedOrigins, isProduction, rateLimits });

  // gzip responses: the beach list shrinks from about 100 KB to about 13 KB,
  // which matters most on phones.
  app.use(compression());

  // The only JSON body is the small calculator form; anything bigger is junk.
  app.use(express.json({ limit: "10kb" }));

  app.get("/", (req, res) => {
    res.json({ message: "Florida Living Hub API is running" });
  });

  // Health probe for the live weather pipeline. Returns 503 when the Open-Meteo
  // feed is stale or unavailable so an uptime monitor catches a silent break.
  app.get("/api/live-data-status", (req, res) => {
    const status = weatherService.getStatus();
    const alerts = alertsService.getStatus();
    const ok = status.status === "live" && alerts.status === "live";
    res.status(ok ? 200 : 503).json({
      success: ok,
      data: { ...status, alerts },
    });
  });

  app.use("/api/beaches", beachRoutes);
  app.use("/api", utilityRoutes);

  app.use((req, res) => {
    res.status(404).json({ success: false, message: "Route not found" });
  });

  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
