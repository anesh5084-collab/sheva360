require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

async function main() {
  const username = String(process.env.ADMIN_USERNAME || "admin1").trim();
  const password = process.env.ADMIN_PASSWORD;

  if (!password || password.length < 12) {
    throw new Error("Set ADMIN_PASSWORD to a strong password of at least 12 characters before running this script.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const existing = await User.findOne({ username }).select("_id").lean();

  if (existing) {
    throw new Error(`User "${username}" already exists. No changes were made.`);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await User.create({
    username,
    passwordHash,
    role: "admin",
    fullName: "Seva360 Administrator",
    isActive: true,
    allowedForMap: false
  });

  console.log(`Admin account "${username}" created successfully.`);
}

main()
  .catch((error) => {
    console.error("Admin creation failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
