// ============================================================
//  NEMEXIS - Main Server Entry Point
//  Premium Gaming Recharge Platform
// ============================================================

const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const connectDB = require("./config/db");
const { errorHandler, notFound } = require("./middleware/errorMiddleware");

// Load env vars
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// ── Middleware ───────────────────────────────────────────────
// Parse incoming JSON bodies
app.use(express.json());

// Parse URL-encoded bodies (for Razorpay webhooks etc.)
app.use(express.urlencoded({ extended: true }));

// CORS — allow frontend to connect
app.use(
  cors({
    origin: process.env.CLIENT_URL || "*", // Replace * with your frontend URL in production
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// ── Request Logger (dev utility) ─────────────────────────────
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// ── Static Files — serve frontend HTML from /public ─────────
app.use(express.static(path.join(__dirname, "public")));

// ── API Routes ───────────────────────────────────────────────
app.use("/api/auth",     require("./routes/authRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/cart",     require("./routes/cartRoutes"));
app.use("/api/orders",   require("./routes/orderRoutes"));
app.use("/api/payment",  require("./routes/paymentRoutes"));
app.use("/api/admin",    require("./routes/adminRoutes"));

// ── Health Check ─────────────────────────────────────────────
app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "🔥 NEMEXIS API is live",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// ── Error Handling Middleware ─────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── Start Server ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 NEMEXIS Server running on port ${PORT}`);
  console.log(`🌐 http://localhost:${PORT}`);
  console.log(`📦 Environment: ${process.env.NODE_ENV || "development"}\n`);
});
