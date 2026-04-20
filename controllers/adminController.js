// ============================================================
//  controllers/adminController.js  — Admin Panel APIs
// ============================================================

const User    = require("../models/User");
const Order   = require("../models/Order");
const Product = require("../models/Product");

// ============================================================
//  @route   GET /api/admin/dashboard
//  @access  Admin
//  Returns quick stats: users, orders, revenue, products
// ============================================================
const getDashboard = async (req, res, next) => {
  try {
    const [totalUsers, totalOrders, totalProducts, revenueData, recentOrders, orderByStatus] =
      await Promise.all([
        User.countDocuments({ role: "user" }),
        Order.countDocuments(),
        Product.countDocuments({ isActive: true }),

        // Sum of all paid orders
        Order.aggregate([
          { $match: { status: "paid" } },
          { $group: { _id: null, total: { $sum: "$price" } } },
        ]),

        // Last 5 orders
        Order.find()
          .populate("user", "name email")
          .populate("product", "name game")
          .sort({ createdAt: -1 })
          .limit(5),

        // Count per status
        Order.aggregate([
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
      ]);

    const revenue = revenueData[0]?.total || 0;

    // Format order-by-status into a readable object
    const statusBreakdown = orderByStatus.reduce((acc, s) => {
      acc[s._id] = s.count;
      return acc;
    }, {});

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalOrders,
        totalProducts,
        revenue,
        statusBreakdown,
      },
      recentOrders,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   GET /api/admin/users
//  @access  Admin
//  Supports: ?role=user|admin  ?search=email
// ============================================================
const getAllUsers = async (req, res, next) => {
  try {
    const { role, search } = req.query;
    const filter = {};

    if (role)   filter.role  = role;
    if (search) filter.email = new RegExp(search, "i");

    const users = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: users.length, users });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   GET /api/admin/users/:id
//  @access  Admin
// ============================================================
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    // Also fetch user's orders
    const orders = await Order.find({ user: req.params.id })
      .populate("product", "name game")
      .sort({ createdAt: -1 });

    res.json({ success: true, user, orders });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   PUT /api/admin/users/:id/toggle
//  @access  Admin
//  Activate or deactivate a user account
// ============================================================
const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    // Prevent admin from deactivating themselves
    if (user._id.toString() === req.user._id.toString()) {
      res.status(400);
      throw new Error("You cannot deactivate your own account");
    }

    user.isActive = !user.isActive;
    await user.save();

    const action = user.isActive ? "activated" : "deactivated";
    console.log(`👤 Admin ${req.user.email} ${action} user ${user.email}`);

    res.json({
      success: true,
      message: `User account ${action} successfully`,
      isActive: user.isActive,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   PUT /api/admin/users/:id/role
//  @access  Admin
//  Change a user's role (user ↔ admin)
// ============================================================
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!["user", "admin"].includes(role)) {
      res.status(400);
      throw new Error("Role must be 'user' or 'admin'");
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select("-password");

    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    res.json({ success: true, message: `Role updated to '${role}'`, user });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   GET /api/admin/orders
//  @access  Admin
//  Supports: ?status=paid|pending|failed  ?page=1 ?limit=20
// ============================================================
const getAllOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await Order.countDocuments(filter);

    const orders = await Order.find(filter)
      .populate("user", "name email phone")
      .populate("product", "name game image")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({
      success: true,
      count:   orders.length,
      total,
      page:    Number(page),
      pages:   Math.ceil(total / Number(limit)),
      orders,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   GET /api/admin/orders/:id
//  @access  Admin
// ============================================================
const getOrderByIdAdmin = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("user", "name email phone")
      .populate("product", "name game image packs");

    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   PUT /api/admin/orders/:id/status
//  @access  Admin
//  Body: { status, adminNote }
// ============================================================
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, adminNote } = req.body;
    const validStatuses = ["pending", "paid", "processing", "completed", "failed", "refunded"];

    if (!status || !validStatuses.includes(status)) {
      res.status(400);
      throw new Error(`Status must be one of: ${validStatuses.join(", ")}`);
    }

    const update = { status };
    if (adminNote !== undefined) update.adminNote = adminNote;

    const order = await Order.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate("user", "name email");

    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    console.log(`📋 Admin ${req.user.email} updated order ${order._id} → ${status}`);

    res.json({ success: true, message: "Order status updated", order });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   DELETE /api/admin/orders/:id
//  @access  Admin
//  Hard delete — only use for test/cleanup
// ============================================================
const deleteOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    // Only allow deletion of failed/refunded orders
    if (!["failed", "refunded"].includes(order.status)) {
      res.status(400);
      throw new Error("Only failed or refunded orders can be deleted");
    }

    await order.deleteOne();

    res.json({ success: true, message: "Order deleted" });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   GET /api/admin/analytics
//  @access  Admin
//  Revenue breakdown by game + daily revenue for last 30 days
// ============================================================
const getAnalytics = async (req, res, next) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [revenueByGame, dailyRevenue, topProducts] = await Promise.all([
      // Revenue grouped by game
      Order.aggregate([
        { $match: { status: "paid" } },
        { $group: { _id: "$game", revenue: { $sum: "$price" }, count: { $sum: 1 } } },
        { $sort: { revenue: -1 } },
      ]),

      // Daily revenue last 30 days
      Order.aggregate([
        {
          $match: {
            status:    "paid",
            createdAt: { $gte: thirtyDaysAgo },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            revenue: { $sum: "$price" },
            orders:  { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Top 5 products by order count
      Order.aggregate([
        { $match: { status: "paid", product: { $ne: null } } },
        { $group: { _id: "$product", count: { $sum: 1 }, revenue: { $sum: "$price" } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
        { $lookup: { from: "products", localField: "_id", foreignField: "_id", as: "product" } },
        { $unwind: "$product" },
        { $project: { "product.name": 1, "product.game": 1, count: 1, revenue: 1 } },
      ]),
    ]);

    res.json({
      success: true,
      analytics: { revenueByGame, dailyRevenue, topProducts },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboard,
  getAllUsers,
  getUserById,
  toggleUserStatus,
  updateUserRole,
  getAllOrders,
  getOrderByIdAdmin,
  updateOrderStatus,
  deleteOrder,
  getAnalytics,
};
