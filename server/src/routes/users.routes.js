import express from "express";
import { createUser, getUsers, updateUser } from "../controllers/users.controller.js";
import { auth } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";

const router = express.Router();

// All routes require authentication
router.use(auth);

// Only admin can create users
router.post("/", requireRole('admin'), createUser);

// Admin and site managers can view users
router.get("/", requireRole('admin', 'site_admin'), getUsers);

// Admin can update any user, site managers can only update users in their sites
router.put("/:id", requireRole('admin', 'site_admin'), updateUser);

export default router;