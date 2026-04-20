// ============================================================
//  routes/cartRoutes.js  — /api/cart
//  All routes require authentication
// ============================================================

const express = require("express");
const router  = express.Router();

const {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} = require("../controllers/cartController");

const { protect } = require("../middleware/authMiddleware");

// Apply auth guard to every cart route
router.use(protect);

// GET    /api/cart                      → Get current user's cart
router.get("/", getCart);

// POST   /api/cart/add                  → Add item to cart
//   Body: { productId, packId, playerId }
router.post("/add", addToCart);

// PUT    /api/cart/update/:itemId        → Update quantity or playerId
//   Body: { quantity?, playerId? }
router.put("/update/:itemId", updateCartItem);

// DELETE /api/cart/remove/:itemId        → Remove single item
router.delete("/remove/:itemId", removeFromCart);

// DELETE /api/cart/clear                 → Wipe entire cart
router.delete("/clear", clearCart);

module.exports = router;
