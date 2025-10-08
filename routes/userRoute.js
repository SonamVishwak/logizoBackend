// routes/authRoutes.js
import express from "express";
import {
  deleteUser,
  getUsersByStatus,
  updateUserStatus,
  userDetail,
  getReferralCount,
  updateUser,
  updatePassword,
  getPrimeMemberData,
} from "../controllers/userController.js";
import uploadKyc from "../middleware/uploadKyc.js";
const router = express.Router();
router.get("/", getUsersByStatus);
router.get("/request", getUsersByStatus);
router.get("/rejected", getUsersByStatus);
router.put("/update-status", updateUserStatus);
router.get("/membership-data", getPrimeMemberData);
router.delete("/:id", deleteUser);
router.get("/:id", userDetail);
router.get("/referrals/:userId", getReferralCount);

router.put(
  "/:id",
  uploadKyc.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "documentImage", maxCount: 1 },
  ]),
  updateUser
);

router.put("/password/:id", updatePassword);
export default router;
