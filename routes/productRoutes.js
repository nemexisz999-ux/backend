// ============================================================
//  routes/productRoutes.js  — /api/products
// ============================================================

const express = require("express");
const router  = express.Router();

const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");

const { protect }   = require("../middleware/authMiddleware");
const { adminOnly } = require("../middleware/adminMiddleware");

// ── Public routes ─────────────────────────────────────────────
// GET /api/products             → List all active products
//   Query params: ?game=FreeFire  ?category=diamonds  ?featured=true
router.get("/", getAllProducts);

// GET /api/products/:id         → Single product details
router.get("/:id", getProductById);

// ── Admin-only routes ─────────────────────────────────────────
// POST   /api/products          → Create new product
router.post("/", protect, adminOnly, createProduct);

// PUT    /api/products/:id      → Update product
router.put("/:id", protect, adminOnly, updateProduct);

// DELETE /api/products/:id      → Soft-delete product
router.delete("/:id", protect, adminOnly, deleteProduct);

module.exports = router;
