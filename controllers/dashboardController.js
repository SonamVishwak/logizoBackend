import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

// ✅ Dashboard Overview function
export const getDashboardOverview = async () => {
  // Stats
  const usersAccepted = await User.countDocuments({ status: 1 });
  const usersPending = await User.countDocuments({ status: 0 });
  const postsApproved = 100; // replace later if posts model exists
  const postsPending = 25; // replace later if posts model exists
  const productsAdded = await Product.countDocuments();
  const ordersReceived = await Order.countDocuments();

  // Latest Users (limit 5)
  const latestUsers = await User.find({})
    .sort({ createdAt: -1 })
    .limit(5)
    .select("fullName email status createdAt");

  // Latest Orders (limit 5) with populated user + product
  const latestOrders = await Order.find({})
    .sort({ createdAt: -1 })
    .limit(5)
    .populate("userId", "fullName email")
    .populate("products.productId", "productName price productImage");

  // Latest Products (limit 5)
  const latestProducts = await Product.find({})
    .sort({ createdAt: -1 })
    .limit(5);

  return {
    stats: {
      usersAccepted,
      usersPending,
      postsApproved,
      postsPending,
      productsAdded,
      ordersReceived,
    },
    latestUsers,
    latestOrders,
    latestProducts,
  };
};
