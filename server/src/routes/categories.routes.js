import express from "express";
import { 
  getCategories, 
  createCategory, 
  updateCategory, 
  deleteCategory,
  toggleCategory
} from "../controllers/categories.controller.js";
import { auth } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";

const router = express.Router();

// All routes require authentication
router.use(auth);

// GET /api/categories - All roles can list
router.get("/", getCategories);

// POST /api/categories - Only admin can create
router.post("/", requireRole('admin'), createCategory);

// PUT /api/categories/:id - Only admin can update
router.put("/:id", requireRole('admin'), updateCategory);

// DELETE /api/categories/:id - Only admin can delete (soft delete if referenced)
router.delete("/:id", requireRole('admin'), deleteCategory);

// PATCH /api/categories/:id/toggle - Only admin can toggle active status
router.patch("/:id/toggle", requireRole('admin'), toggleCategory);

export default router;