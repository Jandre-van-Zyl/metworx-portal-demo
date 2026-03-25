import mongoose from "mongoose";
import User from "../models/User.js"; // Should be default export
import { AuthService } from "../services/auth.service.js";

const seedAdmin = async () => {
  try {
    const adminExists = await User.findOne({ email: "admin@example.com" });

    if (!adminExists) {
      const passwordHash = await AuthService.hashPassword("admin123");

      await User.create({
        name: "System Administrator",
        email: "admin@example.com",
        passwordHash,
        role: "admin",
        active: true,
      });

      console.log("✅ Admin user created: admin@example.com / admin123");
    } else {
      console.log("ℹ️  Admin user already exists");
    }
  } catch (error) {
    console.error("❌ Error seeding admin:", error);
  }
};

export default seedAdmin;
