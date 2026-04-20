// ============================================================
//  models/Cart.js  — Shopping Cart Schema
// ============================================================

const mongoose = require("mongoose");

// Sub-schema for each cart item
const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "Product",
      required: true,
    },

    // Snapshot of the chosen pack
    selectedPack: {
      packId: { type: String },          // Pack _id from product.packs
      amount: { type: String, required: true },
      price:  { type: Number, required: true },
    },

    quantity: {
      type:    Number,
      default: 1,
      min:     [1, "Quantity must be at least 1"],
    },

    // In-game ID to pre-fill at checkout
    playerId: {
      type:  String,
      default: "",
    },
  },
  { _id: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "User",
      required: true,
      unique:   true, // One cart per user
    },

    items: [cartItemSchema],
  },
  {
    timestamps: true,
  }
);

// ── Virtual: compute cart total ──────────────────────────────
cartSchema.virtual("total").get(function () {
  return this.items.reduce(
    (sum, item) => sum + item.selectedPack.price * item.quantity,
    0
  );
});

module.exports = mongoose.model("Cart", cartSchema);
