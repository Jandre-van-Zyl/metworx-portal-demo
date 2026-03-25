/**
 * Stats Routes
 * GET /api/stats — dashboard headline counts and recent activity
 */
import express from "express";
import { getStats } from "../controllers/stats.controller.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

router.use(auth);
router.get("/", getStats);

export default router;
