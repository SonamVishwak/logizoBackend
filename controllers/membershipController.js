// controllers/membershipController.js
import crypto from "crypto";
import User from "../models/User.js";
import Razorpay from "razorpay";
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_SECRET,
});

// ✅ 1. Create Razorpay Order (for frontend checkout)
export const createMembershipOrder = async (req, res) => {
  try {
    const options = {
      amount: 79900, // Rs. 499 -> amount in paisa
      currency: "INR",
      receipt: `rcpt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);
    res.json({ success: true, order });
  } catch (error) {
    console.error("Order creation failed:", error);
    res.status(500).json({ success: false, message: "Order creation failed" });
  }
};

// ✅ 2. Verify Payment and Activate Membership
export const verifyMembershipPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      userId,
    } = req.body;

    // Signature verification
    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_SECRET)
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");

    if (generatedSignature !== razorpay_signature) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid signature" });
    }
    const membershipAmount = 799;
    // ✅ Update User to Prime
    await User.findByIdAndUpdate(userId, { isPrime: 1, membershipAmount });

    res.json({ success: true, message: "Membership activated successfully" });
  } catch (error) {
    console.error("Payment verification failed:", error);
    res
      .status(500)
      .json({ success: false, message: "Payment verification failed" });
  }
};

// ✅ 3. Get Referred Users Who Purchased Membership
export const getPrimeReferredUsers = async (req, res) => {
  try {
    const { userId } = req.params;

    const referredUsers = await User.find({
      referredBy: userId,
      isPrime: 1,
    }).select("fullName email phone isPrime createdAt");

    res.json({ success: true, referredUsers });
  } catch (error) {
    console.error("Fetching referred users failed:", error);
    res.status(500).json({ success: false, message: "Something went wrong" });
  }
};
