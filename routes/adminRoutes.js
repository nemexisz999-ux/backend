// ============================================================
//  routes/adminRoutes.js  — /api/admin
//  ALL routes require: valid JWT  +  role === 'admin'
// ============================================================

const express = require("express");
const router  = express.Router();

const {
  getDashboard,
  getAllUsers,
  getUserById,
  toggleUserStatus,
  updateUserRole,
  getAllOrders,
  getOrderByIdAdmin,
  updateOrderStatus,
  deleteOrder,
  getAnalytics,
} = require("../controllers/adminController");

const {
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");

const { protect }   = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

// Lock every route behind JWT + admin role check
router.use(protect, adminOnly);

// ── Dashboard ─────────────────────────────────────────────────
// GET /api/admin/dashboard   → totals: users, orders, revenue, products
router.get("/dashboard", getDashboard);

// GET /api/admin/analytics   → revenue by game, daily chart, top products
router.get("/analytics", getAnalytics);

// ── User Management ───────────────────────────────────────────
// GET /api/admin/users                  → all users (?role= ?search=)
router.get("/users", getAllUsers);

// GET /api/admin/users/:id              → single user + their orders
router.get("/users/:id", getUserById);

// PUT /api/admin/users/:id/toggle       → activate / deactivate
router.put("/users/:id/toggle", toggleUserStatus);

// PUT /api/admin/users/:id/role         → change role { role: "admin"|"user" }
router.put("/users/:id/role", updateUserRole);

// ── Order Management ──────────────────────────────────────────
// GET    /api/admin/orders              → all orders (?status= ?page= ?limit=)
router.get("/orders", getAllOrders);

// GET    /api/admin/orders/:id          → single order detail
router.get("/orders/:id", getOrderByIdAdmin);

// PUT    /api/admin/orders/:id/status   → update status + adminNote
//   Body: { status: "processing"|"completed"|"refunded"|..., adminNote?: string }
router.put("/orders/:id/status", updateOrderStatus);

// DELETE /api/admin/orders/:id          → hard delete (failed/refunded only)
router.delete("/orders/:id", deleteOrder);

// ── Product Management ────────────────────────────────────────
// GET    /api/admin/products            → all products (incl. inactive)
router.get("/products", (req, _res, next) => {
  // Override isActive filter for admin — show all
  req.query.showAll = "true";
  next();
}, getAllProducts);

// POST   /api/admin/products            → create product
router.post("/products", createProduct);

// PUT    /api/admin/products/:id        → update product
router.put("/products/:id", updateProduct);

// DELETE /api/admin/products/:id        → soft-delete product
router.delete("/products/:id", deleteProduct);

module.exports = router;
