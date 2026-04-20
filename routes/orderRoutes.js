// ============================================================
//  routes/orderRoutes.js  — /api/orders
//  All routes require authentication
// ============================================================

const express = require("express");
const router  = express.Router();

const {
  createOrder,
  getMyOrders,
  getOrderById,
} = require("../controllers/orderController");

const { protect } = require("../middleware/authMiddleware");

// Apply auth guard to every order route
router.use(protect);

// POST /api/orders/create      → Create a new pending order
//   Body: { productId, packId, playerId }
//   Returns orderId to pass into payment flow
router.post("/create", createOrder);

// GET  /api/orders/my-orders   → Get all orders for logged-in user
router.get("/my-orders", getMyOrders);

// GET  /api/orders/:id         → Get single order by ID (user must own it)
router.get("/:id", getOrderById);

module.exports = router;
