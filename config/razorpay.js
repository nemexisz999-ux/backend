// ============================================================
//  config/razorpay.js  — Razorpay Instance
// ============================================================

const Razorpay = require("razorpay");

// Create and export a single Razorpay instance
// used across paymentController
const razorpayInstance = new Razorpay({
  key_id:     process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

module.exports = razorpayInstance;
