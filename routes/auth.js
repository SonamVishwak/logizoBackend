// routes/authRoutes.js
import express from "express";
import {
  startSignup,
  verifyOtp,
  setupProfile,
  uploadKyc,
  resendOtp,
  login,
  verifyDeviceOtp,
  logout,
  forgotPassword,
  verifyPasswordOtp,
  resetPassword,
  adminLogin,
  simpleLogin,
} from "../controllers/authController.js";
import uploadProfile from "../middleware/uploadProfile.js";
import uploadKycMiddleware from "../middleware/upload.js";
import authMiddleware from "../middleware/authMiddleware.js";
const router = express.Router();

// 1️⃣ Email verification / start signup
router.post("/email-verification", startSignup);

// 2️⃣ Verify OTP
router.post("/verify-otp", verifyOtp);

// 3️⃣ Setup profile (username, fullName, phone, aadhar, password, optional profile image)
router.post("/profile", uploadProfile.single("profileImage"), setupProfile);

// 4️⃣ Upload KYC document (type, number, file)
router.post(
  "/kyc-verification",
  uploadKycMiddleware.single("documentImage"),
  uploadKyc
);

router.post("/resend-otp", resendOtp);

router.post("/login", login);
router.post("/verify-device-otp", verifyDeviceOtp);
router.post("/logout", authMiddleware, logout);
router.post("/forgot-password", forgotPassword); // Step 1
router.post("/verify-password-otp", verifyPasswordOtp); // Step 2
router.post("/reset-password", resetPassword); // Step 3
router.post("/admin-login", adminLogin);
router.post("/simple-login", simpleLogin);
export default router;
