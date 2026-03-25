import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";

// Route imports
import userRoutes from "./src/routes/users.routes.js";
import authRoutes from "./src/routes/auth.routes.js";
import sitesRoutes from "./src/routes/sites.routes.js";
import categoriesRoutes from "./src/routes/categories.routes.js";
import assetsRoutes from "./src/routes/assets.routes.js";
import toolkitRoutes from "./src/routes/toolkit.routes.js";
import libraryRoutes from "./src/routes/library.routes.js";
import focusRoutes from "./src/routes/focus.routes.js"; // NEW IMPORT
import planningRoutes from "./src/routes/planning.routes.js";
import reportsRoutes from "./src/routes/reports.routes.js";
import statsRoutes from "./src/routes/stats.routes.js";

// Seed imports
import seedAdmin from "./src/seeds/seed-admin.js";
import seedSites from "./src/seeds/seed-sites.js";
import seedCategories from "./src/seeds/seed-categories.js";
import seedPlanningData from "./src/seeds/seed-planning.js";
import seedTestData from "./src/seeds/seed-test-data.js";

// Middleware
import errorHandler from "./src/middleware/error.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5001;

// Validate required environment variables
if (!process.env.MONGO_URI) {
  console.error("❌ MONGO_URI is required");
  process.exit(1);
}

if (!process.env.JWT_SECRET) {
  console.error("❌ JWT_SECRET is required");
  process.exit(1);
}

// Middleware
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",") || "*",
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));

// Serve uploaded files as static assets
app.use("/uploads", express.static(path.join(__dirname, "public/uploads")));

// Routes
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/sites", sitesRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/assets", assetsRoutes);
app.use("/api/toolkit", toolkitRoutes);
app.use("/api/library", libraryRoutes);
app.use("/api/focus", focusRoutes); // NEW USAGE
app.use("/api/planning", planningRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/stats", statsRoutes);

// Health route
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Friendly root message
app.get("/", (_req, res) => {
  res.json({
    message: "Metworx Backend API Server is running! 🚀",
    endpoints: {
      health: "/api/health",
      auth: "/api/auth",
      users: "/api/users",
      sites: "/api/sites",
      categories: "/api/categories",
      assets: "/api/assets",
      toolkit: "/api/toolkit",
      library: "/api/library",
      focus: "/api/focus", // NEW
      planning: "/api/planning",
      reports: "/api/reports",
    },
  });
});

// Error handler (must be last)
app.use(errorHandler);

// MongoDB connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("✅ Connected to MongoDB");

        // Seed data
    await seedAdmin();
    await seedSites();
    await seedCategories();
    await seedPlanningData();
    await seedTestData();

    app.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || "development"}`);
    });
  })
  .catch((error) => {
    console.error("❌ MongoDB Connection Error:", error);
    process.exit(1);
  });
