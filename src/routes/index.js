import { Router } from "express";
import authRouter from "../auth/auth.routes.js";
import prisma from "../db/prisma.js";

const router = Router();

// ── Health check ─────────────────────────────────────────────────────
router.get("/health", (_req, res) => {
  res.json({ success: true, message: "API is running" });
});

// Database readiness check
router.get("/health/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      success: true,
      message: "API and database are ready",
    });
  } catch {
    res.status(503).json({
      success: false,
      message: "Database is unavailable",
    });
  }
});

// ── Feature routers ──────────────────────────────────────────────────
router.use("/auth", authRouter);

export default router;
