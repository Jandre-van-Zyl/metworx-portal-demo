import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";

import "./config/env.js";
import connectDB from "./config/db.js";

// Routes
import userRoutes from "./routes/users.routes.js";
import authRoutes from "./routes/auth.routes.js";
import sitesRoutes from "./routes/sites.routes.js";
import categoriesRoutes from "./routes/categories.routes.js";
import assetsRoutes from "./routes/assets.routes.js";
import toolkitRoutes from "./routes/toolkit.routes.js";
import libraryRoutes from "./routes/library.routes.js";
import focusRoutes from "./routes/focus.routes.js";
import reportsRoutes from "./routes/reports.routes.js"; // NEW
import planningRoutes from "./routes/planning.routes.js"; // NEW

// Middleware
import errorHandler from "./middleware/error.js";
import { handleMulterError } from "./middleware/upload.js"; // NEW

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

connectDB();

const app = express();

// Security and performance middleware
app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(",") || "*",
    credentials: true,
  })
);
app.use(helmet());
app.use(compression());
app.use(morgan("dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Serve uploads statically
app.use(
  "/uploads",
  express.static(path.join(__dirname, "..", "public", "uploads"))
);

// Health route
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// API Routes
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/sites", sitesRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/assets", assetsRoutes);
app.use("/api/toolkit", toolkitRoutes);
app.use("/api/library", libraryRoutes);
app.use("/api/focus", focusRoutes);
app.use("/api/planning", planningRoutes); // NEW
app.use("/api/reports", reportsRoutes); // NEW

// Friendly root message
app.get("/", (_req, res) => {
  res.json({
    message: "Metworx Backend API Server is running! 🚀",
    version: "1.0.0",
    endpoints: {
      health: "/api/health",
      auth: "/api/auth",
      users: "/api/users",
      sites: "/api/sites",
      categories: "/api/categories",
      assets: "/api/assets",
      toolkit: "/api/toolkit",
      library: "/api/library",
      focus: "/api/focus",
      reports: "/api/reports", // NEW
    },
    documentation: "See API docs for detailed usage",
  });
});

// Multer error handling (must come before fallback)
app.use(handleMulterError); // NEW

// Fallback for missing routes
app.use((_req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Error handler (must be last)
app.use(errorHandler);

export default app;
