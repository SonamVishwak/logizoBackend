// controllers/authController.js
import mongoose from "mongoose";
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import generateReferralCode from "../utils/referralGenerator.js";
import bcrypt from "bcryptjs";
import sendEmail from "../utils/sendEmail.js";
import TokenBlacklist from "../models/TokenBlacklist.js";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import Admin from "../models/Admin.js";
dotenv.config();

export async function startSignup(req, res) {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { email, referredCode } = req.body;

    // ✅ Check required fields
    if (!email || !referredCode) {
      return res.status(400).json({
        success: false,
        message: "Email and referral code are required",
      });
    }

    // ✅ Check if email already exists
    const exists = await User.findOne({ email }).session(session);
    if (exists) {
      return res
        .status(400)
        .json({ success: false, message: "Email already registered" });
    }

    // ✅ Check if referred code exists in DB
    const referredByUser = await User.findOne({
      referralCode: referredCode,
    }).session(session);

    if (!referredByUser) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid referral code" });
    }

    // ✅ Generate new referral code for this user
    const referralCode = await generateReferralCode("L", 6);

    // ✅ Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    const newUser = new User({
      email,
      referralCode,
      referredBy: referredByUser._id,
      otp,
      otpExpiry,
      isVerified: false,
      coins: 500,
      status: 0, // default deactive
      isPrime: 0, // default non-member
    });

    await newUser.save({ session });
    referredByUser.coins = (referredByUser.coins || 0) + 100; // 🎁 reward for referrer
    await referredByUser.save({ session });
    // ✅ Send OTP mail
    const html = `
      <h2>Email Verification</h2>
      <p>Your OTP is <b>${otp}</b>. It is valid for 10 minutes.</p>
    `;
    await sendEmail(email, "Verify your email", html);

    await session.commitTransaction();
    session.endSession();

    res.json({ success: true, message: "OTP sent", userId: newUser._id });
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    res.status(500).json({ success: false, error: err.message });
  }
}

function rewardForLevel(level) {
  if (level === 1) return 200;
  if (level === 2) return 25;
  if (level === 3) return 15;
  if (level >= 4 && level <= 20) return 5;
  return 0;
}

export async function verifyOtp(req, res) {
  try {
    const { userId, otp } = req.body;

    const user = await User.findById(userId);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    if (user.isVerified) {
      return res
        .status(400)
        .json({ success: false, message: "Already verified" });
    }

    if (user.otp !== otp || user.otpExpiry < Date.now()) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or expired OTP" });
    }

    user.isVerified = true;
    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    // ---------------------------
    // Referral reward distribution
    // ---------------------------
    let currentReferrer = user.referredBy
      ? await User.findById(user.referredBy)
      : null;
    let level = 1;

    while (currentReferrer && level <= 20) {
      const amount = rewardForLevel(level);
      if (amount > 0) {
        // Update wallet
        await User.updateOne(
          { _id: currentReferrer._id },
          { $inc: { walletBalance: amount } }
        );

        // Determine referral type
        const referralType = level === 1 ? "SELF" : "TEAM";

        // Create transaction
        await Transaction.create({
          user: currentReferrer._id,
          fromUser: user._id,
          amount,
          type: "REFERRAL",
          description: `Referral reward for level ${level} from ${user.email}`,
          level,
          referralType, // SELF or TEAM
        });
      }

      // Move up the referral chain
      if (!currentReferrer.referredBy) break;
      currentReferrer = await User.findById(currentReferrer.referredBy);
      level++;
    }

    res.json({ success: true, message: "OTP verified, account activated" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function setupProfile(req, res) {
  try {
    const { userId, fullName, phone, aadharNumber, password, gender, dob } =
      req.body;

    // Required fields
    if (!fullName || !phone || !aadharNumber || !password || !gender || !dob) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });
    }

    // Phone validation
    if (!/^\d{10}$/.test(phone)) {
      return res
        .status(400)
        .json({ success: false, message: "Phone must be exactly 10 digits" });
    }

    // Aadhar validation
    if (!/^\d{12}$/.test(aadharNumber)) {
      return res
        .status(400)
        .json({ success: false, message: "Aadhar must be exactly 12 digits" });
    }

    // Gender validation
    const allowedGenders = ["male", "female", "other"];
    if (!allowedGenders.includes(gender.toLowerCase())) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid gender value" });
    }

    // DOB validation (must be a valid date & user >= 18 years old)
    const birthDate = new Date(dob);
    if (isNaN(birthDate.getTime())) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid date of birth" });
    }
    const ageDifMs = Date.now() - birthDate.getTime();
    const ageDate = new Date(ageDifMs);
    const age = Math.abs(ageDate.getUTCFullYear() - 1970);
    if (age < 18) {
      return res.status(400).json({
        success: false,
        message: "User must be at least 18 years old",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Unique Phone ✅
    const existingPhone = await User.findOne({ phone, _id: { $ne: userId } });
    if (existingPhone) {
      return res
        .status(400)
        .json({ success: false, message: "Phone number already registered" });
    }

    // Unique Aadhar
    const existingAadhar = await User.findOne({
      aadharNumber,
      _id: { $ne: userId },
    });
    if (existingAadhar) {
      return res
        .status(400)
        .json({ success: false, message: "Aadhar already registered" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Save profile
    user.fullName = fullName;
    user.phone = phone;
    user.aadharNumber = aadharNumber;
    user.password = hashedPassword;
    user.gender = gender.toLowerCase();
    user.dob = birthDate;

    if (req.file) {
      user.profileImage = req.file.path;
    }

    await user.save();

    res.json({
      success: true,
      message: "Profile setup completed",
      profileImage: user.profileImage,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function uploadKyc(req, res) {
  try {
    const { userId, kycDocumentType, kycDocumentNumber } = req.body;
    const filePath = req.file ? req.file.path : null;

    // All fields required
    if (!kycDocumentType || !kycDocumentNumber || !filePath) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });
    }

    // Unique document number
    const existingDoc = await User.findOne({ kycDocumentNumber });
    if (existingDoc) {
      return res
        .status(400)
        .json({ success: false, message: "Document already used" });
    }

    const user = await User.findById(userId);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    user.kycDocumentType = kycDocumentType;
    user.kycDocumentNumber = kycDocumentNumber;
    user.documentImage = filePath;
    await user.save();

    res.json({ success: true, message: "KYC uploaded successfully" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function resendOtp(req, res) {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "UserId is required" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    if (user.isVerified) {
      return res
        .status(400)
        .json({ success: false, message: "User already verified" });
    }

    // Generate new OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // valid for 10 min

    user.otp = otp;
    user.otpExpiry = otpExpiry;
    await user.save();

    // Send OTP mail
    const html = `
      <h2>Resend Email Verification</h2>
      <p>Your new OTP is <b>${otp}</b>. It is valid for 10 minutes.</p>
    `;
    await sendEmail(user.email, "Resend OTP - Email Verification", html);

    res.json({ success: true, message: "OTP resent successfully" });
  } catch (err) {
    console.error("Resend OTP error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
}

export async function login(req, res) {
  try {
    const { email, password, deviceId } = req.body;

    if (!email || !password || !deviceId) {
      return res.status(400).json({
        success: false,
        message: "Email, password, and deviceId are required",
      });
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // ✅ Check account status
    if (user.status !== 1) {
      return res.status(403).json({
        success: false,
        message: "Your account is not activated.",
      });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    // Check if device is trusted
    const isTrusted = user.trustedDevices.some((d) => d.deviceId === deviceId);

    if (!isTrusted) {
      // Generate OTP
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      user.otp = otp;
      user.otpExpiry = otpExpiry;
      await user.save();

      await sendEmail(
        user.email,
        "Device Verification OTP",
        `<h2>OTP Verification</h2><p>Your OTP is <b>${otp}</b>. Valid for 10 minutes.</p>`
      );

      return res.json({
        success: true,
        requireOtp: true,
        message: "OTP sent to your email for device verification",
        userId: user._id, // 👈 Added userId here
      });
    }

    // Generate JWT token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({
      success: true,
      requireOtp: false,
      token,
      userId: user._id, // 👈 Added userId here too
      message: "Login successful",
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function verifyDeviceOtp(req, res) {
  try {
    const { userId, otp, deviceId } = req.body;
    if (!userId || !otp || !deviceId)
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });

    const user = await User.findById(userId);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    if (user.trustedDevices.some((d) => d.deviceId === deviceId)) {
      return res.json({ success: true, message: "Device already trusted" });
    }

    if (!user.otp || String(user.otp).trim() !== String(otp).trim())
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    if (!user.otpExpiry || user.otpExpiry.getTime() < Date.now())
      return res.status(400).json({ success: false, message: "OTP expired" });

    // ✅ OTP valid
    user.otp = null;
    user.otpExpiry = null;
    user.trustedDevices.push({ deviceId });
    await user.save();

    res.json({
      success: true,
      message: "OTP verified & device trusted successfully",
    });
  } catch (err) {
    console.error("verifyDeviceOtp error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export async function logout(req, res) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res
        .status(400)
        .json({ success: false, message: "No token provided" });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.decode(token);

    if (!decoded) {
      return res.status(400).json({ success: false, message: "Invalid token" });
    }

    // Save token to blacklist until it expires
    await TokenBlacklist.create({
      token,
      expiresAt: new Date(decoded.exp * 1000), // JWT exp is in seconds
    });

    res.json({ success: true, message: "Logged out successfully" });
  } catch (err) {
    console.error("Logout error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

// Step 1: Send OTP for password reset
export async function forgotPassword(req, res) {
  try {
    const { email } = req.body;

    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: "Email is required" });
    }

    // Check user
    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min valid

    user.otp = otp;
    user.otpExpiry = otpExpiry;
    await user.save();

    // Send OTP email
    const html = `
      <h2>Password Reset OTP</h2>
      <p>Your OTP is <b>${otp}</b>. It will expire in 10 minutes.</p>
    `;
    await sendEmail(user.email, "Password Reset OTP", html);

    return res.json({ success: true, message: "OTP sent to your email" });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    res
      .status(500)
      .json({ success: false, message: "Server error, try again later" });
  }
}

// Step 2: Verify OTP
export async function verifyPasswordOtp(req, res) {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res
        .status(400)
        .json({ success: false, message: "Email and OTP are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    if (user.otp !== otp || user.otpExpiry < Date.now()) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or expired OTP" });
    }

    return res.json({ success: true, message: "OTP verified successfully" });
  } catch (error) {
    console.error("Verify Password OTP Error:", error);
    res
      .status(500)
      .json({ success: false, message: "Server error, try again later" });
  }
}

// Step 3: Reset Password
export async function resetPassword(req, res) {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res
        .status(400)
        .json({ success: false, message: "All fields are required" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    if (user.otp !== otp || user.otpExpiry < Date.now()) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or expired OTP" });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    user.password = hashedPassword;
    user.otp = null;
    user.otpExpiry = null;
    await user.save();

    return res.json({ success: true, message: "Password reset successful" });
  } catch (error) {
    console.error("Reset Password Error:", error);
    res
      .status(500)
      .json({ success: false, message: "Server error, try again later" });
  }
}

export async function adminLogin(req, res) {
  try {
    const { email, password } = req.body;

    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await admin.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: admin._id, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({ message: "Login successful", token });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

export async function simpleLogin(req, res) {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Check account status
    if (user.status !== 1) {
      return res.status(403).json({
        success: false,
        message: "Your account is not activated.",
      });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    // Generate JWT token
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({
      success: true,
      token,
      userId: user._id,
      message: "Login successful",
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
}
