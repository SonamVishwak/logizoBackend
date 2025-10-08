// routes/membershipRoutes.js
import express from "express";
import {
  createMembershipOrder,
  verifyMembershipPayment,
} from "../controllers/membershipController.js";

const router = express.Router();

// Membership purchase flow
router.post("/order", createMembershipOrder);
router.post("/verify", verifyMembershipPayment);

export default router;
