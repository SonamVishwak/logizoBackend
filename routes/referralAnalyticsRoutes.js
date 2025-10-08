import express from "express";
import {
  getTopReferrers,
  getTopPrimeReferrers,
} from "../controllers/referralAnalyticsController.js";

const router = express.Router();

router.get("/top-referrers", getTopReferrers);
router.get("/top-prime-referrers", getTopPrimeReferrers);

export default router;
