import express from "express";
import { login, getMe } from "../controllers/auth.controller.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

router.post("/login", login);
router.get("/me", auth, getMe);
// JWT is stateless — logout is handled client-side by discarding the token
router.post("/logout", (_req, res) => res.json({ ok: true }));

export default router;