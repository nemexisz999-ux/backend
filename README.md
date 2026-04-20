# 🔥 NEMEXIS — Backend API

> **Premium Gaming Recharge Platform**  
> Node.js · Express · MongoDB · Razorpay · Twilio WhatsApp

---

## 📁 Project Structure

```
server/
├── config/
│   ├── db.js                  # MongoDB connection
│   └── razorpay.js            # Razorpay instance
├── controllers/
│   ├── authController.js      # Register, login, profile
│   ├── productController.js   # Product CRUD
│   ├── cartController.js      # Cart operations
│   ├── orderController.js     # Order creation & retrieval
│   ├── paymentController.js   # Razorpay + payment verify
│   └── adminController.js     # Admin panel APIs
├── models/
│   ├── User.js                # User schema
│   ├── Product.js             # Product + packs schema
│   ├── Order.js               # Order schema
│   └── Cart.js                # Cart schema
├── routes/
│   ├── authRoutes.js
│   ├── productRoutes.js
│   ├── cartRoutes.js
│   ├── orderRoutes.js
│   ├── paymentRoutes.js
│   └── adminRoutes.js
├── middleware/
│   ├── authMiddleware.js      # JWT protect guard
│   ├── adminMiddleware.js     # Admin role guard
│   └── errorMiddleware.js     # Global error handler
├── utils/
│   └── whatsapp.js            # Twilio WhatsApp notifications
├── seeder.js                  # DB seeder (products + admin)
├── server.js                  # Entry point
├── package.json
├── .env                       # Environment variables
└── .gitignore
```

---

## ⚡ Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Edit `.env` with your credentials:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/nemexis
JWT_SECRET=your_strong_secret_here

RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxxxxxx

TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
ADMIN_WHATSAPP_TO=whatsapp:+91XXXXXXXXXX

ADMIN_EMAIL=admin@nemexis.com
ADMIN_PASSWORD=Admin@1234
```

### 3. Seed the database

```bash
node seeder.js
```

This creates:
- 7 sample game products (Free Fire, PUBG, MLBB, CODM, COC, Valorant)
- 1 admin user with the credentials in your `.env`

### 4. Start the server

```bash
# Production
node server.js

# Development (auto-restart)
npm run dev
```

---

## 🔐 Authentication

All protected routes require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <your_jwt_token>
```

---

## 📡 Complete API Reference

### Auth  `/api/auth`

| Method | Endpoint | Auth | Body | Description |
|--------|----------|------|------|-------------|
| POST | `/register` | Public | `{ name, email, password, phone? }` | Create account |
| POST | `/login` | Public | `{ email, password }` | Login → JWT |
| GET | `/me` | User | — | Get own profile |
| PUT | `/update-profile` | User | `{ name?, phone? }` | Edit profile |
| PUT | `/change-password` | User | `{ currentPassword, newPassword }` | Change password |

---

### Products  `/api/products`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Public | List products. Query: `?game=` `?category=` `?featured=true` |
| GET | `/:id` | Public | Get single product |
| POST | `/` | Admin | Create product |
| PUT | `/:id` | Admin | Update product |
| DELETE | `/:id` | Admin | Soft-delete product |

**Create/Update Product Body:**
```json
{
  "name": "Free Fire Diamonds",
  "game": "Free Fire",
  "category": "diamonds",
  "featured": true,
  "image": "https://...",
  "description": "Instant top-up",
  "packs": [
    { "amount": "100 Diamonds", "price": 80 },
    { "amount": "310 Diamonds", "price": 240 }
  ]
}
```

---

### Cart  `/api/cart`

| Method | Endpoint | Auth | Body | Description |
|--------|----------|------|------|-------------|
| GET | `/` | User | — | Get cart with totals |
| POST | `/add` | User | `{ productId, packId, playerId }` | Add item |
| PUT | `/update/:itemId` | User | `{ quantity?, playerId? }` | Update item |
| DELETE | `/remove/:itemId` | User | — | Remove one item |
| DELETE | `/clear` | User | — | Empty cart |

---

### Orders  `/api/orders`

| Method | Endpoint | Auth | Body | Description |
|--------|----------|------|------|-------------|
| POST | `/create` | User | `{ productId, packId, playerId }` | Create pending order |
| GET | `/my-orders` | User | — | Order history |
| GET | `/:id` | User | — | Single order detail |

---

### Payment  `/api/payment`

| Method | Endpoint | Auth | Body | Description |
|--------|----------|------|------|-------------|
| POST | `/create-razorpay-order` | User | `{ orderId }` | Init Razorpay order |
| POST | `/verify` | User | See below | Verify payment |
| POST | `/webhook` | Public | Razorpay payload | Webhook handler |

**Verify Payment Body:**
```json
{
  "orderId": "mongo_order_id",
  "razorpay_order_id": "order_xxx",
  "razorpay_payment_id": "pay_xxx",
  "razorpay_signature": "signature_string"
}
```

---

### Admin  `/api/admin`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard` | Stats: users, orders, revenue |
| GET | `/analytics` | Revenue by game, daily chart, top products |
| GET | `/users` | All users (`?role=` `?search=`) |
| GET | `/users/:id` | User detail + their orders |
| PUT | `/users/:id/toggle` | Activate / deactivate account |
| PUT | `/users/:id/role` | Change role `{ role: "admin"\|"user" }` |
| GET | `/orders` | All orders (`?status=` `?page=` `?limit=`) |
| GET | `/orders/:id` | Order detail |
| PUT | `/orders/:id/status` | Update status + note |
| DELETE | `/orders/:id` | Hard delete (failed/refunded only) |
| GET | `/products` | All products (incl. inactive) |
| POST | `/products` | Create product |
| PUT | `/products/:id` | Update product |
| DELETE | `/products/:id` | Soft-delete product |

---

## 💳 Payment Flow

```
Frontend                          Backend
   │                                 │
   │  1. POST /api/orders/create     │
   │─────────────────────────────── ▶│  Creates pending order in MongoDB
   │◀───────────────────────────────│  Returns: { orderId }
   │                                 │
   │  2. POST /api/payment/          │
   │     create-razorpay-order       │
   │─────────────────────────────── ▶│  Creates Razorpay order (paise)
   │◀───────────────────────────────│  Returns: { razorpayOrderId, keyId, amount }
   │                                 │
   │  3. Open Razorpay SDK           │
   │     (in browser/app)            │
   │                                 │
   │  4. User completes payment      │
   │     Razorpay returns:           │
   │     razorpay_order_id           │
   │     razorpay_payment_id         │
   │     razorpay_signature          │
   │                                 │
   │  5. POST /api/payment/verify    │
   │─────────────────────────────── ▶│  Verifies HMAC signature
   │                                 │  Updates order → "paid"
   │                                 │  Sends WhatsApp alert to admin 📱
   │◀───────────────────────────────│  Returns: { success: true, order }
```

---

## 📱 WhatsApp Notification

When a payment is verified, an automatic WhatsApp message fires to your admin number:

```
🔥 NEW ORDER - NEMEXIS

🎮 Game: Free Fire
🆔 Player ID: 1234567890
💎 Pack: 310 Diamonds
💰 Price: ₹240
👤 User Email: user@example.com
🧾 Order ID: 64f1a2b3c4d5e6f7a8b9c0d1

Status: PAID ✅
```

> Powered by [Twilio Sandbox for WhatsApp](https://www.twilio.com/docs/whatsapp/sandbox).  
> For production, request a dedicated Twilio WhatsApp number.

---

## 🛡️ Security

- Passwords hashed with **bcryptjs** (salt rounds: 10)
- JWT tokens expire in **7 days** (configurable via `JWT_EXPIRE`)
- Razorpay payment signatures verified with **HMAC SHA-256**
- Role-based access: `user` vs `admin`
- Inactive accounts blocked at middleware level
- Soft-delete for products (no permanent data loss)
- All errors returned as structured JSON (never stack traces in production)

---

## 🗃️ Data Models

### User
```
name · email · password (hashed) · phone · role · isActive · timestamps
```

### Product
```
name · game · image · description · category · packs[{amount, price}] · featured · isActive · timestamps
```

### Order
```
user · game · playerId · product · selectedPack{amount, price} · price
status[pending|paid|processing|completed|failed|refunded]
razorpayOrderId · razorpayPaymentId · razorpaySignature · adminNote · timestamps
```

### Cart
```
user · items[{product, selectedPack{packId, amount, price}, quantity, playerId}] · timestamps
```

---

## 🔧 Scripts

| Command | Description |
|---------|-------------|
| `node server.js` | Start production server |
| `npm run dev` | Start with nodemon (auto-restart) |
| `node seeder.js` | Seed products + admin user |
| `node seeder.js --clear` | Clear products + non-admin users |

---

## 📦 Dependencies

| Package | Purpose |
|---------|---------|
| `express` | Web framework |
| `mongoose` | MongoDB ODM |
| `bcryptjs` | Password hashing |
| `jsonwebtoken` | JWT auth |
| `razorpay` | Payment gateway |
| `twilio` | WhatsApp notifications |
| `cors` | Cross-origin support |
| `dotenv` | Environment variables |
| `express-validator` | Input validation |

---

*Built for NEMEXIS — The Ultimate Gaming Recharge Platform* 🎮
