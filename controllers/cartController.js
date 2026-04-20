// ============================================================
//  controllers/cartController.js  — Cart Operations
// ============================================================

const Cart    = require("../models/Cart");
const Product = require("../models/Product");

// ============================================================
//  @route   GET /api/cart
//  @access  Private
// ============================================================
const getCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id })
      .populate("items.product", "name game image isActive");

    if (!cart) {
      return res.json({ success: true, cart: { items: [], total: 0 } });
    }

    // Calculate total manually (virtual not serialised automatically)
    const total = cart.items.reduce(
      (sum, item) => sum + item.selectedPack.price * item.quantity,
      0
    );

    res.json({ success: true, cart: { ...cart.toObject(), total } });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   POST /api/cart/add
//  @access  Private
//  Body: { productId, packId, playerId }
// ============================================================
const addToCart = async (req, res, next) => {
  try {
    const { productId, packId, playerId } = req.body;

    if (!productId || !packId) {
      res.status(400);
      throw new Error("productId and packId are required");
    }

    // Verify product exists and is active
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) {
      res.status(404);
      throw new Error("Product not found or unavailable");
    }

    // Find the specific pack
    const pack = product.packs.id(packId);
    if (!pack) {
      res.status(404);
      throw new Error("Pack not found in this product");
    }

    // Find or create cart
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({ user: req.user._id, items: [] });
    }

    // Check if same product+pack already in cart
    const existingItemIndex = cart.items.findIndex(
      (item) =>
        item.product.toString() === productId &&
        item.selectedPack.packId === packId
    );

    if (existingItemIndex > -1) {
      // Increment quantity
      cart.items[existingItemIndex].quantity += 1;
    } else {
      // Add new item
      cart.items.push({
        product:      productId,
        selectedPack: { packId, amount: pack.amount, price: pack.price },
        quantity:     1,
        playerId:     playerId || "",
      });
    }

    await cart.save();

    res.json({ success: true, message: "Item added to cart", cart });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   PUT /api/cart/update/:itemId
//  @access  Private
//  Body: { quantity, playerId }
// ============================================================
const updateCartItem = async (req, res, next) => {
  try {
    const { quantity, playerId } = req.body;

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      res.status(404);
      throw new Error("Cart not found");
    }

    const item = cart.items.id(req.params.itemId);
    if (!item) {
      res.status(404);
      throw new Error("Cart item not found");
    }

    if (quantity !== undefined) item.quantity  = quantity;
    if (playerId !== undefined) item.playerId  = playerId;

    await cart.save();

    res.json({ success: true, message: "Cart updated", cart });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   DELETE /api/cart/remove/:itemId
//  @access  Private
// ============================================================
const removeFromCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      res.status(404);
      throw new Error("Cart not found");
    }

    cart.items = cart.items.filter(
      (item) => item._id.toString() !== req.params.itemId
    );

    await cart.save();

    res.json({ success: true, message: "Item removed from cart", cart });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   DELETE /api/cart/clear
//  @access  Private
// ============================================================
const clearCart = async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate(
      { user: req.user._id },
      { items: [] }
    );
    res.json({ success: true, message: "Cart cleared" });
  } catch (error) {
    next(error);
  }
};

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart };
