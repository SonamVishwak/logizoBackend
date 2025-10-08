import express from "express";
import { getDashboardOverview } from "../controllers/dashboardController.js";

const router = express.Router();

// GET /api/dashboard/overview
router.get("/overview", async (req, res) => {
  try {
    const data = await getDashboardOverview();
    res.status(200).json({ success: true, ...data });
  } catch (error) {
    console.error("Dashboard API error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
