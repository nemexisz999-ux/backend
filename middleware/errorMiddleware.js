// ============================================================
//  middleware/errorMiddleware.js  — Global Error Handlers
// ============================================================

/**
 * notFound
 * Catches any request that doesn't match a defined route.
 */
const notFound = (req, res, next) => {
  const error = new Error(`Route not found: ${req.originalUrl}`);
  res.status(404);
  next(error);
};

/**
 * errorHandler
 * Central error handler — formats all errors as JSON.
 * Must have 4 params so Express recognises it as error middleware.
 */
const errorHandler = (err, req, res, _next) => {
  // Default to 500 if status not already set
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message    = err.message || "Internal Server Error";

  // ── Mongoose: bad ObjectId ────────────────────────────────
  if (err.name === "CastError" && err.kind === "ObjectId") {
    statusCode = 400;
    message    = "Invalid resource ID format";
  }

  // ── Mongoose: duplicate key ───────────────────────────────
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || "field";
    message = `Duplicate value for '${field}' — already exists`;
  }

  // ── Mongoose: validation error ────────────────────────────
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  }

  // ── JWT errors ────────────────────────────────────────────
  if (err.name === "JsonWebTokenError")  { statusCode = 401; message = "Invalid token"; }
  if (err.name === "TokenExpiredError")  { statusCode = 401; message = "Token expired"; }

  console.error(`[ERROR] ${statusCode} — ${message}`);
  if (process.env.NODE_ENV === "development") {
    console.error(err.stack);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

module.exports = { notFound, errorHandler };
