import express from "express";
import {
  getAllUserRanks,
  getPrimeReferralsLevel,
} from "../controllers/rankController.js";

const router = express.Router();

router.get("/", getAllUserRanks);
router.get("/:userId/prime-referrals", getPrimeReferralsLevel);
export default router;
