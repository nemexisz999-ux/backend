// ============================================================
//  routes/paymentRoutes.js  — /api/payment
// ============================================================

const express = require("express");
const router  = express.Router();

const {
  createRazorpayOrder,
  verifyPayment,
  razorpayWebhook,
} = require("../controllers/paymentController");

const { protect } = require("../middleware/authMiddleware");

// ── Protected routes ──────────────────────────────────────────
// POST /api/payment/create-razorpay-order
//   Step 1 of checkout: creates a Razorpay order for an existing pending order
//   Body: { orderId }
//   Returns: razorpayOrderId, amount, keyId (needed by frontend Razorpay SDK)
router.post("/create-razorpay-order", protect, createRazorpayOrder);

// POST /api/payment/verify
//   Step 2 of checkout: verify payment signature after Razorpay callback
//   Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId }
//   On success: marks order as paid + fires WhatsApp notification to admin
router.post("/verify", protect, verifyPayment);

// ── Public route (Razorpay calls this directly) ───────────────
// POST /api/payment/webhook
//   Razorpay server-to-server webhook for payment events
//   Secured via X-Razorpay-Signature header verification
router.post("/webhook", razorpayWebhook);

module.exports = router;
