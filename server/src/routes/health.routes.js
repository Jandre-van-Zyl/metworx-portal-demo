import express from "express";

const router = express.Router();

//Simple health check route
router.get("/", (_req, res) => {
    res.json({ status: "ok" });
});

export default router;