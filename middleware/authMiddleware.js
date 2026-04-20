// ============================================================
//  middleware/authMiddleware.js  — JWT Auth Guard
// ============================================================

const jwt  = require("jsonwebtoken");
const User = require("../models/User");

/**
 * protect
 * Verifies JWT token from Authorization header.
 * Attaches req.user for downstream controllers.
 */
const protect = async (req, res, next) => {
  let token;

  // Expect:  Authorization: Bearer <token>
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer ")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Not authorized — no token provided",
    });
  }

  try {
    // Verify and decode
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch user from DB (exclude password)
    req.user = await User.findById(decoded.id).select("-password");

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "User not found — token invalid",
      });
    }

    if (!req.user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Account has been deactivated",
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Token verification failed",
    });
  }
};

module.exports = { protect };
