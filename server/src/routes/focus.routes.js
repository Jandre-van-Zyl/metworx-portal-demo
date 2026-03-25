import express from "express";
import {
  listInterviewees,
  getInterviewee,
  createInterviewee,
  updateInterviewee,
  deleteInterviewee,
  uploadPhoto,
  getLatestInterviewees,
} from "../controllers/focus.controller.js";
import {
  birthdaysReport,
  photoReport,
  profileReport,
  focusReports,
} from "../controllers/reports.controller.js";
import { auth } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";
import { uploadFocus } from "../middleware/upload.js";

const router = express.Router();

// All routes require authentication
router.use(auth);

// GET /api/focus - All roles can list interviewees (with site scoping)
router.get("/", listInterviewees);

// GET /api/focus/latest - All roles can get latest interviewees
router.get("/latest", getLatestInterviewees);

// ===== REPORT ROUTES — must come before /:id to avoid shadowing =====

// GET /api/focus/reports/birthdays
router.get("/reports/birthdays", birthdaysReport);

// GET /api/focus/reports/photos
router.get("/reports/photos", photoReport);

// GET /api/focus/reports/profile/:id
router.get("/reports/profile/:id", profileReport);

// GET /api/focus/reports - Combined reports endpoint
router.get("/reports", focusReports);

// ===== CRUD ROUTES =====

// GET /api/focus/:id - All roles can read interviewee (with site access check)
router.get("/:id", getInterviewee);

// POST /api/focus - Only admin/site_admin can create interviewee
router.post("/", requireRole("admin", "site_admin"), createInterviewee);

// PUT /api/focus/:id - Only admin/site_admin can update interviewee
router.put("/:id", requireRole("admin", "site_admin"), updateInterviewee);

// DELETE /api/focus/:id - Only admin/site_admin can delete interviewee (soft delete)
router.delete("/:id", requireRole("admin", "site_admin"), deleteInterviewee);

// POST /api/focus/:id/photo - Only admin/site_admin can upload photos
// Field name "photo" matches what the frontend sends via FormData
router.post(
  "/:id/photo",
  requireRole("admin", "site_admin"),
  uploadFocus.single("photo"),
  uploadPhoto
);

export default router;
