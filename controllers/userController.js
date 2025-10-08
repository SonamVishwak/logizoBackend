// routes/userRoutes.js
import express from "express";
import User from "../models/User.js";
import bcrypt from "bcryptjs";

const router = express.Router();

// controllers/userController.js
export async function getUsersByStatus(req, res) {
  try {
    let status;
    if (req.path.includes("request")) status = 0;
    else if (req.path.includes("rejected")) status = 2;
    else status = 1; // default = active users

    const users = await User.find({ status });

    res.status(200).json({
      message: "Users fetched successfully",
      count: users.length,
      users,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}

export async function updateUserStatus(req, res) {
  try {
    const { userId, status } = req.body;

    // Validate status (allow 0, 1, 2)
    if (![0, 1, 2].includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.status = status;
    await user.save();

    return res.status(200).json({
      message: "User status updated successfully",
      user,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
}

export async function deleteUser(req, res) {
  try {
    const { id } = req.params;

    // Check if user exists
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await User.findByIdAndDelete(id);

    return res.json({ message: "User deleted successfully", userId: id });
  } catch (err) {
    console.error("Error deleting user:", err);
    res.status(500).json({ message: "Internal server error" });
  }
}

export async function userDetail(req, res) {
  try {
    const { id } = req.params;

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ success: true, user });
  } catch (error) {
    console.error("Error fetching user by ID:", error);
    res.status(500).json({ message: "Server error" });
  }
}

export async function getReferralCount(req, res) {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "UserId is required",
      });
    }

    // Count how many users were referred by this user
    const count = await User.countDocuments({ referredBy: userId });

    // Optionally, fetch the list of referred users too
    const referredUsers = await User.find({ referredBy: userId }).select(
      "fullName email phone createdAt"
    );

    res.json({
      success: true,
      userId,
      totalReferrals: count,
      referredUsers, // send only if needed
    });
  } catch (err) {
    console.error("Referral count error:", err);
    res.status(500).json({
      success: false,
      message: "Server error while fetching referral count",
    });
  }
}

export async function updateUser(req, res) {
  try {
    const userId = req.params.id;

    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Accepted fields
    const {
      email,
      fullName,
      phone,
      dob,
      gender,
      kycDocumentType,
      kycDocumentNumber,
      aadharNumber,
    } = req.body;

    if (email !== undefined) user.email = email;
    if (fullName !== undefined) user.fullName = fullName;
    if (phone !== undefined) user.phone = phone;
    if (dob !== undefined) user.dob = dob;
    if (gender !== undefined) user.gender = gender;
    if (kycDocumentType !== undefined) user.kycDocumentType = kycDocumentType;
    if (kycDocumentNumber !== undefined)
      user.kycDocumentNumber = kycDocumentNumber;
    if (aadharNumber !== undefined) user.aadharNumber = aadharNumber;

    // Profile image or KYC document image if uploaded
    if (req.files) {
      if (req.files.profileImage) {
        user.profileImage = `uploads/profile/${req.files.profileImage[0].filename}`;
      }
      if (req.files.documentImage) {
        user.documentImage = `uploads/kyc/${req.files.documentImage[0].filename}`;
      }
    } else if (req.file) {
      // fallback: single upload
      user.documentImage = `uploads/kyc/${req.file.filename}`;
    }

    await user.save();

    res.json({
      success: true,
      message: "User updated successfully",
      user,
    });
  } catch (err) {
    console.error("Update user error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
}

export const updatePassword = async (req, res) => {
  try {
    const userId = req.params.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Both current and new passwords are required",
      });
    }

    // Find the user
    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Check if user has password set
    if (!user.password) {
      return res.status(400).json({
        success: false,
        message: "Password not set for this user",
      });
    }

    // Compare current password with stored hash
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    user.password = hashedPassword;
    await user.save();

    res.json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (err) {
    console.error("Update password error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getPrimeMemberData = async (req, res) => {
  try {
    const primeMembers = await User.find({ isPrime: 1 }).sort({
      createdAt: -1,
    });

    if (primeMembers.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No data found",
        users: [],
      });
    }

    return res.status(200).json({
      success: true,
      count: primeMembers.length,
      users: primeMembers,
    });
  } catch (error) {
    console.error("Server error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};
