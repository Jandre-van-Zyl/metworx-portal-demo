import express from "express";
import { createSite, getSites, updateSite } from "../controllers/sites.controller.js";
import { auth } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";

const router = express.Router();

// All routes require authentication
router.use(auth);

// Only admin can create sites
router.post("/", requireRole('admin'), createSite);

// Admin and site managers can view sites
router.get("/", requireRole('admin', 'site_admin'), getSites);

// Only admin can update sites
router.put("/:id", requireRole('admin'), updateSite);

export default router;