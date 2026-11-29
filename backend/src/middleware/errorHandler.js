// Last-resort error handler. Never sends stack traces or internal messages to
// the client; the full error is logged server-side only.
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // Body-parser errors (bad JSON, body too large) are the client's fault.
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Request body is not valid JSON" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request body is too large" });
  }
  const status =
    Number.isInteger(err.status) && err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status < 500) {
    return res.status(status).json({ success: false, message: "Bad request" });
  }

  console.error(`[error] ${req.method} ${req.originalUrl}:`, err.stack || err);
  res.status(500).json({ success: false, message: "Internal server error" });
}

module.exports = errorHandler;
