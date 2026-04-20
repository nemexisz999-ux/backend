// ============================================================
//  controllers/productController.js  — Product CRUD
// ============================================================

const Product = require("../models/Product");

// ============================================================
//  @route   GET /api/products
//  @access  Public
// ============================================================
const getAllProducts = async (req, res, next) => {
  try {
    const { game, category, featured } = req.query;
    const { showAll } = req.query;
    // showAll=true is set internally by admin routes to bypass isActive filter
    const filter = showAll === "true" ? {} : { isActive: true };

    if (game)     filter.game     = new RegExp(game, "i");
    if (category) filter.category = category;
    if (featured) filter.featured = featured === "true";

    const products = await Product.find(filter).sort({ createdAt: -1 });

    res.json({
      success: true,
      count:   products.length,
      products,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   GET /api/products/:id
//  @access  Public
// ============================================================
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      _id:      req.params.id,
      isActive: true,
    });

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    res.json({ success: true, product });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   POST /api/products
//  @access  Admin
// ============================================================
const createProduct = async (req, res, next) => {
  try {
    const { name, game, image, description, category, packs, featured } = req.body;

    if (!name || !game || !packs || packs.length === 0) {
      res.status(400);
      throw new Error("name, game, and at least one pack are required");
    }

    const product = await Product.create({
      name, game, image, description, category, packs, featured,
    });

    console.log(`📦 Product created: ${name}`);

    res.status(201).json({
      success: true,
      message: "Product created",
      product,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   PUT /api/products/:id
//  @access  Admin
// ============================================================
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    res.json({ success: true, message: "Product updated", product });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   DELETE /api/products/:id
//  @access  Admin
// ============================================================
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      res.status(404);
      throw new Error("Product not found");
    }

    // Soft delete — just mark inactive
    product.isActive = false;
    await product.save();

    res.json({ success: true, message: "Product removed" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
