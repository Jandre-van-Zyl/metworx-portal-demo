import express from "express";
import { 
  getLibraryItems, 
  getLibraryItem, 
  createLibraryItem, 
  updateLibraryItem, 
  deleteLibraryItem,
  checkoutLibraryItem,
  returnLibraryItem,
  exportLibraryCsv,
  exportLibraryPdf,
  generatePrintSlip
} from "../controllers/library.controller.js";
import { auth } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";

const router = express.Router();

// All routes require authentication
router.use(auth);

// GET /api/library - All roles can list (with site scoping)
router.get("/", getLibraryItems);

// GET /api/library/:id - All roles can read (with site access check)
router.get("/:id", getLibraryItem);

// POST /api/library - Only admin/site_admin can create
router.post("/", requireRole('admin', 'site_admin'), createLibraryItem);

// PUT /api/library/:id - Only admin/site_admin can update
router.put("/:id", requireRole('admin', 'site_admin'), updateLibraryItem);

// DELETE /api/library/:id - Only admin/site_admin can delete
router.delete("/:id", requireRole('admin', 'site_admin'), deleteLibraryItem);

// POST /api/library/:id/checkout - Users can checkout items
router.post("/:id/checkout", checkoutLibraryItem);

// POST /api/library/:id/return - Users can return items
router.post("/:id/return", returnLibraryItem);

// Export routes - All authenticated users can export
router.get("/export/csv", exportLibraryCsv);
router.get("/export/pdf", exportLibraryPdf);

// Print slip route
router.get("/:id/print-slip", generatePrintSlip);

export default router;