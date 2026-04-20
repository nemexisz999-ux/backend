// ============================================================
//  models/Product.js  — Gaming Product / Recharge Pack Schema
// ============================================================

const mongoose = require("mongoose");

// Sub-schema for each recharge pack option
const packSchema = new mongoose.Schema(
  {
    amount: {
      type:     String,   // e.g. "100 Diamonds", "Weekly Pass"
      required: [true, "Pack amount label is required"],
    },
    price: {
      type:     Number,   // INR price
      required: [true, "Pack price is required"],
      min:      [1, "Price must be at least ₹1"],
    },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type:     String,
      required: [true, "Product name is required"],
      trim:     true,
    },

    game: {
      type:     String,
      required: [true, "Game name is required"],
      trim:     true,
      // e.g. "Free Fire", "PUBG Mobile", "Mobile Legends"
    },

    image: {
      type:    String,
      default: "", // URL to product image
    },

    description: {
      type:    String,
      default: "",
    },

    category: {
      type:  String,
      enum:  ["diamonds", "coins", "uc", "cp", "subscription", "other"],
      default: "diamonds",
    },

    // Array of purchasable packs for this product
    packs: {
      type:     [packSchema],
      validate: {
        validator: (arr) => arr.length > 0,
        message: "At least one pack is required",
      },
    },

    isActive: {
      type:    Boolean,
      default: true,
    },

    // Popularity / featured flag
    featured: {
      type:    Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Product", productSchema);
