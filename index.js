import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./config/db.js";
import productRoutes from "./routes/productRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
import authRoutes from "./routes/auth.js";
import userRoute from "./routes/userRoute.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import { seedAdmin } from "./utils/seedAdmin.js";
import path from "path";
import { fileURLToPath } from "url";
import policyRoutes from "./routes/policies.js";
import orderRoutes from "./routes/orderRoutes.js";
import membershipRoute from "./routes/memberRoute.js";
import bannerRoutes from "./routes/bannerRoutes.js";
import adsRoutes from "./routes/adsRoutes.js";
import rankRoutes from "./routes/rankRoutes.js";
import referralAnalyticsRoute from "./routes/referralAnalyticsRoutes.js";
import adBannerRoute from "./routes/adBannerRoute.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import dashboard from "./routes/dashboard.js";
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// Fix __dirname for ES module
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploads folder
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoute);
app.use("/api/policies", policyRoutes);
app.use("/api/transaction", transactionRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/membership", membershipRoute);
app.use("/api/banners", bannerRoutes);
app.use("/api/ads", adsRoutes);
app.use("/api/rank", rankRoutes);
app.use("/api/referalAnalytics", referralAnalyticsRoute);
app.use("/api/offers", adBannerRoute);
app.use("/api/notifications", notificationRoutes);
app.use("/api/dashboard", dashboard);
app.use(notFound);
app.use(errorHandler);

// Seed admin
seedAdmin();

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
