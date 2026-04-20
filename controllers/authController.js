// ============================================================
//  controllers/authController.js  — Register & Login
// ============================================================

const jwt  = require("jsonwebtoken");
const User = require("../models/User");

// ── Helper: generate JWT token ───────────────────────────────
const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  });

// ── Helper: build safe user object (no password) ─────────────
const safeUser = (user) => ({
  _id:       user._id,
  name:      user.name,
  email:     user.email,
  phone:     user.phone,
  role:      user.role,
  createdAt: user.createdAt,
});

// ============================================================
//  @route   POST /api/auth/register
//  @access  Public
// ============================================================
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    // Basic validation
    if (!name || !email || !password) {
      res.status(400);
      throw new Error("Name, email and password are required");
    }

    // Check for existing user
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      res.status(409);
      throw new Error("An account with this email already exists");
    }

    // Create user (password hashed via pre-save hook in model)
    const user = await User.create({ name, email, phone, password });

    console.log(`👤 New user registered: ${email}`);

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token:   generateToken(user._id),
      user:    safeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   POST /api/auth/login
//  @access  Public
// ============================================================
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400);
      throw new Error("Email and password are required");
    }

    // Fetch user WITH password field (select:false in model)
    const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

    if (!user || !(await user.matchPassword(password))) {
      res.status(401);
      throw new Error("Invalid email or password");
    }

    if (!user.isActive) {
      res.status(403);
      throw new Error("Your account has been deactivated");
    }

    console.log(`🔑 User logged in: ${email}`);

    res.json({
      success: true,
      message: "Login successful",
      token:   generateToken(user._id),
      user:    safeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   GET /api/auth/me
//  @access  Private
// ============================================================
const getMe = async (req, res, next) => {
  try {
    // req.user already set by protect middleware
    res.json({
      success: true,
      user:    safeUser(req.user),
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   PUT /api/auth/update-profile
//  @access  Private
// ============================================================
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, phone },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: "Profile updated",
      user:    safeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   PUT /api/auth/change-password
//  @access  Private
// ============================================================
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select("+password");

    if (!(await user.matchPassword(currentPassword))) {
      res.status(401);
      throw new Error("Current password is incorrect");
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe, updateProfile, changePassword };
