// server/src/routes/planning.routes.js

import express from "express";
import { 
  // Months
  listMonths, 
  getMonth, 
  createMonth, 
  updateMonth, 
  deleteMonth,
  
  // User Months
  listUserMonths,
  openMonthsForUser,
  closeMonthsForUser,
  
  // Fuel Transactions
  listFuel,
  getFuelTxn,
  createFuel,
  updateFuel,
  deleteFuel,
  
  // Allowance Transactions
  listAllowance,
  getAllowanceTxn,
  createAllowance,
  updateAllowance,
  deleteAllowance,
  
  // Other Transactions
  listOther,
  getOtherTxn,
  createOther,
  updateOther,
  deleteOther,
  
  // Copy Previous
  copyPreviousMonth
} from "../controllers/planning.controller.js";

import { auth } from "../middleware/auth.js";
import { requireRole } from "../middleware/rbac.js";

const router = express.Router();

// All routes require authentication
router.use(auth);

// ====== Planning Months Routes ======
// Only admin/site_admin can manage months
router.get("/months", listMonths);
router.get("/months/:id", getMonth);
router.post("/months", requireRole("admin", "site_admin"), createMonth);
router.patch("/months/:id", requireRole("admin", "site_admin"), updateMonth);
router.delete("/months/:id", requireRole("admin", "site_admin"), deleteMonth);

// ====== User Month Access Routes ======
// Only admin/site_admin can manage user month access
router.get("/user-months", requireRole("admin", "site_admin"), listUserMonths);
router.post("/user-months/open", requireRole("admin", "site_admin"), openMonthsForUser);
router.post("/user-months/close", requireRole("admin", "site_admin"), closeMonthsForUser);

// ====== Fuel Transaction Routes ======
// All authenticated users can access (with appropriate filters applied in controller)
router.get("/fuel", listFuel);
router.get("/fuel/:id", getFuelTxn);
router.post("/fuel", createFuel);
router.patch("/fuel/:id", updateFuel);
router.delete("/fuel/:id", deleteFuel);

// ====== Allowance Transaction Routes ======
router.get("/allowance", listAllowance);
router.get("/allowance/:id", getAllowanceTxn);
router.post("/allowance", createAllowance);
router.patch("/allowance/:id", updateAllowance);
router.delete("/allowance/:id", deleteAllowance);

// ====== Other Transaction Routes ======
router.get("/other", listOther);
router.get("/other/:id", getOtherTxn);
router.post("/other", createOther);
router.patch("/other/:id", updateOther);
router.delete("/other/:id", deleteOther);

// ====== Copy Previous Month Route ======
router.post("/copy-previous", copyPreviousMonth);

export default router;
