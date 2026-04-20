// ============================================================
//  controllers/paymentController.js  — Razorpay Integration
// ============================================================

const crypto          = require("crypto");
const razorpay        = require("../config/razorpay");
const Order           = require("../models/Order");
const User            = require("../models/User");
const { sendOrderNotification } = require("../utils/whatsapp");

// ============================================================
//  @route   POST /api/payment/create-razorpay-order
//  @access  Private
//  Body: { orderId }  — internal MongoDB order ID
// ============================================================
const createRazorpayOrder = async (req, res, next) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      res.status(400);
      throw new Error("orderId is required");
    }

    // Fetch our internal order
    const order = await Order.findOne({
      _id:    orderId,
      user:   req.user._id,
      status: "pending",
    });

    if (!order) {
      res.status(404);
      throw new Error("Order not found or already processed");
    }

    // Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount:   Math.round(order.price * 100), // Razorpay expects paise
      currency: "INR",
      receipt:  `nemexis_${order._id}`,
      notes: {
        orderId:  order._id.toString(),
        game:     order.game,
        playerId: order.playerId,
      },
    });

    // Save Razorpay order ID in our order
    order.razorpayOrderId = razorpayOrder.id;
    await order.save();

    console.log(`💳 Razorpay order created: ${razorpayOrder.id}`);

    res.json({
      success:        true,
      razorpayOrderId: razorpayOrder.id,
      amount:          razorpayOrder.amount,
      currency:        razorpayOrder.currency,
      keyId:           process.env.RAZORPAY_KEY_ID, // send to frontend
      order,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   POST /api/payment/verify
//  @access  Private
//  Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId }
// ============================================================
const verifyPayment = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !orderId) {
      res.status(400);
      throw new Error("All payment verification fields are required");
    }

    // ── Signature verification ────────────────────────────
    // Razorpay signs: razorpay_order_id + "|" + razorpay_payment_id
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const isValid = expectedSignature === razorpay_signature;

    // Fetch our internal order
    const order = await Order.findById(orderId).populate("user", "email name");

    if (!order) {
      res.status(404);
      throw new Error("Order not found");
    }

    if (!isValid) {
      // Mark as failed
      order.status = "failed";
      await order.save();

      console.warn(`⚠️  Payment signature mismatch for order ${orderId}`);
      return res.status(400).json({
        success: false,
        message: "Payment verification failed — invalid signature",
      });
    }

    // ── Payment is valid — update order ──────────────────
    order.status             = "paid";
    order.razorpayPaymentId  = razorpay_payment_id;
    order.razorpaySignature  = razorpay_signature;
    await order.save();

    console.log(`✅ Payment verified for order ${orderId}`);

    // ── Send WhatsApp notification to admin ───────────────
    await sendOrderNotification({
      game:     order.game,
      playerId: order.playerId,
      pack:     order.selectedPack.amount,
      price:    order.selectedPack.price,
      email:    order.user?.email || "N/A",
      orderId:  order._id.toString(),
    });

    res.json({
      success: true,
      message: "Payment verified successfully",
      order,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================
//  @route   POST /api/payment/webhook
//  @access  Public (Razorpay webhook — verify signature)
// ============================================================
const razorpayWebhook = async (req, res, next) => {
  try {
    const webhookSecret    = process.env.RAZORPAY_WEBHOOK_SECRET;
    const receivedSignature = req.headers["x-razorpay-signature"];

    if (webhookSecret) {
      const expectedSignature = crypto
        .createHmac("sha256", webhookSecret)
        .update(JSON.stringify(req.body))
        .digest("hex");

      if (expectedSignature !== receivedSignature) {
        return res.status(400).json({ success: false, message: "Invalid webhook signature" });
      }
    }

    const event   = req.body.event;
    const payload = req.body.payload;

    if (event === "payment.captured") {
      const razorpayOrderId = payload?.payment?.entity?.order_id;
      if (razorpayOrderId) {
        await Order.findOneAndUpdate(
          { razorpayOrderId },
          { status: "paid" }
        );
        console.log(`🔔 Webhook: payment.captured for Razorpay order ${razorpayOrderId}`);
      }
    }

    if (event === "payment.failed") {
      const razorpayOrderId = payload?.payment?.entity?.order_id;
      if (razorpayOrderId) {
        await Order.findOneAndUpdate(
          { razorpayOrderId },
          { status: "failed" }
        );
        console.log(`🔔 Webhook: payment.failed for Razorpay order ${razorpayOrderId}`);
      }
    }

    res.json({ success: true, received: true });
  } catch (error) {
    next(error);
  }
};

module.exports = { createRazorpayOrder, verifyPayment, razorpayWebhook };
