import express from "express";
import {
  getReferralTransactions,
  getSelfReferrals,
  getTeamReferrals,
  getLeaderboard,
  getTeamByLevel,
} from "../controllers/getReferralTransactions.js";

const router = express.Router();

router.get("/:userId", getReferralTransactions);
// Self referrals
router.get("/self/:userId", getSelfReferrals);

// Team referrals
router.get("/team/:userId", getTeamReferrals);

router.get("/:userId/level/:level", getTeamByLevel);
router.get("/", async (req, res) => {
  try {
    const { type = "refer", period = "daily" } = req.query;

    const leaderboard = await getLeaderboard(type, period);

    res.json({ success: true, leaderboard });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ success: false, message: err.message || "Server Error" });
  }
});
export default router;
