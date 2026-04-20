// ============================================================
//  routes/authRoutes.js  — /api/auth
// ============================================================

const express = require("express");
const router  = express.Router();

const {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

// ── Public routes ─────────────────────────────────────────────
// POST /api/auth/register  → Create new account
router.post("/register", register);

// POST /api/auth/login     → Login & get JWT
router.post("/login", login);

// ── Protected routes (require valid JWT) ─────────────────────
// GET  /api/auth/me              → Get current user profile
router.get("/me", protect, getMe);

// PUT  /api/auth/update-profile  → Edit name / phone
router.put("/update-profile", protect, updateProfile);

// PUT  /api/auth/change-password → Change password
router.put("/change-password", protect, changePassword);

module.exports = router;
