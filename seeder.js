// ============================================================
//  seeder.js  — Seed database with sample products + admin user
//
//  Usage:
//    node seeder.js          → seed everything
//    node seeder.js --clear  → wipe products & non-admin users
// ============================================================

const mongoose = require("mongoose");
const dotenv   = require("dotenv");
dotenv.config();

const connectDB = require("./config/db");
const User      = require("./models/User");
const Product   = require("./models/Product");

// ── Sample Product Data ──────────────────────────────────────
const sampleProducts = [
  // ── Free Fire ──────────────────────────────────────────────
  {
    name:        "Free Fire Diamonds",
    game:        "Free Fire",
    category:    "diamonds",
    featured:    true,
    image:       "https://cdn.nemexis.com/games/freefire.png",
    description: "Instantly top up your Free Fire Diamonds. Fastest delivery guaranteed.",
    packs: [
      { amount: "100 Diamonds",   price: 80   },
      { amount: "310 Diamonds",   price: 240  },
      { amount: "520 Diamonds",   price: 400  },
      { amount: "1060 Diamonds",  price: 800  },
      { amount: "2180 Diamonds",  price: 1600 },
      { amount: "5600 Diamonds",  price: 4000 },
    ],
  },
  {
    name:        "Free Fire Weekly Pass",
    game:        "Free Fire",
    category:    "subscription",
    featured:    false,
    image:       "https://cdn.nemexis.com/games/freefire-pass.png",
    description: "Get the Free Fire Weekly Membership Pass — daily diamonds for 7 days.",
    packs: [
      { amount: "Weekly Membership",  price: 80  },
      { amount: "Monthly Membership", price: 280 },
    ],
  },

  // ── PUBG Mobile ────────────────────────────────────────────
  {
    name:        "PUBG Mobile UC",
    game:        "PUBG Mobile",
    category:    "uc",
    featured:    true,
    image:       "https://cdn.nemexis.com/games/pubg.png",
    description: "Buy Unknown Cash (UC) for PUBG Mobile at the best prices.",
    packs: [
      { amount: "60 UC",    price: 75   },
      { amount: "300 UC",   price: 370  },
      { amount: "600 UC",   price: 740  },
      { amount: "1500 UC",  price: 1850 },
      { amount: "3000 UC",  price: 3700 },
      { amount: "6000 UC",  price: 7400 },
    ],
  },

  // ── Mobile Legends ─────────────────────────────────────────
  {
    name:        "Mobile Legends Diamonds",
    game:        "Mobile Legends",
    category:    "diamonds",
    featured:    true,
    image:       "https://cdn.nemexis.com/games/mobilelegends.png",
    description: "Recharge ML Diamonds directly into your account.",
    packs: [
      { amount: "50 Diamonds",    price: 45   },
      { amount: "100 Diamonds",   price: 90   },
      { amount: "250 Diamonds",   price: 220  },
      { amount: "500 Diamonds",   price: 440  },
      { amount: "1000 Diamonds",  price: 870  },
      { amount: "2000 Diamonds",  price: 1720 },
    ],
  },
  {
    name:        "Mobile Legends Weekly Diamond Pass",
    game:        "Mobile Legends",
    category:    "subscription",
    image:       "https://cdn.nemexis.com/games/ml-pass.png",
    description: "Get daily diamonds for a week with the Weekly Diamond Pass.",
    packs: [
      { amount: "Weekly Diamond Pass",  price: 90  },
      { amount: "Twilight Pass",        price: 270 },
    ],
  },

  // ── Call of Duty Mobile ────────────────────────────────────
  {
    name:        "COD Mobile CP",
    game:        "Call of Duty Mobile",
    category:    "cp",
    featured:    false,
    image:       "https://cdn.nemexis.com/games/codm.png",
    description: "Top up COD Points for Call of Duty Mobile.",
    packs: [
      { amount: "80 CP",    price: 75   },
      { amount: "400 CP",   price: 370  },
      { amount: "800 CP",   price: 730  },
      { amount: "2000 CP",  price: 1820 },
      { amount: "4000 CP",  price: 3640 },
    ],
  },

  // ── Clash of Clans ─────────────────────────────────────────
  {
    name:        "Clash of Clans Gems",
    game:        "Clash of Clans",
    category:    "other",
    featured:    false,
    image:       "https://cdn.nemexis.com/games/coc.png",
    description: "Instantly recharge Clash of Clans Gems.",
    packs: [
      { amount: "80 Gems",    price: 60   },
      { amount: "500 Gems",   price: 330  },
      { amount: "1200 Gems",  price: 790  },
      { amount: "2500 Gems",  price: 1650 },
      { amount: "6500 Gems",  price: 4100 },
    ],
  },

  // ── Valorant ───────────────────────────────────────────────
  {
    name:        "Valorant Points",
    game:        "Valorant",
    category:    "coins",
    featured:    true,
    image:       "https://cdn.nemexis.com/games/valorant.png",
    description: "Buy Valorant Points (VP) for skins, battle pass & more.",
    packs: [
      { amount: "475 VP",   price: 350  },
      { amount: "1000 VP",  price: 700  },
      { amount: "2050 VP",  price: 1400 },
      { amount: "3650 VP",  price: 2450 },
      { amount: "5350 VP",  price: 3500 },
    ],
  },
];

// ── Seeder Functions ─────────────────────────────────────────
const seedData = async () => {
  await connectDB();

  try {
    const args = process.argv.slice(2);

    if (args.includes("--clear")) {
      // ── Clear mode ─────────────────────────────────────────
      await Product.deleteMany({});
      await User.deleteMany({ role: "user" });
      console.log("🗑️  Cleared all products and non-admin users");
      await mongoose.disconnect();
      process.exit(0);
    }

    // ── Seed mode ──────────────────────────────────────────────
    // Remove existing products
    await Product.deleteMany({});
    console.log("🗑️  Cleared old products");

    // Insert fresh products
    const inserted = await Product.insertMany(sampleProducts);
    console.log(`✅ Seeded ${inserted.length} products`);

    // Create admin if not exists
    const adminEmail = process.env.ADMIN_EMAIL || "admin@nemexis.com";
    const existingAdmin = await User.findOne({ email: adminEmail });

    if (!existingAdmin) {
      await User.create({
        name:     "NEMEXIS Admin",
        email:    adminEmail,
        password: process.env.ADMIN_PASSWORD || "Admin@1234",
        role:     "admin",
        phone:    "+910000000000",
      });
      console.log("\n✅ Admin user created:");
      console.log(`   📧 Email:    ${adminEmail}`);
      console.log(`   🔑 Password: ${process.env.ADMIN_PASSWORD || "Admin@1234"}`);
      console.log("   ⚠️  Change the password after first login!\n");
    } else {
      console.log(`ℹ️  Admin already exists: ${adminEmail}`);
    }

    // Print summary
    console.log("\n📦 Products seeded:");
    sampleProducts.forEach((p) => {
      console.log(`   • ${p.game} — ${p.name} (${p.packs.length} packs)`);
    });

    console.log("\n🎉 Seeding complete!\n");
  } catch (error) {
    console.error("❌ Seeder failed:", error.message);
  } finally {
    await mongoose.disconnect();
    process.exit();
  }
};

seedData();
