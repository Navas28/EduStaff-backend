require("dotenv").config();

const connectDB = require("../config/db");
const User = require("../models/user.model");

const seedSuperAdmin = async () => {
  await connectDB();

  const email = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;
  const name = process.env.SUPER_ADMIN_NAME || "Super Admin";

  if (!email || !password) {
    console.error("Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD in .env before seeding");
    process.exit(1);
  }

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`Super Admin already exists: ${email}`);
    process.exit(0);
  }

  await User.create({
    name,
    email,
    password,
    isSuperAdmin: true,
    status: "ACTIVE",
  });

  console.log(`Super Admin created: ${email}`);
  process.exit(0);
};

seedSuperAdmin();
