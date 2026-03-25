import express from "express";
import {
  getToolkitModules,
  getToolkitModule,
  createToolkitModule,
  updateToolkitModule,
  deleteToolkitModule,
  uploadFileToModule,
  deleteToolkitFile,
  downloadToolkitFile,
  getToolkitUploads,
} from "../controllers/toolkit.controller.js";
import { auth } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";
import { uploadToolkit } from "../middleware/upload.js";

const router = express.Router();

// All routes require authentication
router.use(auth);

// GET /api/toolkit - All roles can list (with site scoping)
router.get("/", getToolkitModules);

// GET /api/toolkit/uploads - All roles can list uploads (with site scoping)
router.get("/uploads", getToolkitUploads);

// GET /api/toolkit/modules/:id - All roles can read (with site access check)
router.get("/modules/:id", getToolkitModule);

// POST /api/toolkit/modules - Only admin/site_admin can create
router.post(
  "/modules",
  requireRole("admin", "site_admin"),
  createToolkitModule
);

// PUT /api/toolkit/modules/:id - Only admin/site_admin can update
router.put(
  "/modules/:id",
  requireRole("admin", "site_admin"),
  updateToolkitModule
);

// DELETE /api/toolkit/modules/:id - Only admin/site_admin can delete
router.delete(
  "/modules/:id",
  requireRole("admin", "site_admin"),
  deleteToolkitModule
);

// POST /api/toolkit/modules/:id/files - Only admin/site_admin can upload files
router.post(
  "/modules/:id/files",
  requireRole("admin", "site_admin"),
  uploadToolkit.array("files", 10),
  uploadFileToModule
);

// DELETE /api/toolkit/files/:fileId - Only admin/site_admin can delete files
router.delete(
  "/files/:fileId",
  requireRole("admin", "site_admin"),
  deleteToolkitFile
);

// GET /api/toolkit/files/:fileId/download - All roles can download (with site access check)
router.get("/files/:fileId/download", downloadToolkitFile);

export default router;
