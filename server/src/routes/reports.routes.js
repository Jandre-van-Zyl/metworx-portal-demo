import express from "express";
import {
  birthdaysReport,
  photoReport,
  profileReport,
  focusReports,
  planningCsvReport,
  planningPdfReport,
} from "../controllers/reports.controller.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

// All report routes require authentication
router.use(auth);

// ===== FOCUS INTERVIEWS REPORTS =====

// GET /api/reports/focus/birthdays - Birthday report for focus interviews
router.get("/focus/birthdays", birthdaysReport);

// GET /api/reports/focus/photos - Photo report for focus interviews
router.get("/focus/photos", photoReport);

// GET /api/reports/focus/profile/:id - Profile report for focus interviews
router.get("/focus/profile/:id", profileReport);

// GET /api/reports/focus - Combined focus reports endpoint
router.get("/focus", focusReports);

// ===== PLANNING REPORTS =====

// GET /api/reports/planning/csv - CSV export for planning data
router.get("/planning/csv", planningCsvReport);

// GET /api/reports/planning/pdf - PDF export for planning data  
router.get("/planning/pdf", planningPdfReport);

// ===== FUTURE REPORT EXTENSIONS =====
// Additional report types can be added here for other modules
// Example:
// router.get("/assets/overdue", assetsOverdueReport);
// router.get("/library/checkouts", libraryCheckoutsReport);

export default router;
