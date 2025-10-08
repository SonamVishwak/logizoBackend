// controllers/orderController.js
import crypto from "crypto";
import Razorpay from "razorpay";
import Order from "../models/Order.js";
import User from "../models/User.js";
import Product from "../models/Product.js";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_SECRET,
});

// ============================
// Create Razorpay Order
// ============================
export const createOrder = async (req, res) => {
  try {
    const { totalAmount } = req.body;

    if (!totalAmount) {
      return res.status(400).json({ message: "Amount is required" });
    }

    const options = {
      amount: totalAmount * 100, // paise
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    res.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error) {
    console.error("Error creating Razorpay order:", error);
    res.status(500).json({ success: false, error: "Something went wrong" });
  }
};

// ============================
// Verify Payment & Store Order
// ============================
export const verifyPayment = async (req, res) => {
  try {
    const {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      userDetails,
      products,
      totalAmount, // original cart total
      userId,
      coinsToUse,
    } = req.body;

    // ✅ Verify Razorpay signature
    const sign = razorpayOrderId + "|" + razorpayPaymentId;
    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_SECRET)
      .update(sign)
      .digest("hex");

    if (razorpaySignature !== expectedSign) {
      return res
        .status(400)
        .json({ success: false, message: "Payment verification failed" });
    }

    // ✅ Fetch user
    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    let finalAmount = totalAmount;
    let coinsUsed = 0;

    // ✅ Coins redeem (only backend handles it)
    if (coinsToUse && user.coins >= coinsToUse) {
      coinsUsed = coinsToUse;
      finalAmount = totalAmount - coinsUsed;
      user.coins -= coinsUsed; // deduct used coins
    }

    // ✅ Reward coins from purchased products
    let rewardCoins = 0;
    for (let item of products) {
      const product = await Product.findById(item.productId);
      if (product) {
        rewardCoins += product.coins * item.quantity;
      }
    }

    user.coins += rewardCoins;
    await user.save();

    // ✅ Save order
    const order = new Order({
      userId,
      userDetails,
      products,
      totalAmount: finalAmount, // ✅ correctly reduced
      paymentStatus: "success",
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      coinsUsed,
    });

    await order.save();

    res.json({
      success: true,
      message: "Payment verified & Order placed successfully!",
      order,
      coinsSummary: {
        used: coinsUsed,
        earned: rewardCoins,
        totalAvailable: user.coins,
      },
    });
  } catch (error) {
    console.error("Error verifying payment:", error);
    res.status(500).json({ success: false, error: "Something went wrong" });
  }
};

export const getOrdersByUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const orders = await Order.find({ userId })
      .populate("products.productId", "productName productImage price") // populate product details
      .sort({ createdAt: -1 }); // latest first

    if (!orders || orders.length === 0) {
      return res.status(404).json({ message: "No orders found for this user" });
    }

    res.status(200).json(orders);
  } catch (error) {
    console.error("Error fetching orders by userId:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getOrdersByStatus = async (req, res) => {
  try {
    const { status } = req.params;

    // validate status
    const validStatuses = [
      "Placed",
      "Confirmed",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid order status" });
    }

    const orders = await Order.find({ orderStatus: status })
      .populate("userId", "fullName email") // populate user details
      .populate("products.productId", "productName productImage price") // populate product details
      .sort({ createdAt: -1 }); // latest first

    if (!orders || orders.length === 0) {
      return res
        .status(404)
        .json({ message: `No orders found with status: ${status}` });
    }

    res.status(200).json(orders);
  } catch (error) {
    console.error("Error fetching orders by status:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params; // order id from URL
    const { status } = req.body; // new status from request body

    // Validate status
    const allowedStatuses = [
      "Placed",
      "Confirmed",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid order status" });
    }

    // Find and update order
    const order = await Order.findByIdAndUpdate(
      id,
      { orderStatus: status },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json({
      message: "Order status updated successfully",
      order,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
