// Security middleware: headers (helmet), CORS allow-list and rate limits.
// Kept in one place so server.js stays readable and tests can build the same
// stack without starting the weather/alerts pollers.
const helmet = require("helmet");
const cors = require("cors");
const { rateLimit } = require("express-rate-limit");

const DEV_ORIGIN = "http://localhost:5173";

/**
 * Parses CORS_ORIGINS into a clean list of origins.
 * Trailing slashes are dropped ("https://x.vercel.app/" -> "https://x.vercel.app"),
 * because browsers send the Origin header without one and a stray slash is the
 * most common reason a correct-looking value silently blocks every request.
 * Entries that are not plain http(s) origins throw, so a typo fails at boot.
 */
function parseOrigins(raw) {
  return (raw || "")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean)
    .map((o) => {
      let url;
      try {
        url = new URL(o);
      } catch {
        throw new Error(`CORS_ORIGINS entry is not a valid URL: "${o}"`);
      }
      if (!["http:", "https:"].includes(url.protocol) || url.origin !== o) {
        throw new Error(
          `CORS_ORIGINS entry must be a bare origin like https://example.vercel.app, got "${o}"`
        );
      }
      return o;
    });
}

function resolveAllowedOrigins({ isProduction, rawOrigins }) {
  const configured = parseOrigins(rawOrigins);
  if (isProduction && configured.length === 0) {
    throw new Error(
      "CORS_ORIGINS must be set when NODE_ENV=production: comma-separated list " +
        "of allowed frontend origins, e.g. https://florida-living-hub.vercel.app"
    );
  }
  return isProduction ? configured : [DEV_ORIGIN, ...configured];
}

function tooMany(req, res) {
  res.status(429).json({
    success: false,
    message: "Too many requests. Please wait a minute and try again.",
  });
}

/**
 * Applies all security middleware to `app`. Call before any routes.
 * `rateLimits: false` is only for the E2E mock backend (e2e/mock-backend.js),
 * where one browser makes hundreds of calls from 127.0.0.1. server.js never
 * passes it, so production always has the limits.
 */
function applySecurity(app, { allowedOrigins, isProduction, rateLimits = true }) {
  // Render (and most hosts) sit one proxy hop in front of the app. Trusting
  // exactly one hop makes req.ip the real visitor IP for rate limiting, without
  // letting a client spoof it through extra X-Forwarded-For entries.
  if (isProduction) app.set("trust proxy", 1);

  app.disable("x-powered-by");

  // This server only returns JSON, so the strictest CSP is safe here.
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
      },
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );

  app.use(
    cors({
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      allowedHeaders: ["Content-Type"],
      maxAge: 600,
    })
  );

  if (!rateLimits) return;

  // General API limit: generous for real visitors (a page load is 1–2 calls),
  // tight enough to stop a script hammering the free Render instance.
  app.use(
    "/api",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 300,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      handler: tooMany,
    })
  );

  // The calculator is the only endpoint that accepts input.
  app.use(
    "/api/utility-estimate",
    rateLimit({
      windowMs: 60 * 1000,
      limit: 30,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      handler: tooMany,
    })
  );
}

module.exports = { applySecurity, resolveAllowedOrigins, parseOrigins };
