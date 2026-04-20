// ============================================================
//  controllers/orderController.js  — Order Management
// ============================================================

const Order   = require("../models/Order");

// ============================================================
//  @route   POST /api/orders/create
//  @access  Private
//  Body: { game, playerId, pack, price }
// ============================================================
const createOrder = async (req, res, next) => {
  try {
    const { game, playerId, pack, price } = req.body;

    if (!game || !playerId || !pack || !price) {
      res.status(400);
      throw new Error("game, playerId, pack and price are required");
    }

    // Create order in pending state
    const order = await Order.create({
      user:         req.user._id,
      game:         game,
      playerId,
      selectedPack: { amount: pack, price: Number(price) },
      price:        Number(price),
      status:       "pending",
    });

    console.log(`🛒 Order created: ${order._id} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      message: "Order created — proceed to payment",
      order,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   GET /api/orders/my-orders
//  @access  Private
// ============================================================
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate("product", "name game image")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   GET /api/orders/:id
//  @access  Private
// ============================================================
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findOne({
      _id:  req.params.id,
      user: req.user._id,     // Users can only see their own orders
    }).populate("product", "name game image");

    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

module.exports = { createOrder, getMyOrders, getOrderById };
