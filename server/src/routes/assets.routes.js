import express from "express";
import { 
  getAssets, 
  getAsset, 
  createAsset, 
  updateAsset, 
  deleteAsset,
  checkoutAsset,
  returnAsset,
  exportAssetsCsv,
  exportAssetsPdf,
  generateAssetPrintSlip
} from "../controllers/assets.controller.js";
import { auth } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";
import upload from "../middleware/upload.js";

const router = express.Router();

// All routes require authentication
router.use(auth);

// GET /api/assets - All roles can list (with site scoping)
router.get("/", getAssets);

// GET /api/assets/:id - All roles can read (with site access check)
router.get("/:id", getAsset);

// POST /api/assets - Only admin/site_admin can create
router.post("/", requireRole('admin', 'site_admin'), upload.single('file'), createAsset);

// PUT /api/assets/:id - Only admin/site_admin can update
router.put("/:id", requireRole('admin', 'site_admin'), upload.single('file'), updateAsset);

// DELETE /api/assets/:id - Only admin/site_admin can delete
router.delete("/:id", requireRole('admin', 'site_admin'), deleteAsset);

// POST /api/assets/:id/checkout - Users can checkout assets
router.post("/:id/checkout", checkoutAsset);

// POST /api/assets/:id/return - Users can return assets
router.post("/:id/return", returnAsset);

// Export routes - All authenticated users can export
router.get("/export/csv", exportAssetsCsv);
router.get("/export/pdf", exportAssetsPdf);

// Print slip route
router.get("/:id/print-slip", generateAssetPrintSlip);

export default router;