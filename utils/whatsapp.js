// ============================================================
//  utils/whatsapp.js  — Twilio WhatsApp Notification Utility
// ============================================================

const twilio = require("twilio");

/**
 * Sends a WhatsApp notification to the admin when a new order is paid.
 *
 * @param {Object} orderDetails
 * @param {string} orderDetails.game       - Name of the game
 * @param {string} orderDetails.playerId   - In-game player ID
 * @param {string} orderDetails.pack       - Selected pack label (e.g. "100 Diamonds")
 * @param {number} orderDetails.price      - Amount paid in ₹
 * @param {string} orderDetails.email      - Buyer's email address
 * @param {string} orderDetails.orderId    - Internal MongoDB order ID
 * @returns {Promise<void>}
 */
const sendOrderNotification = async (orderDetails) => {
  const { game, playerId, pack, price, email, orderId } = orderDetails;

  // Validate Twilio env vars are present
  if (
    !process.env.TWILIO_ACCOUNT_SID ||
    !process.env.TWILIO_AUTH_TOKEN ||
    !process.env.TWILIO_WHATSAPP_FROM ||
    !process.env.ADMIN_WHATSAPP_TO
  ) {
    console.warn("⚠️  WhatsApp notification skipped — Twilio env vars missing.");
    return;
  }

  try {
    const client = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );

    // ── Compose the message ────────────────────────────────
    const message =
      `🔥 NEW ORDER - NEMEXIS\n\n` +
      `🎮 Game: ${game}\n` +
      `🆔 Player ID: ${playerId}\n` +
      `💎 Pack: ${pack}\n` +
      `💰 Price: ₹${price}\n` +
      `👤 User Email: ${email}\n` +
      `🧾 Order ID: ${orderId}\n\n` +
      `Status: PAID ✅`;

    const response = await client.messages.create({
      from: process.env.TWILIO_WHATSAPP_FROM,
      to:   process.env.ADMIN_WHATSAPP_TO,
      body: message,
    });

    console.log(`✅ WhatsApp notification sent. SID: ${response.sid}`);
  } catch (error) {
    // Don't crash the order flow if WhatsApp fails
    console.error(`❌ WhatsApp notification failed: ${error.message}`);
  }
};

module.exports = { sendOrderNotification };
