// ============================================================
//  models/Order.js  — Order Schema
// ============================================================

const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    // Reference to the buyer
    user: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "User",
      required: true,
    },

    // Game details
    game: {
      type:     String,
      required: [true, "Game name is required"],
    },

    // In-game player/user ID provided by the buyer
    playerId: {
      type:     String,
      required: [true, "Player ID is required"],
      trim:     true,
    },

    // The product reference
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref:  "Product",
    },

    // Snapshot of selected pack at time of order
    selectedPack: {
      amount: { type: String, required: true }, // e.g. "100 Diamonds"
      price:  { type: Number, required: true }, // ₹ price at time of order
    },

    // Total price paid
    price: {
      type:     Number,
      required: true,
    },

    // Order lifecycle status
    status: {
      type:    String,
      enum:    ["pending", "paid", "processing", "completed", "failed", "refunded"],
      default: "pending",
    },

    // Razorpay payment details
    razorpayOrderId:   { type: String, default: null },
    razorpayPaymentId: { type: String, default: null },
    razorpaySignature: { type: String, default: null },

    // Admin notes / fulfillment notes
    adminNote: {
      type:    String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Order", orderSchema);
